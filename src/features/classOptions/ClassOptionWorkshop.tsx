import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import PendingComponent from "@/components/loading/PendingComponent";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DeckWorkshop } from "@/features/cards/DeckWorkshop";
import { SrdLoadError } from "@/features/cards/SrdLoadError";
import {
  ColorSetChoice,
  SharedAppearanceFields,
  SwitchRow,
} from "@/features/cards/SharedAppearanceFields";
import { applyMapChoice, editMapColor, paletteChoices } from "@/lib/cards/palettes";
import { BrowserChrome, CatalogList, FilterSelect } from "@/features/cards/workshopParts";
import { useStoredFilters } from "@/hooks/useStoredFilters";
import { useSrdClassOptions } from "@/hooks/srd/useSrdCatalog";
import { ClassOptionCard } from "@/features/classOptions/ClassOptionCard";
import { structuredTextToHtml } from "@/lib/cards/html";
import { compareText, sortKnownKeys } from "@/lib/cards/sort";
import {
  OPTION_COLOR_MODES,
  OPTION_PALETTE_IDS,
  OPTION_PALETTES,
  type OptionAppearance,
} from "@/lib/classOptions/appearance";
import { readClassOptions } from "@/lib/classOptions/catalog";
import {
  defaultOptionFilters,
  filterOptions,
  normalizeOptionFilters,
} from "@/lib/classOptions/filter";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import { readOptionWorkshop, writeOptionWorkshop } from "@/lib/classOptions/localStore";
import {
  OPTION_GROUPS,
  OPTION_GROUP_LABEL_KEYS,
  optionKey,
  type ClassOption,
} from "@/lib/classOptions/types";

const optionStore = {
  read: readOptionWorkshop,
  write: writeOptionWorkshop,
};

function groupText(group: ClassOption["group"], translate: (key: string) => string): string {
  return translate(OPTION_GROUP_LABEL_KEYS[group]);
}

export function ClassOptionWorkshop() {
  const optionsQuery = useSrdClassOptions();
  const bundled = useCallback(() => optionsQuery.data ?? [], [optionsQuery.data]);
  const { t } = useTranslation("classOptions");
  const { t: tCards } = useTranslation("cards");
  const groups = [
    [
      { id: "group-asc", label: t("sortGroupAsc") },
      { id: "group-desc", label: t("sortGroupDesc") },
    ],
    [
      { id: "name-asc", label: t("sortNameAsc") },
      { id: "name-desc", label: t("sortNameDesc") },
    ],
  ];

  if (optionsQuery.isPending) return <PendingComponent inset />;
  if (optionsQuery.isError) {
    return <SrdLoadError error={optionsQuery.error} onRetry={() => void optionsQuery.refetch()} />;
  }

  return (
    <DeckWorkshop
      kind="classOption"
      store={optionStore}
      bundled={bundled}
      keyOf={optionKey}
      nameOf={(option) => option.name}
      htmlFor={(option) => ({
        bodyHtml: structuredTextToHtml({
          description: option.description,
          entries: option.entries,
        }),
        extraHtml: "",
      })}
      sortGroups={groups}
      sortKeys={(keys, byKey, mode, locale) =>
        sortKnownKeys(keys, byKey, (left, right) => {
          const descending = mode.endsWith("-desc");
          const primary = mode.startsWith("group")
            ? compareText(left.group, right.group, locale)
            : compareText(left.name, right.name, locale);
          if (primary !== 0) return descending ? -primary : primary;
          return compareText(left.name, right.name, locale);
        })
      }
      colorModes={OPTION_COLOR_MODES}
      colorModeLabel={(mode) => t(`color_${mode}`)}
      overflowLabel={tCards("longCards")}
      emptyTitle={t("deckEmptyTitle")}
      emptyDescription={t("deckEmptyBody")}
      removeLabel={t("removeCard")}
      pasteActionLabel={t("addShown")}
      importItems={readClassOptions}
      exportDocument={(items) => JSON.stringify(items, null, 2)}
      downloadName="class-options.json"
      findPastedKey={(catalog, line) => {
        const match = catalog.find((option) => option.name.toLowerCase() === line);
        return match ? optionKey(match) : null;
      }}
      renderBrowser={(api) => (
        <OptionBrowser
          catalog={api.catalog}
          addKeys={api.addKeys}
          removeKey={api.removeKey}
          deckKeys={api.keys}
          groups={groups}
        />
      )}
      renderLine={(option) => <OptionLine option={option} />}
      renderCard={(props) => (
        <ClassOptionCard
          option={props.item}
          appearance={props.appearance}
          bodyHtml={props.bodyHtml}
          extraHtml={props.extraHtml}
          part={props.part}
          parts={props.parts}
          face={props.face}
        />
      )}
      renderAppearance={(appearance, onChange) => (
        <OptionAppearanceFields appearance={appearance} onChange={onChange} />
      )}
    />
  );
}

