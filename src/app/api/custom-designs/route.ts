import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth/guards";
import { customDesignSchema } from "@/lib/validators";
import { uploadValidatedImage } from "@/lib/storage/upload";

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    const contentType = req.headers.get("content-type") ?? "";
    let fields: Record<string, string> = {};
    let referenceImgKey: string | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      for (const [k, v] of formData.entries()) {
        if (typeof v === "string") fields[k] = v;
      }
      const refFile = formData.get("referenceImage");
      if (refFile instanceof File && refFile.size > 0) {
        const uploaded = await uploadValidatedImage({
          bucket: "custom-design-references",
          file: refFile,
          folder: user?.id ?? "guest",
        });
        referenceImgKey = uploaded.path;
      }
    } else {
      fields = await req.json();
    }

    const parsed = customDesignSchema.safeParse(fields);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please check all required fields", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const created = await prisma.customDesignRequest.create({
      data: {
        userId: user?.id ?? null,
        fullName: parsed.data.fullName,
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone,
        sneakerModel: parsed.data.sneakerModel,
        shoeSize: parsed.data.shoeSize,
        designTheme: parsed.data.designTheme,
        budget: parsed.data.budget,
        requirements: parsed.data.requirements ?? null,
        referenceImgKey,
        status: "NEW",
      },
    });

    return NextResponse.json({ id: created.id, status: created.status }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to submit custom request";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
