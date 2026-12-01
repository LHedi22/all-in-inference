"use client";

import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Form submit button with a readable pending state: full-contrast label plus a small spinning
 * chip, instead of the dimmed disabled look (which drops the label below 4.5:1).
 */
export function SubmitButton({
  pending,
  pendingLabel,
  children,
  className,
  ...props
}: Omit<ComponentProps<typeof Button>, "type"> & { pending: boolean; pendingLabel: ReactNode }) {
  return (
    <Button
      type="submit"
      disabled={pending}
      aria-busy={pending || undefined}
      className={cn(pending && "disabled:opacity-100 disabled:saturate-100", className)}
      {...props}
    >
      {pending ? (
        <>
          <span
            aria-hidden
            className="size-4 animate-spin rounded-full border-2 border-current/30 border-t-current motion-reduce:animate-none"
          />
          {pendingLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}
