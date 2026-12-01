import { Fragment, type ReactNode } from "react";
import { ChevronDownIcon } from "lucide-react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { choiceLabel, type ToolbarChoice } from "@/features/cards/toolbarChoices";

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
            disabled={choice.disabled}
            className={option.content ? "h-auto items-start py-1.5" : undefined}
          >
            {option.content ?? option.label}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
      {choice.description ? (
        <p className="px-2 py-1.5 text-xs text-muted-foreground">{choice.description}</p>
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
            className="shrink-0"
            style={choice.buttonStyle}
            disabled={choice.disabled}
            aria-label={`${choice.label}: ${current}`}
          />
        }
      >
        {current}
        <ChevronDownIcon data-icon="inline-end" className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <ChoiceBlock choice={choice} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function ChoiceGroupMenu({
  label,
  summary,
  summaryClassName,
  choices,
  footer,
}: {
  label: string;
  summary: string;
  summaryClassName?: string;
  choices: readonly ToolbarChoice[];
  footer?: ReactNode;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="outline"
            className="shrink-0"
            aria-label={`${label}: ${summary}`}
          />
        }
      >
        <span className="text-muted-foreground">{label}</span>
        <span className={cn("max-w-56 truncate", summaryClassName)}>{summary}</span>
        <ChevronDownIcon data-icon="inline-end" className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        {choices.map((choice, index) => (
          <Fragment key={choice.id}>
            {index > 0 ? <DropdownMenuSeparator /> : null}
            <ChoiceBlock choice={choice} />
          </Fragment>
        ))}
        {footer ? (
          <>
            <DropdownMenuSeparator />
            {footer}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
