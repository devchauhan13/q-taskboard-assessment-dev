import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  badRequest,
  canEditTasks,
  forbidden,
  getCurrentUser,
  getProjectMembership,
  notFound,
  unauthorized,
} from "@/lib/auth";

type Params = { params: Promise<{ id: string }> };

const createCommentSchema = z.object({
  body: z.string().trim().min(1, "comment body is required").max(2000),
});

async function getTaskWithMembership(taskId: string, userId: string) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: {
      id: true,
      projectId: true,
    },
  });

  if (!task) {
    return { task: null, membership: null };
  }

  const membership = await getProjectMembership(userId, task.projectId);

  return { task, membership };
}

export async function GET(req: NextRequest, { params }: Params) {
  const user = await getCurrentUser(req);
  if (!user) return unauthorized();

  const { id: taskId } = await params;

  const { task, membership } = await getTaskWithMembership(taskId, user.id);

  if (!task) return notFound("task not found");

  if (!membership) {
    return forbidden("you are not a member of this project");
  }

  const comments = await prisma.comment.findMany({
    where: { taskId },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  return NextResponse.json({ comments });
}

export async function POST(req: NextRequest, { params }: Params) {
  const user = await getCurrentUser(req);
  if (!user) return unauthorized();

  const { id: taskId } = await params;

  const body = await req.json().catch(() => null);
  const parsed = createCommentSchema.safeParse(body);

  if (!parsed.success) {
    return badRequest("invalid input", parsed.error.flatten());
  }

  const { task, membership } = await getTaskWithMembership(taskId, user.id);

  if (!task) return notFound("task not found");

  if (!membership) {
    return forbidden("you are not a member of this project");
  }

  if (!canEditTasks(membership.role)) {
    return forbidden("viewers cannot post comments");
  }

  const comment = await prisma.comment.create({
    data: {
      taskId,
      authorId: user.id,
      body: parsed.data.body,
    },
    include: {
      author: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return NextResponse.json({ comment }, { status: 201 });
}