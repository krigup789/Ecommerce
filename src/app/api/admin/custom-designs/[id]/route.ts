import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";

const updateStatusSchema = z.object({
  status: z.enum([
    "NEW",
    "UNDER_REVIEW",
    "CONTACTED",
    "DESIGN_IN_PROGRESS",
    "COMPLETED",
    "REJECTED",
  ]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = updateStatusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid status value", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.customDesignRequest.update({
      where: { id },
      data: { status: parsed.data.status },
      select: {
        id: true,
        status: true,
        updatedAt: true,
      },
    });

    return NextResponse.json({
      id: updated.id,
      status: updated.status,
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update request status";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
