"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setLocale } from "@/actions/auth";
import { useI18n } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/dictionaries";

export function LanguageSwitcher() {
  const { locale } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();

  const choose = (l: Locale) =>
    start(async () => {
      await setLocale(l);
      router.refresh();
    });

  return (
    <div className="inline-flex overflow-hidden rounded-lg border border-stone-300 text-xs">
      {(["id", "en"] as const).map((l) => (
        <button
          key={l}
          type="button"
          disabled={pending}
          onClick={() => choose(l)}
          className={`px-2 py-1 font-medium uppercase ${
            l === locale ? "bg-emerald-700 text-white" : "bg-white text-stone-600"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
