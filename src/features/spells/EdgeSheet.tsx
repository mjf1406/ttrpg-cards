import { useEffect, useId, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "cn";

type EdgeSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: "left" | "right";
  label: string;
  closeLabel: string;
  children: ReactNode;
  className?: string;
};

export function EdgeSheet({
  open,
  onOpenChange,
  side,
  label,
  closeLabel,
  children,
  className,
}: EdgeSheetProps) {
  const titleId = useId();
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) onOpenChange(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenChange]);

  const closed =
    side === "right" ? (
      <ChevronLeftIcon aria-hidden="true" />
    ) : (
      <ChevronRightIcon aria-hidden="true" />
    );
  const opened =
    side === "right" ? (
      <ChevronRightIcon aria-hidden="true" />
    ) : (
      <ChevronLeftIcon aria-hidden="true" />
    );

  const tab = (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={panelId}
      onClick={() => onOpenChange(!open)}
      className={cn(
        "pointer-events-auto flex w-[2.25rem] shrink-0 flex-col items-center justify-center gap-2 self-start border bg-primary px-1 py-3 text-primary-foreground shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        side === "right" ? "mt-3 rounded-l-md border-r-0" : "mt-3 rounded-r-md border-l-0",
      )}
    >
      {open ? opened : closed}
      <span
        className="text-xs font-medium tracking-wide"
        style={{ writingMode: side === "right" ? "vertical-rl" : "vertical-lr" }}
      >
        {label}
      </span>
    </button>
  );

  return (
    <>
      {open ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label={closeLabel}
          className={cn("no-print absolute inset-0 z-30 bg-black/10", className)}
          onClick={() => onOpenChange(false)}
        />
      ) : null}
      <div
        className={cn(
          "no-print pointer-events-none absolute inset-y-0 z-40 flex w-[min(calc(28rem+2.25rem),100%)] transition-transform duration-200 ease-in-out motion-reduce:transition-none",
          side === "right" ? "right-0" : "left-0",
          open
            ? "translate-x-0"
            : side === "right"
              ? "translate-x-[calc(100%_-_2.25rem)]"
              : "-translate-x-[calc(100%_-_2.25rem)]",
          className,
        )}
      >
        {side === "right" ? tab : null}
        <div
          id={panelId}
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          inert={!open}
          className={cn(
            "pointer-events-auto flex h-full min-w-0 flex-1 flex-col overflow-hidden border bg-popover text-xs/relaxed text-popover-foreground",
            open ? "shadow-xl" : "shadow-none",
          )}
        >
          <div className="flex shrink-0 items-center justify-between gap-2 border-b px-4 py-3">
            <h2 id={titleId} className="font-heading text-sm font-medium text-foreground">
              {label}
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={closeLabel}
              onClick={() => onOpenChange(false)}
            >
              <XIcon />
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">{children}</div>
        </div>
        {side === "left" ? tab : null}
      </div>
    </>
  );
}
