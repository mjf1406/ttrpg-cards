import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";

export type ToolbarChoice = {
  id: string;
  label: string;
  value: string;
  options: Array<{ value: string; label: string; content?: ReactNode }>;
  onChange: (value: string) => void;
  description?: string;
  buttonStyle?: CSSProperties;
  disabled?: boolean;
};

export function choiceLabel(choice: ToolbarChoice): string {
  return choice.options.find((option) => option.value === choice.value)?.label ?? "";
}

export function joinSummary(parts: readonly string[]): string {
  return parts.filter((part) => part.length > 0).join(" · ");
}

/** Switches the toolbar to grouped menus when the full row is wider than the pane. */
export function useToolbarCompact(
  ref: RefObject<HTMLDivElement | null>,
  measureKey: string,
): boolean {
  const [compact, setCompact] = useState(false);
  const overflowAt = useRef(0);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    const measure = () => {
      const width = el.clientWidth;
      const isCompact = el.dataset.compact === "true";
      if (!isCompact && el.scrollWidth > width + 1) {
        overflowAt.current = width;
        setCompact(true);
        return;
      }
      if (isCompact && width > overflowAt.current + 48) setCompact(false);
    };

    measure();
    const observer = new ResizeObserver(() => measure());
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, measureKey, compact]);

  return compact;
}
