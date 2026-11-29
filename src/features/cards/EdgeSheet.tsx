import { useEffect, useId, type ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "cn";

export type EdgePanel = {
  id: string;
  label: string;
  children: ReactNode;
  tabClassName?: string;
};

type EdgeSheetProps = {
  openId: string | null;
  onOpenId: (id: string | null) => void;
  side: "left" | "right";
  closeLabel: string;
  panels: EdgePanel[];
  className?: string;
};

export function EdgeSheet({
  openId,
  onOpenId,
  side,
  closeLabel,
  panels,
  className,
}: EdgeSheetProps) {
  const titleId = useId();
  const panelId = useId();
  const open = openId !== null;
  const active = panels.find((panel) => panel.id === openId) ?? panels[0];

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) onOpenId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOpenId]);

  const tabs = (
    <div className="flex w-[2.25rem] shrink-0 flex-col gap-2 self-start pt-3">
      {panels.map((panel) => {
        const selected = openId === panel.id;
        return (
          <button
            key={panel.id}
            type="button"
            aria-expanded={selected}
            aria-controls={panelId}
            onClick={() => onOpenId(selected ? null : panel.id)}
            className={cn(
              "pointer-events-auto flex w-full shrink-0 flex-col items-center justify-center gap-2 border bg-primary px-1 py-3 text-primary-foreground shadow-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              side === "right" ? "rounded-l-md border-r-0" : "rounded-r-md border-l-0",
              panel.tabClassName,
            )}
          >
            {side === "right" ? (
              selected ? (
                <ChevronRightIcon aria-hidden="true" />
              ) : (
                <ChevronLeftIcon aria-hidden="true" />
              )
            ) : selected ? (
              <ChevronLeftIcon aria-hidden="true" />
            ) : (
              <ChevronRightIcon aria-hidden="true" />
            )}
            <span
              className="text-xs font-medium tracking-wide whitespace-nowrap"
              style={{ writingMode: side === "right" ? "vertical-rl" : "vertical-lr" }}
            >
              {panel.label}
            </span>
          </button>
        );
      })}
    </div>
  );

  if (!active) return null;

  return (
    <>
      {open ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label={closeLabel}
          className={cn("no-print absolute inset-0 z-30 bg-black/10", className)}
          onClick={() => onOpenId(null)}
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
        {side === "right" ? tabs : null}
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
              {active.label}
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={closeLabel}
              onClick={() => onOpenId(null)}
            >
              <XIcon />
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-hidden">{open ? active.children : null}</div>
        </div>
        {side === "left" ? tabs : null}
      </div>
    </>
  );
}
