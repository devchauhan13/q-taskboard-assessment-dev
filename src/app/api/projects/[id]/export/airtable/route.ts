import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  canEditTasks,
  forbidden,
  getCurrentUser,
  getProjectMembership,
  notFound,
  unauthorized,
} from "@/lib/auth";
import { exportTasksToAirtable } from "@/lib/airtable";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  const user = await getCurrentUser(req);
  if (!user) return unauthorized();

  const { id: projectId } = await params;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true },
  });

  if (!project) {
    return notFound("project not found");
  }

  const membership = await getProjectMembership(user.id, projectId);

  if (!membership) {
    return forbidden("you are not a member of this project");
  }

  if (!canEditTasks(membership.role)) {
    return forbidden("viewers cannot export tasks");
  }

  const tasks = await prisma.task.findMany({
    where: { projectId },
    include: {
      assignee: {
        select: {
          email: true,
        },
      },
    },
    orderBy: [{ status: "asc" }, { position: "asc" }],
  });

  const result = await exportTasksToAirtable(projectId, tasks);

  return NextResponse.json(result);
}