"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "@base-ui/react/select";
import { cn } from "cn";
import { ChevronDownIcon, CheckIcon, ChevronUpIcon } from "lucide-react";

type SelectWidthContextValue = {
  width: number | null;
  setWidth: (width: number) => void;
};

const SelectWidthContext = React.createContext<SelectWidthContextValue | null>(null);

function cssMinWidth(optionWidth: number, current: React.CSSProperties["minWidth"]): string {
  if (current == null || current === "auto") return `${optionWidth}px`;
  const currentCss = typeof current === "number" ? `${current}px` : String(current);
  return `max(${optionWidth}px, ${currentCss})`;
}

function withOptionMinWidth(
  style: React.CSSProperties | undefined,
  optionWidth: number,
): React.CSSProperties {
  return {
    ...style,
    minWidth: cssMinWidth(optionWidth, style?.minWidth),
  };
}

function collectSelectItemContents(node: React.ReactNode): React.ReactNode[] {
  const contents: React.ReactNode[] = [];
  const walk = (current: React.ReactNode) => {
    React.Children.forEach(current, (child) => {
      if (!React.isValidElement(child)) return;
      if (child.type === SelectItem) {
        contents.push((child.props as { children?: React.ReactNode }).children);
        return;
      }
      const nested = (child.props as { children?: React.ReactNode }).children;
      if (nested != null) walk(nested);
    });
  };
  walk(node);
  return contents;
}

function Select<Value, Multiple extends boolean | undefined = false>(
  props: SelectPrimitive.Root.Props<Value, Multiple>,
) {
  const [width, setWidthState] = React.useState<number | null>(null);
  const setWidth = React.useCallback((next: number) => {
    setWidthState((current) => (current === next ? current : next));
  }, []);
  const contextValue = React.useMemo(() => ({ width, setWidth }), [width, setWidth]);

  return (
    <SelectWidthContext.Provider value={contextValue}>
      <SelectPrimitive.Root {...props} />
    </SelectWidthContext.Provider>
  );
}

function SelectOptionSizer({ children }: { children: React.ReactNode }) {
  const context = React.useContext(SelectWidthContext);
  const sizerRef = React.useRef<HTMLDivElement>(null);
  const contents = collectSelectItemContents(children);

  React.useLayoutEffect(() => {
    const node = sizerRef.current;
    if (!node || !context) return;

    const measure = () => {
      const next = Math.ceil(node.getBoundingClientRect().width);
      if (next > 0) context.setWidth(next);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    let cancelled = false;
    void document.fonts?.ready.then(() => {
      if (!cancelled) measure();
    });
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [context, contents]);

  if (!context || contents.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed inset-0 -z-50 overflow-hidden opacity-0"
      aria-hidden
      inert
    >
      <div ref={sizerRef} className="w-max border border-transparent">
        {contents.map((content, index) => (
          <div key={index}>
            <div className="flex w-max items-center gap-1.5 px-2 text-xs/relaxed whitespace-nowrap">
              {content}
              <span className="size-3.5 shrink-0" />
            </div>
            <div className="flex w-max items-center gap-2 py-1 pr-7 pl-2 text-xs/relaxed whitespace-nowrap">
              {content}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function SelectGroup({ className, ...props }: SelectPrimitive.Group.Props) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("scroll-my-1 py-1", className)}
      {...props}
    />
  );
}

function SelectValue({ className, ...props }: SelectPrimitive.Value.Props) {
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      className={cn("flex shrink-0 justify-start text-left whitespace-nowrap", className)}
      {...props}
    />
  );
}

function SelectTrigger({
  className,
  size = "default",
  children,
  style,
  ...props
}: SelectPrimitive.Trigger.Props & {
  size?: "sm" | "default";
}) {
  const optionWidth = React.useContext(SelectWidthContext)?.width ?? null;

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      style={
        optionWidth == null
          ? style
          : typeof style === "function"
            ? (state) => withOptionMinWidth(style(state), optionWidth)
            : withOptionMinWidth(style, optionWidth)
      }
      className={cn(
        "flex w-fit shrink-0 items-center justify-between gap-1.5 rounded-md border border-input bg-input/20 px-2 py-1.5 text-left text-xs/relaxed whitespace-nowrap transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-7 data-[size=sm]:h-6 *:data-[slot=select-value]:flex *:data-[slot=select-value]:shrink-0 *:data-[slot=select-value]:items-center *:data-[slot=select-value]:justify-start *:data-[slot=select-value]:text-left *:data-[slot=select-value]:gap-1.5 *:data-[slot=select-value]:whitespace-nowrap dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon
        render={<ChevronDownIcon className="pointer-events-none size-3.5 text-muted-foreground" />}
      />
    </SelectPrimitive.Trigger>
  );
}

function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  alignItemWithTrigger = true,
  style,
  ...props
}: SelectPrimitive.Popup.Props &
  Pick<
    SelectPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset" | "alignItemWithTrigger"
  >) {
  const optionWidth = React.useContext(SelectWidthContext)?.width ?? null;

  return (
    <>
      <SelectOptionSizer>{children}</SelectOptionSizer>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner
          side={side}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          alignItemWithTrigger={alignItemWithTrigger}
          className="isolate z-50"
        >
          <SelectPrimitive.Popup
            data-slot="select-content"
            data-align-trigger={alignItemWithTrigger}
            style={{
              minWidth:
                optionWidth != null
                  ? `max(${optionWidth}px, var(--anchor-width))`
                  : "var(--anchor-width)",
              ...style,
            }}
            className={cn(
              "relative isolate z-50 max-h-(--available-height) w-max max-w-(--available-width) origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
              className,
            )}
            {...props}
          >
            <SelectScrollUpButton />
            <SelectPrimitive.List>{children}</SelectPrimitive.List>
            <SelectScrollDownButton />
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </>
  );
}

function SelectLabel({ className, ...props }: SelectPrimitive.GroupLabel.Props) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      className={cn("px-2 py-1.5 text-xs text-muted-foreground", className)}
      {...props}
    />
  );
}

function SelectItem({ className, children, ...props }: SelectPrimitive.Item.Props) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex min-h-7 w-full cursor-default items-center gap-2 rounded-md py-1 pl-2 pr-7 text-xs/relaxed outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className,
      )}
      {...props}
    >
      <SelectPrimitive.ItemText className="flex flex-1 shrink-0 gap-2 whitespace-nowrap">
        {children}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator
        render={
          <span className="pointer-events-none absolute right-2 flex items-center justify-center" />
        }
      >
        <CheckIcon className="pointer-events-none" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({ className, ...props }: SelectPrimitive.Separator.Props) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-border/50", className)}
      {...props}
    />
  );
}

function SelectScrollUpButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollUpArrow>) {
  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-button"
      className={cn(
        "top-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    >
      <ChevronUpIcon />
    </SelectPrimitive.ScrollUpArrow>
  );
}

function SelectScrollDownButton({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.ScrollDownArrow>) {
  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-button"
      className={cn(
        "bottom-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-3.5",
        className,
      )}
      {...props}
    >
      <ChevronDownIcon />
    </SelectPrimitive.ScrollDownArrow>
  );
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
