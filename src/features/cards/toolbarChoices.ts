import {
  useLayoutEffect,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";

export type ToolbarOption = {
  value: string;
  label: string;
  content?: ReactNode;
  icon: ReactNode;
  disabled?: boolean;
};

export type ToolbarChoice = {
  id: string;
  label: string;
  value: string;
  options: readonly ToolbarOption[];
  onChange: (value: string) => void;
  description?: string;
  descriptionClassName?: string;
  buttonStyle?: CSSProperties;
  disabled?: boolean;
};

export type ToolbarLayoutMode = "full" | "icons";

export type ToolbarLayout = {
  mode: ToolbarLayoutMode;
  visibleCount: number;
};

export function choiceLabel(choice: ToolbarChoice): string {
  return choice.options.find((option) => option.value === choice.value)?.label ?? "";
}

/** How many leading icons fit. The rest go behind the more button. */
export function visibleIconCount(
  widths: readonly number[],
  moreWidth: number,
  gap: number,
  available: number,
): number {
  const used = (count: number, withMore: boolean) => {
    let width = 0;
    for (let index = 0; index < count; index += 1) width += widths[index] ?? 0;
    if (count > 1) width += gap * (count - 1);
    if (withMore) width += (count > 0 ? gap : 0) + moreWidth;
    return width;
  };

  const count = widths.length;
  if (used(count, false) <= available + 1) return count;

  let visible = count;
  while (visible > 0 && used(visible, true) > available + 1) visible -= 1;
  return visible;
}

const RETURN_SLACK_PX = 48;

function rowContentWidth(row: HTMLElement): number {
  const gap = Number.parseFloat(getComputedStyle(row).columnGap);
  const gapPx = Number.isFinite(gap) ? gap : 0;
  let width = 0;
  [...row.children].forEach((child, index) => {
    if (!(child instanceof HTMLElement)) return;
    width += child.offsetWidth;
    if (index > 0) width += gapPx;
  });
  return width;
}

/**
 * Full row when the labels fit.
 * Icon row when they do not.
 * `visibleCount` is how many icons stay in the row.
 */
export function useToolbarLayout(
  slotRef: RefObject<HTMLElement | null>,
  fullRowRef: RefObject<HTMLElement | null>,
  iconRowRef: RefObject<HTMLElement | null>,
  itemCount: number,
  measureKey: string,
): ToolbarLayout {
  const [mode, setMode] = useState<ToolbarLayoutMode>("full");
  const [visibleCount, setVisibleCount] = useState(itemCount);

  useLayoutEffect(() => {
    const slot = slotRef.current;
    const iconRow = iconRowRef.current;
    if (!slot || !iconRow) return;

    const measure = () => {
      const available = slot.clientWidth;
      const fullRow = fullRowRef.current;
      const fullWidth = fullRow ? rowContentWidth(fullRow) : 0;
      if (fullWidth > 0 && available > 0) {
        const limit = mode === "icons" ? available - RETURN_SLACK_PX : available + 1;
        const nextMode: ToolbarLayoutMode = fullWidth <= limit ? "full" : "icons";
        setMode((current) => (current === nextMode ? current : nextMode));
      }

      const widths = [...iconRow.querySelectorAll<HTMLElement>("[data-toolbar-measure]")].map(
        (el) => el.offsetWidth,
      );
      if (widths.length === 0) return;
      const more = iconRow.querySelector<HTMLElement>("[data-toolbar-more-measure]");
      const gap = Number.parseFloat(getComputedStyle(iconRow).columnGap);
      const nextVisible = visibleIconCount(
        widths,
        more?.offsetWidth ?? 0,
        Number.isFinite(gap) ? gap : 0,
        available,
      );
      setVisibleCount((current) => (current === nextVisible ? current : nextVisible));
    };

    measure();
    const observer = new ResizeObserver(() => measure());
    observer.observe(slot);
    observer.observe(iconRow);
    const fullRow = fullRowRef.current;
    if (fullRow) observer.observe(fullRow);
    return () => observer.disconnect();
  }, [slotRef, fullRowRef, iconRowRef, itemCount, measureKey, mode]);

  return { mode, visibleCount };
}