function OptionBrowser({
  catalog,
  addKeys,
  removeKey,
  deckKeys,
  groups,
}: {
  catalog: ClassOption[];
  addKeys: (keys: string[]) => void;
  removeKey: (key: string) => void;
  deckKeys: readonly string[];
  groups: Array<Array<{ id: string; label: string }>>;
}) {
  const { t } = useTranslation("classOptions");
  const [filters, setFilters] = useStoredFilters(
    STORAGE_KEYS.classOptionBrowse,
    defaultOptionFilters,
    normalizeOptionFilters,
  );
  const selectedKeys = useMemo(() => new Set(deckKeys), [deckKeys]);
  const [browseSort, setBrowseSort] = useState<string | null>(null);
  const shown = useMemo(() => filterOptions(catalog, filters), [catalog, filters]);
  const sorted = useMemo(() => {
    if (!browseSort) return shown;
    const byKey = new Map(shown.map((option) => [optionKey(option), option]));
    return sortKnownKeys(shown.map(optionKey), byKey, (left, right) => {
      const descending = browseSort.endsWith("-desc");
      const primary = browseSort.startsWith("group")
        ? compareText(left.group, right.group, "en")
        : compareText(left.name, right.name, "en");
      if (primary !== 0) return descending ? -primary : primary;
      return compareText(left.name, right.name, "en");
    }).flatMap((key) => {
      const option = byKey.get(key);
      return option ? [option] : [];
    });
  }, [browseSort, shown]);

  return (
    <BrowserChrome
      query={filters.query}
      onQuery={(query) => setFilters({ ...filters, query })}
      placeholder={t("searchPlaceholder")}
      countLabel={t("resultsCount", { count: sorted.length })}
      sortGroups={groups}
      sortValue={browseSort}
      onSort={setBrowseSort}
      onAddShown={() => addKeys(sorted.map(optionKey))}
      filters={
        <div className="flex flex-wrap items-end gap-2">
          <FilterSelect
            showLabel
            label={t("filterGroup")}
            value={filters.group || "all"}
            onChange={(group) => setFilters({ ...filters, group: group === "all" ? "" : group })}
            options={[
              { value: "all", label: t("allGroups") },
              ...OPTION_GROUPS.map((group) => ({
                value: group,
                label: t(OPTION_GROUP_LABEL_KEYS[group]),
              })),
            ]}
          />
        </div>
      }
      list={
        <CatalogList
          items={sorted}
          keyOf={optionKey}
          onPick={(key) => addKeys([key])}
          emptyLabel={t("noResults")}
          selectedKeys={selectedKeys}
          onRemove={removeKey}
          removeLabel={t("removeCard")}
          renderLine={(option) => <OptionLine option={option} />}
        />
      }
    />
  );
}

