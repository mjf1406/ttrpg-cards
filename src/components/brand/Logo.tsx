import PlayingCardsFan from "lucide-react/icons/playing-cards-fan";

import { APP_CONFIG } from "@/config/app";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: {
    icon: "size-6",
    text: "text-base",
  },
  lg: {
    icon: "size-12",
    text: "text-3xl",
  },
} as const;

type LogoSize = keyof typeof SIZES;
type LogoLayout = "horizontal" | "stacked" | "icon";

type LogoProps = {
  /** `sm` fits the navbar and footer. `lg` is the sign-in mark. */
  size?: LogoSize;
  /** `icon` is the mark alone (sidebar, loading). */
  layout?: LogoLayout;
  className?: string;
};

/** Playing-cards fan plus the product name. */
export function Logo({ size = "sm", layout = "horizontal", className }: LogoProps) {
  const styles = SIZES[size];

  if (layout === "icon") {
    return (
      <span
        className={cn("inline-flex shrink-0 items-center justify-center", styles.icon, className)}
      >
        <PlayingCardsFan aria-hidden className="size-full!" />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center text-foreground",
        layout === "stacked" ? "flex-col gap-2 text-center" : "gap-2",
        className,
      )}
    >
      <PlayingCardsFan aria-hidden className={cn("shrink-0", styles.icon)} />
      <span
        className={cn(
          "font-heading font-semibold leading-none tracking-tight whitespace-nowrap",
          styles.text,
        )}
      >
        {APP_CONFIG.name}
      </span>
    </span>
  );
}
