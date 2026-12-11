import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { savePhoto } from "@/lib/storage";

const MAX_BYTES = 4 * 1024 * 1024; // foto sudah dikompres di browser

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.type !== "image/jpeg" || file.size > MAX_BYTES) {
    return NextResponse.json({ error: "invalid file" }, { status: 400 });
  }
  const key = await savePhoto(await file.arrayBuffer());
  return NextResponse.json({ key });
}
