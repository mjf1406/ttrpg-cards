import { useVirtualizer } from "@tanstack/react-virtual";
import { Fragment, useRef, type CSSProperties, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { SearchIcon, Trash2Icon, XIcon } from "lucide-react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function FilterSelect({
  label,
  value,
  options,
  onChange,
  contentClassName,
  triggerStyle,
  showLabel = false,
  disabled = false,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string; content?: ReactNode }>;
  onChange: (value: string) => void;
  contentClassName?: string;
  triggerStyle?: CSSProperties;
  showLabel?: boolean;
  disabled?: boolean;
}) {
  const selected = options.find((option) => option.value === value);
  const select = (
    <Select
      disabled={disabled}
      items={options.map((option) => ({ value: option.value, label: option.label }))}
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next);
      }}
    >
      <SelectTrigger size="sm" aria-label={label} disabled={disabled} style={triggerStyle}>
        <SelectValue>{() => selected?.label ?? ""}</SelectValue>
      </SelectTrigger>
      <SelectContent className={contentClassName}>
        <SelectGroup>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className={option.content ? "h-auto py-1.5 pr-7" : undefined}
            >
              {option.content ?? option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
  if (!showLabel) return select;
  return (
    <div className="flex flex-col justify-end gap-1">
      <span className={cn("text-xs leading-none text-muted-foreground", disabled && "opacity-50")}>
        {label}
      </span>
      {select}
    </div>
  );
}

export function SortMenu({
  disabled = false,
  value,
  groups,
  onSort,
}: {
  disabled?: boolean;
  value: string | null;
  groups: Array<Array<{ id: string; label: string }>>;
  onSort: (mode: string) => void;
}) {
  const { t } = useTranslation("cards");
  const ids = new Set(groups.flat().map((option) => option.id));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button type="button" variant="outline" size="sm" disabled={disabled} />}
      >
        {t("sortDeck")}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup
          value={value ?? ""}
          onValueChange={(next) => {
            if (ids.has(next)) onSort(next);
          }}
        >
          {groups.map((group, index) => (
            <Fragment key={group[0]?.id ?? index}>
              {index > 0 ? <DropdownMenuSeparator /> : null}
              {group.map((mode) => (
                <DropdownMenuRadioItem key={mode.id} value={mode.id} closeOnClick>
                  {mode.label}
                </DropdownMenuRadioItem>
              ))}
            </Fragment>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function CatalogList<T>({
  items,
  keyOf,
  onPick,
  renderLine,
  emptyLabel,
  selectedKeys,
  onRemove,
  removeLabel,
}: {
  items: readonly T[];
  keyOf: (item: T) => string;
  onPick: (key: string) => void;
  renderLine: (item: T) => ReactNode;
  emptyLabel: string;
  selectedKeys?: ReadonlySet<string>;
  onRemove?: (key: string) => void;
  removeLabel?: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 56,
    overscan: 8,
  });

  return (
    <div ref={listRef} className="min-h-0 flex-1 overflow-auto">
      {items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>{emptyLabel}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((row) => {
            const item = items[row.index];
            if (!item) return null;
            const key = keyOf(item);
            const selected = selectedKeys?.has(key) ?? false;
            return (
              <div
                key={key}
                className="absolute top-0 left-0 flex w-full items-center gap-2 px-1"
                style={{ height: row.size, transform: `translateY(${row.start}px)` }}
              >
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  onClick={() => onPick(key)}
                >
                  {renderLine(item)}
                </button>
                {selected && onRemove && removeLabel ? (
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon-sm"
                    className="mr-1 shrink-0"
                    aria-label={removeLabel}
                    onClick={() => onRemove(key)}
                  >
                    <Trash2Icon />
                  </Button>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function BrowserChrome({
  query,
  onQuery,
  placeholder,
  filters,
  countLabel,
  sortGroups,
  sortValue,
  onSort,
  onAddShown,
  list,
}: {
  query: string;
  onQuery: (query: string) => void;
  placeholder: string;
  filters?: ReactNode;
  countLabel: string;
  sortGroups: Array<Array<{ id: string; label: string }>>;
  sortValue: string | null;
  onSort: (mode: string) => void;
  onAddShown: () => void;
  list: ReactNode;
}) {
  const { t } = useTranslation("cards");
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-3">
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          value={query}
          placeholder={placeholder}
          aria-label={placeholder}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => onQuery(event.target.value)}
        />
        {query ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label={t("searchClear")}
              onClick={() => onQuery("")}
            >
              <XIcon />
            </InputGroupButton>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
      {filters}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{countLabel}</p>
        <div className="flex items-center gap-2">
          <SortMenu value={sortValue} groups={sortGroups} onSort={onSort} />
          <Button type="button" size="sm" variant="secondary" onClick={onAddShown}>
            {t("addShown")}
          </Button>
        </div>
      </div>
      {list}
    </div>
  );
}

export function DeckList<T>({
  items,
  focusKey,
  keyOf,
  renderLine,
  onFocus,
  onClear,
  onRemove,
  onReorder,
  showHeading = true,
  removeLabel,
}: {
  items: readonly T[];
  focusKey: string | null;
  keyOf: (item: T) => string;
  renderLine: (item: T) => ReactNode;
  onFocus: (key: string) => void;
  onClear: () => void;
  onRemove: (key: string) => void;
  onReorder: (from: number, to: number) => void;
  showHeading?: boolean;
  removeLabel: string;
}) {
  const { t } = useTranslation("cards");
  const listRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 45,
    overscan: 8,
  });

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div
        className={cn("flex items-center gap-2", showHeading ? "justify-between" : "justify-end")}
      >
        {showHeading ? (
          <h2 className="text-sm font-medium">{t("deckTitle", { count: items.length })}</h2>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClear}
          disabled={items.length === 0}
        >
          {t("clearDeck")}
        </Button>
      </div>
      <div ref={listRef} className="min-h-0 flex-1 overflow-auto">
        <ul className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((row) => {
            const item = items[row.index];
            if (!item) return null;
            const key = keyOf(item);
            return (
              <li
                key={key}
                draggable
                onDragStart={(event) => event.dataTransfer.setData("text/plain", String(row.index))}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const from = Number(event.dataTransfer.getData("text/plain"));
                  onReorder(from, row.index);
                }}
                className="absolute top-0 left-0 flex w-full items-center gap-2 border-b py-1"
                style={{ height: row.size, transform: `translateY(${row.start}px)` }}
              >
                <button
                  type="button"
                  className={`min-w-0 flex-1 text-left ${focusKey === key ? "font-medium" : ""}`}
                  onClick={() => onFocus(key)}
                >
                  {renderLine(item)}
                </button>
                <Button
                  type="button"
                  variant="destructive"
                  size="icon-sm"
                  className="mr-1"
                  aria-label={removeLabel}
                  onClick={() => onRemove(key)}
                >
                  <Trash2Icon />
                </Button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

export function NameDialog({
  open,
  title,
  description,
  name,
  invalid,
  onNameChange,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  title: string;
  description?: string;
  name: string;
  invalid: boolean;
  onNameChange: (value: string) => void;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
}) {
  const { t } = useTranslation("cards");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        <FieldGroup>
          <Field data-invalid={invalid || undefined}>
            <FieldLabel>{t("listName")}</FieldLabel>
            <Input
              value={name}
              aria-invalid={invalid}
              onChange={(event) => onNameChange(event.target.value)}
            />
          </Field>
        </FieldGroup>
        <DialogFooter>
          <Button type="button" onClick={onSubmit}>
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
