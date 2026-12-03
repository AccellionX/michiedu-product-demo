import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { DEMO_PARENT_ID } from "@/lib/demo";

const signupSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  preferredLang: z.enum(["en", "ja", "zh"]).optional(),
});

export async function POST(request: Request) {
  try {
    const body = signupSchema.parse(await request.json());
    const parent = await prisma.parent.update({
      where: { id: DEMO_PARENT_ID },
      data: {
        name: body.name,
        email: body.email,
        phone: body.phone,
        preferredLang: body.preferredLang ?? "en",
      },
    });
    return NextResponse.json({ parent });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: "validation", issues: err.issues },
        { status: 400 },
      );
    }
    console.error(err);
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}