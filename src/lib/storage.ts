import "server-only";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { get, put } from "@vercel/blob";

/**
 * Penyimpanan foto.
 * - Di Vercel: Vercel Blob (store Private). Foto hanya bisa dibuka lewat aplikasi (harus login).
 * - Di lokal tanpa token Blob: disimpan di folder .data.nosync/uploads.
 */
const LOCAL_DIR = path.join(process.cwd(), ".data.nosync", "uploads");
const KEY_RE = /^uploads\/[0-9a-f-]{36}\.jpg$/;

const blobEnabled = () =>
  Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

const blobAccess = () =>
  (process.env.BLOB_ACCESS === "public" ? "public" : "private") as
    | "public"
    | "private";

export const isValidPhotoKey = (key: unknown): key is string =>
  typeof key === "string" && KEY_RE.test(key);

export async function savePhoto(data: ArrayBuffer): Promise<string> {
  const key = `uploads/${crypto.randomUUID()}.jpg`;
  if (blobEnabled()) {
    await put(key, Buffer.from(data), {
      access: blobAccess(),
      contentType: "image/jpeg",
      addRandomSuffix: false,
    });
  } else {
    if (process.env.VERCEL) throw new Error("Vercel Blob belum dihubungkan.");
    await mkdir(path.join(LOCAL_DIR), { recursive: true });
    await writeFile(path.join(LOCAL_DIR, path.basename(key)), Buffer.from(data));
  }
  return key;
}

export async function readPhoto(key: string): Promise<ReadableStream | Buffer | null> {
  if (!isValidPhotoKey(key)) return null;
  if (blobEnabled()) {
    const result = await get(key, { access: blobAccess() });
    return result?.stream ?? null;
  }
  try {
    return await readFile(path.join(LOCAL_DIR, path.basename(key)));
  } catch {
    return null;
  }
}