function OptionLine({ option }: { option: ClassOption }) {
  const { t } = useTranslation("classOptions");
  const group = groupText(option.group, t);
  const detail = option.prerequisite || option.cost;
  return (
    <span className="block min-w-0">
      <span className="block truncate text-sm">{option.name}</span>
      <span className="block truncate text-xs text-muted-foreground">
        {group}
        {detail ? ` · ${detail}` : ""}
      </span>
    </span>
  );
}

function OptionAppearanceFields({
  appearance,
  onChange,
}: {
  appearance: OptionAppearance;
  onChange: (appearance: OptionAppearance) => void;
}) {
  const { t } = useTranslation("classOptions");
  const { t: tCards } = useTranslation("cards");
  const layout = appearance.layout;
  return (
    <SharedAppearanceFields
      appearance={appearance}
      onChange={onChange}
      colorModes={OPTION_COLOR_MODES}
      colorModeLabel={(mode) => t(`color_${mode}`)}
      overflowLabel={tCards("longCards")}
      backInfoLabel={t("backDetail")}
      backDetailLabel={t("backGroup")}
      extra={
        <>
          {appearance.colorMode === "group" ? (
            <ColorSetChoice
              value={appearance.groupPalette}
              options={paletteChoices(OPTION_PALETTE_IDS)}
              optionLabel={(id) => tCards(id === "custom" ? "palette_custom" : `palette_${id}`)}
              onChange={(id) => {
                const next = applyMapChoice(
                  {
                    palette: appearance.groupPalette,
                    colors: appearance.groupColors,
                    customColors: appearance.customGroupColors,
                  },
                  id,
                  OPTION_PALETTES,
                );
                onChange({
                  ...appearance,
                  groupPalette: next.palette,
                  groupColors: next.colors,
                  customGroupColors: next.customColors,
                });
              }}
            />
          ) : null}
          {appearance.colorMode === "group"
            ? OPTION_GROUPS.map((group) => (
                <Field key={group}>
                  <FieldLabel>{t(OPTION_GROUP_LABEL_KEYS[group])}</FieldLabel>
                  <Input
                    type="color"
                    value={appearance.groupColors[group]}
                    onChange={(event) => {
                      const next = editMapColor(
                        {
                          palette: appearance.groupPalette,
                          colors: appearance.groupColors,
                          customColors: appearance.customGroupColors,
                        },
                        group,
                        event.target.value,
                      );
                      onChange({
                        ...appearance,
                        groupPalette: next.palette,
                        groupColors: next.colors,
                        customGroupColors: next.customColors,
                      });
                    }}
                  />
                </Field>
              ))
            : null}
          <SwitchRow
            label={t("showName")}
            checked={layout.showName}
            onCheckedChange={(showName) =>
              onChange({ ...appearance, layout: { ...layout, showName } })
            }
          />
          <SwitchRow
            label={t("showLevel")}
            checked={layout.showLevel}
            onCheckedChange={(showLevel) =>
              onChange({ ...appearance, layout: { ...layout, showLevel } })
            }
          />
          <SwitchRow
            label={t("showGroup")}
            checked={layout.showGroup}
            onCheckedChange={(showGroup) =>
              onChange({ ...appearance, layout: { ...layout, showGroup } })
            }
          />
          <SwitchRow
            label={t("showStats")}
            checked={layout.showStats}
            onCheckedChange={(showStats) =>
              onChange({ ...appearance, layout: { ...layout, showStats } })
            }
          />
          <SwitchRow
            label={t("showDescription")}
            checked={layout.showDescription}
            onCheckedChange={(showDescription) =>
              onChange({ ...appearance, layout: { ...layout, showDescription } })
            }
          />
          <Field>
            <FieldLabel>{tCards("footerText")}</FieldLabel>
            <Input
              value={layout.footerText}
              onChange={(event) =>
                onChange({ ...appearance, layout: { ...layout, footerText: event.target.value } })
              }
            />
          </Field>
        </>
      }
    />
  );
}
