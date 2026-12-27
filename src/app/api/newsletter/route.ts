import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { newsletterSchema } from "@/lib/validators";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = newsletterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid email" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { email } });
    if (existing?.isSubscribed) {
      return NextResponse.json({ message: "You are already subscribed." }, { status: 200 });
    }

    await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: { isSubscribed: true, consentGivenAt: new Date() },
      create: { email, isSubscribed: true },
    });

    return NextResponse.json(
      { message: "Thank you for joining the Maison Aurele private list." },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to subscribe right now. Please try again later." },
      { status: 500 }
    );
  }
}
