import { isValidElement, type CSSProperties, type ReactNode } from "react";
import { ChevronDownIcon, MoreVerticalIcon } from "lucide-react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  choiceLabel,
  type ToolbarChoice,
  type ToolbarOption,
} from "@/features/cards/toolbarChoices";

function optionFontStyle(option: ToolbarOption): CSSProperties | undefined {
  if (!isValidElement(option.content)) return undefined;
  const style = (option.content.props as { style?: CSSProperties }).style;
  if (!style?.fontFamily) return undefined;
  return { fontFamily: style.fontFamily };
}

function isMenuSurface(node: EventTarget | null): boolean {
  return node instanceof Element && node.closest("[data-slot='dropdown-menu-content']") !== null;
}

function ChoiceBlock({ choice }: { choice: ToolbarChoice }) {
  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>{choice.label}</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={choice.value}
        onValueChange={(next) => {
          if (choice.disabled || !next) return;
          choice.onChange(next);
        }}
      >
        {choice.options.map((option) => (
          <DropdownMenuRadioItem
            key={option.value}
            value={option.value}
            closeOnClick
            disabled={choice.disabled || option.disabled}
            className={option.content ? "h-auto items-start py-1.5" : undefined}
          >
            <span className={cn("flex gap-2", option.content ? "items-start" : "items-center")}>
              <span
                className={cn(
                  "flex size-3.5 shrink-0 items-center justify-center",
                  option.content && "mt-0.5",
                )}
              >
                {option.icon}
              </span>
              <span className="whitespace-nowrap">{option.content ?? option.label}</span>
            </span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      {choice.description ? (
        <p className={cn("px-2 py-1.5 text-xs text-muted-foreground", choice.descriptionClassName)}>
          {choice.description}
        </p>
      ) : null}
    </DropdownMenuGroup>
  );
}

export function ValueMenu({ choice }: { choice: ToolbarChoice }) {
  const current = choiceLabel(choice);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={choice.disabled}
        render={
          <Button
            type="button"
            variant="outline"
            className="shrink-0 justify-between text-left"
            style={choice.buttonStyle}
            disabled={choice.disabled}
            aria-label={`${choice.label}: ${current}`}
          />
        }
      >
        <span className="inline-grid justify-items-start text-left">
          <span className="col-start-1 row-start-1 justify-self-start text-left whitespace-nowrap">
            {current}
          </span>
          {choice.options.map((option) => (
            <span
              key={option.value}
              className="invisible col-start-1 row-start-1 h-0 overflow-hidden whitespace-nowrap"
              style={optionFontStyle(option)}
              aria-hidden
            >
              {option.label}
            </span>
          ))}
        </span>
        <ChevronDownIcon data-icon="inline-end" className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <ChoiceBlock choice={choice} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function IconValueMenu({ choice }: { choice: ToolbarChoice }) {
  const current = choiceLabel(choice);
  const currentOption =
    choice.options.find((option) => option.value === choice.value) ?? choice.options[0];
  const tip = current ? `${choice.label}: ${current}` : choice.label;
  return (
    <Tooltip>
      <DropdownMenu>
        <TooltipTrigger
          render={
            <DropdownMenuTrigger
              disabled={choice.disabled}
              render={
                <Button
                  type="button"
                  variant="outline"
                  className="h-7 shrink-0 gap-0.5 px-1.5"
                  style={choice.buttonStyle}
                  disabled={choice.disabled}
                  aria-label={tip}
                />
              }
            />
          }
        >
          {currentOption?.icon}
          <ChevronDownIcon data-icon="inline-end" className="size-3 text-muted-foreground" />
        </TooltipTrigger>
        <TooltipContent>{tip}</TooltipContent>
        <DropdownMenuContent align="start">
          <ChoiceBlock choice={choice} />
        </DropdownMenuContent>
      </DropdownMenu>
    </Tooltip>
  );
}

export function IconAction({
  label,
  onClick,
  variant = "outline",
  children,
}: {
  label: string;
  onClick: () => void;
  variant?: "outline" | "secondary";
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant={variant}
            size="icon"
            className="shrink-0"
            aria-label={label}
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export function ToolbarMoreButton({ label }: { label: string }) {
  return (
    <Button type="button" variant="outline" size="icon" className="shrink-0" aria-label={label}>
      <MoreVerticalIcon />
    </Button>
  );
}

export function ToolbarOverflow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Popover
      modal={false}
      onOpenChange={(next, details) => {
        if (next) return;
        if (details.reason !== "outside-press" && details.reason !== "focus-out") return;
        const related = "relatedTarget" in details.event ? details.event.relatedTarget : null;
        if (isMenuSurface(details.event.target) || isMenuSurface(related)) details.cancel();
      }}
    >
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="shrink-0"
            aria-label={label}
          />
        }
      >
        <MoreVerticalIcon />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-max max-w-(--available-width) flex-row flex-wrap items-center gap-1 p-1.5"
      >
        {children}
      </PopoverContent>
    </Popover>
  );
}
