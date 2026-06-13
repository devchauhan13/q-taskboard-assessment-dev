import Airtable from "airtable";

type AirtableTask = {
  id: string;
  projectId: string;
  title: string;
  description: string | null;
  status: string;
  assignee?: {
    email: string;
  } | null;
  position: number;
  updatedAt: Date;
};

type ExportError = {
  taskId: string;
  message: string;
};

export type AirtableExportResult = {
  created: number;
  updated: number;
  failed: number;
  errors: ExportError[];
};

type AirtableFields = {
  "Task ID": string;
  "Project ID": string;
  Title: string;
  Description: string;
  Status: string;
  "Assignee Email": string;
  Position: number;
  "Updated At": string;
};

function getAirtableTable() {
  const apiKey = process.env.AIRTABLE_API_KEY;
  const baseId = process.env.AIRTABLE_BASE_ID;
  const tableName = process.env.AIRTABLE_TABLE_NAME || "Tasks";

  if (!apiKey || !baseId) {
    throw new Error("Airtable environment variables are missing");
  }

  const base = new Airtable({ apiKey }).base(baseId);
  return base<AirtableFields>(tableName);
}

function isTransientError(error: unknown) {
  const statusCode =
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    typeof (error as { statusCode?: unknown }).statusCode === "number"
      ? (error as { statusCode: number }).statusCode
      : undefined;

  return (
    statusCode === 429 ||
    statusCode === 500 ||
    statusCode === 502 ||
    statusCode === 503 ||
    statusCode === 504
  );
}

async function withRetry<T>(operation: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;

      if (!isTransientError(error) || attempt === retries) {
        throw error;
      }

      await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
    }
  }

  throw lastError;
}

function toAirtableFields(task: AirtableTask): AirtableFields {
  return {
    "Task ID": task.id,
    "Project ID": task.projectId,
    Title: task.title,
    Description: task.description ?? "",
    Status: task.status,
    "Assignee Email": task.assignee?.email ?? "",
    Position: task.position,
    "Updated At": task.updatedAt.toISOString(),
  };
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return "Unknown Airtable error";
}

function escapeFormulaValue(value: string) {
  return value.replace(/'/g, "\\'");
}

export async function exportTasksToAirtable(
  projectId: string,
  tasks: AirtableTask[]
): Promise<AirtableExportResult> {
  const table = getAirtableTable();

  const result: AirtableExportResult = {
    created: 0,
    updated: 0,
    failed: 0,
    errors: [],
  };

  const existingRecords = await withRetry(() =>
    table
      .select({
        filterByFormula: `{Project ID} = '${escapeFormulaValue(projectId)}'`,
      })
      .all()
  );

  const existingByTaskId = new Map<string, string>();

  for (const record of existingRecords) {
    const taskId = record.get("Task ID");

    if (typeof taskId === "string") {
      existingByTaskId.set(taskId, record.id);
    }
  }

  for (const task of tasks) {
    const fields = toAirtableFields(task);
    const existingRecordId = existingByTaskId.get(task.id);

    try {
      if (existingRecordId) {
        await withRetry(() =>
          table.update([
            {
              id: existingRecordId,
              fields,
            },
          ])
        );

        result.updated += 1;
      } else {
        await withRetry(() =>
          table.create([
            {
              fields,
            },
          ])
        );

        result.created += 1;
      }
    } catch (error) {
      result.failed += 1;
      result.errors.push({
        taskId: task.id,
        message: getErrorMessage(error),
      });
    }
  }

  return result;
}