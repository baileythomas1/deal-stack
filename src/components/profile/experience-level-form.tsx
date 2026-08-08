"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { updateProfile } from "@/lib/account/actions";
import type { ExperienceLevel } from "@/generated/prisma/enums";

const EXPERIENCE_LEVEL_OPTIONS: { value: ExperienceLevel; label: string }[] = [
  { value: "BEGINNER", label: "Beginner — new to real estate investing" },
  { value: "INTERMEDIATE", label: "Intermediate — own a property or two" },
  { value: "ADVANCED", label: "Advanced — experienced investor" },
];

export function ExperienceLevelForm({ defaultExperienceLevel }: { defaultExperienceLevel: ExperienceLevel }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(defaultExperienceLevel);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await updateProfile({ experienceLevel });
      if (!result.ok) {
        setError(result.error ?? "Something went wrong saving your profile.");
        return;
      }
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-medium text-navy-700">Experience level</span>
        <select
          value={experienceLevel}
          onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
          className="rounded-md border border-navy-200 px-3 py-2 text-sm"
        >
          {EXPERIENCE_LEVEL_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {error && <p className="text-xs font-medium text-warning-600">{error}</p>}
      <button
        type="submit"
        disabled={isPending}
        className="self-start rounded-md bg-gold-500 px-4 py-2 text-sm font-semibold text-navy-950 hover:bg-gold-600 disabled:opacity-50"
      >
        {isPending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
