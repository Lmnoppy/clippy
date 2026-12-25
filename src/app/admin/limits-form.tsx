"use client";

import { useActionState } from "react";
import { updateLimits } from "@/app/actions";
import { field, primary } from "@/components/ui";
import { LIMIT_RANGE as r } from "@/lib/limits";

export function LimitsForm({ mb, seconds }: { mb: number; seconds: number }) {
  const [state, action, pending] = useActionState(updateLimits, null);
  return (
    <form action={action} className="mt-4 flex flex-wrap items-end gap-4">
      <label className="w-36">
        <span className="mb-1.5 block text-sm">Size in MB</span>
        <input
          key={mb}
          name="mb"
          type="number"
          required
          min={r.minMb}
          max={r.maxMb}
          step="any"
          defaultValue={mb}
          className={field}
        />
      </label>
      <label className="w-36">
        <span className="mb-1.5 block text-sm">Length in seconds</span>
        <input
          key={seconds}
          name="seconds"
          type="number"
          required
          min={r.minSeconds}
          max={r.maxSeconds}
          step="any"
          defaultValue={seconds}
          className={field}
        />
      </label>
      <button disabled={pending} className={primary}>
        Save limits
      </button>
      <p role="status" className={`w-full text-sm ${state && !state.ok ? "text-bad" : "text-soft"}`}>
        {state?.message ?? `Up to ${r.maxMb} MB and ${r.maxSeconds} seconds.`}
      </p>
    </form>
  );
}
