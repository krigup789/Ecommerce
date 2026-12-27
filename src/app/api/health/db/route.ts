import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const hasUrl = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const hasPubKey = Boolean(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const hasDbUrl = Boolean(process.env.DATABASE_URL);

  let dbConnected = false;
  if (hasDbUrl) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbConnected = true;
    } catch {
      dbConnected = false;
    }
  }

  return NextResponse.json({
    ok: dbConnected,
    supabaseConfigured: hasUrl && hasPubKey,
    databaseConfigured: hasDbUrl,
    databaseConnected: dbConnected,
    paymentGateway: "PENDING",
  });
}
