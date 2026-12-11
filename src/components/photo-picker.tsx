"use client";

import { useEffect, useRef, useState } from "react";
import type { PhotoLabel } from "@/db/schema";
import { useI18n } from "@/lib/i18n/client";

export type PickedPhoto = { key: string; label: PhotoLabel; preview: string };

const MAX_SIDE = 1600;

/** Perkecil foto di browser (maks 1600px, JPEG) supaya upload cepat. */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("compress"))), "image/jpeg", 0.8),
  );
}

export function PhotoPicker({
  value,
  onChange,
  onBusyChange,
}: {
  value: PickedPhoto[];
  onChange: (photos: PickedPhoto[]) => void;
  onBusyChange?: (busy: boolean) => void;
}) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const pendingRef = useRef(0);
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setError(null);
    const list = Array.from(files);
    pendingRef.current += list.length;
    setUploading(pendingRef.current);
    onBusyChange?.(true);
    for (const file of list) {
      try {
        const blob = await compress(file);
        const body = new FormData();
        body.append("file", new File([blob], "photo.jpg", { type: "image/jpeg" }));
        const res = await fetch("/api/upload", { method: "POST", body });
        if (!res.ok) throw new Error(String(res.status));
        const { key } = (await res.json()) as { key: string };
        // Foto pertama default "surat jalan", berikutnya "barang".
        const label: PhotoLabel = latest.current.length === 0 ? "delivery_note" : "goods";
        const next = [...latest.current, { key, label, preview: URL.createObjectURL(blob) }];
        latest.current = next;
        onChange(next);
      } catch {
        setError(t.common.unknownError);
      } finally {
        pendingRef.current -= 1;
        setUploading(pendingRef.current);
        if (pendingRef.current === 0) onBusyChange?.(false);
      }
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-3">
        {value.map((p, i) => (
          <div key={p.key} className="w-32 space-y-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.preview} alt="" className="h-24 w-32 rounded-lg border object-cover" />
            <select
              className="input py-1 text-xs"
              value={p.label}
              onChange={(e) =>
                onChange(value.map((x, j) => (j === i ? { ...x, label: e.target.value as PhotoLabel } : x)))
              }
            >
              {(["delivery_note", "goods", "other"] as const).map((l) => (
                <option key={l} value={l}>
                  {t.photoLabels[l]}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="text-xs text-red-700 hover:underline"
              onClick={() => onChange(value.filter((_, j) => j !== i))}
            >
              {t.common.delete}
            </button>
          </div>
        ))}
        <button
          type="button"
          className="flex h-24 w-32 flex-col items-center justify-center rounded-lg border-2 border-dashed border-stone-300 text-sm text-stone-500 hover:bg-stone-50"
          onClick={() => inputRef.current?.click()}
        >
          <span className="text-2xl">📷</span>
          {t.receipt.addPhoto}
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => addFiles(e.target.files)}
      />
      {uploading > 0 && <p className="text-sm text-stone-500">{t.receipt.uploading}</p>}
      {error && <p className="alert-error">{error}</p>}
    </div>
  );
}

export function PhotoGallery({
  photos,
}: {
  photos: { id: number; key: string; label: PhotoLabel }[];
}) {
  const { t } = useI18n();
  if (photos.length === 0) return <p className="text-sm text-stone-500">—</p>;
  return (
    <div className="flex flex-wrap gap-3">
      {photos.map((p) => (
        <a key={p.id} href={`/api/photos/${p.key}`} target="_blank" className="block w-36 space-y-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/photos/${p.key}`}
            alt={t.photoLabels[p.label]}
            className="h-28 w-36 rounded-lg border object-cover"
          />
          <span className="block text-xs text-stone-600">{t.photoLabels[p.label]}</span>
        </a>
      ))}
    </div>
  );
}
