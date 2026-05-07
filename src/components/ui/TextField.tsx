"use client";

import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
};

export const TextField = forwardRef<HTMLInputElement, Props>(
  function TextField({ label, error, className, ...props }, ref) {
    return (
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-neutral-800">{label}</span>
        <input
          ref={ref}
          {...props}
          className={cn(
            "w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-neutral-900 shadow-sm placeholder:text-neutral-400",
            error && "border-red-300",
            className,
          )}
        />
        {error && (
          <span className="mt-1 block text-xs text-red-600">{error}</span>
        )}
      </label>
    );
  },
);
