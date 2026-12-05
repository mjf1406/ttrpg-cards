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
import { useSrdClassFeatures } from "@/hooks/srd/useSrdCatalog";
import { FeatureCard } from "@/features/classFeatures/FeatureCard";
import { structuredTextToHtml } from "@/lib/cards/html";
import { compareText, sortKnownKeys } from "@/lib/cards/sort";
import {
  FEATURE_CLASS_PALETTES,
  FEATURE_COLOR_MODES,
  type FeatureAppearance,
} from "@/lib/classFeatures/appearance";
import { CLASS_PALETTE_IDS } from "@/lib/cards/classPalettes";
import { readClassFeatures } from "@/lib/classFeatures/catalog";
import {
  defaultFeatureFilters,
  filterFeatures,
  normalizeFeatureFilters,
  subclassChoices,
} from "@/lib/classFeatures/filter";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import { readFeatureWorkshop, writeFeatureWorkshop } from "@/lib/classFeatures/localStore";
import { FEATURE_CLASSES, featureKey, type ClassFeature } from "@/lib/classFeatures/types";

const featureStore = {
  read: readFeatureWorkshop,
  write: writeFeatureWorkshop,
};

export function FeatureWorkshop() {
  const featuresQuery = useSrdClassFeatures();
  const bundled = useCallback(() => featuresQuery.data ?? [], [featuresQuery.data]);
  const { t } = useTranslation("classFeatures");
  const { t: tCards } = useTranslation("cards");
  const groups = [
    [
      { id: "level-asc", label: t("sortLevelAsc") },
      { id: "level-desc", label: t("sortLevelDesc") },
    ],
    [
      { id: "name-asc", label: t("sortNameAsc") },
      { id: "name-desc", label: t("sortNameDesc") },
    ],
    [
      { id: "class-asc", label: t("sortClassAsc") },
      { id: "class-desc", label: t("sortClassDesc") },
    ],
  ];

  if (featuresQuery.isPending) return <PendingComponent inset />;
  if (featuresQuery.isError) {
    return (
      <SrdLoadError error={featuresQuery.error} onRetry={() => void featuresQuery.refetch()} />
    );
  }

  return (
    <DeckWorkshop
      kind="classFeature"
      store={featureStore}
      bundled={bundled}
      keyOf={featureKey}
      nameOf={(feature) => feature.name}
      htmlFor={(feature) => ({
        bodyHtml: structuredTextToHtml({
          description: feature.description,
          entries: feature.entries,
          tables: feature.tables,
        }),
        extraHtml: "",
      })}
      sortGroups={groups}
      sortKeys={(keys, byKey, mode, locale) =>
        sortKnownKeys(keys, byKey, (left, right) => {
          const descending = mode.endsWith("-desc");
          const primary = mode.startsWith("level")
            ? left.level - right.level
            : mode.startsWith("class")
              ? compareText(left.className, right.className, locale)
              : compareText(left.name, right.name, locale);
          if (primary !== 0) return descending ? -primary : primary;
          const byName = compareText(left.name, right.name, locale);
          if (byName !== 0) return byName;
          return left.level - right.level;
        })
      }
      colorModes={FEATURE_COLOR_MODES}
      colorModeLabel={(mode) => t(`color_${mode}`)}
      overflowLabel={tCards("longCards")}
      emptyTitle={t("deckEmptyTitle")}
      emptyDescription={t("deckEmptyBody")}
      removeLabel={t("removeCard")}
      pasteActionLabel={t("addShown")}
      importItems={readClassFeatures}
      exportDocument={(items) => JSON.stringify(items, null, 2)}
      downloadName="class-features.json"
      findPastedKey={(catalog, line) => {
        const match = catalog.find((feature) => feature.name.toLowerCase() === line);
        return match ? featureKey(match) : null;
      }}
      renderBrowser={(api) => (
        <FeatureBrowser
          catalog={api.catalog}
          addKeys={api.addKeys}
          removeKey={api.removeKey}
          deckKeys={api.keys}
          groups={groups}
        />
      )}
      renderLine={(feature) => <FeatureLine feature={feature} />}
      renderCard={(props) => (
        <FeatureCard
          feature={props.item}
          appearance={props.appearance}
          bodyHtml={props.bodyHtml}
          extraHtml={props.extraHtml}
          part={props.part}
          parts={props.parts}
          face={props.face}
        />
      )}
      renderAppearance={(appearance, onChange) => (
        <FeatureAppearanceFields appearance={appearance} onChange={onChange} />
      )}
    />
  );
}

function FeatureBrowser({
  catalog,
  addKeys,
  removeKey,
  deckKeys,
  groups,
}: {
  catalog: ClassFeature[];
  addKeys: (keys: string[]) => void;
  removeKey: (key: string) => void;
  deckKeys: readonly string[];
  groups: Array<Array<{ id: string; label: string }>>;
}) {
  const { t } = useTranslation("classFeatures");
  const [filters, setFilters] = useStoredFilters(
    STORAGE_KEYS.classFeatureBrowse,
    defaultFeatureFilters,
    normalizeFeatureFilters,
  );
  const selectedKeys = useMemo(() => new Set(deckKeys), [deckKeys]);
  const [browseSort, setBrowseSort] = useState<string | null>(null);
  const shown = useMemo(() => filterFeatures(catalog, filters), [catalog, filters]);
  const subclasses = useMemo(
    () => subclassChoices(catalog, filters.className),
    [catalog, filters.className],
  );
  const sorted = useMemo(() => {
    if (!browseSort) return shown;
    const byKey = new Map(shown.map((feature) => [featureKey(feature), feature]));
    return sortKnownKeys(shown.map(featureKey), byKey, (left, right) => {
      const descending = browseSort.endsWith("-desc");
      const primary = browseSort.startsWith("level")
        ? left.level - right.level
        : browseSort.startsWith("class")
          ? compareText(left.className, right.className, "en")
          : compareText(left.name, right.name, "en");
      if (primary !== 0) return descending ? -primary : primary;
      return compareText(left.name, right.name, "en");
    }).flatMap((key) => {
      const feature = byKey.get(key);
      return feature ? [feature] : [];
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
      onAddShown={() => addKeys(sorted.map(featureKey))}
      filters={
        <div className="flex flex-wrap items-end gap-2">
          <FilterSelect
            showLabel
            label={t("filterClass")}
            value={filters.className || "all"}
            onChange={(className) =>
              setFilters({
                ...filters,
                className: className === "all" ? "" : className,
                subclassId: "",
              })
            }
            options={[
              { value: "all", label: t("allClasses") },
              ...FEATURE_CLASSES.map((name) => ({ value: name, label: t(`class_${name}`) })),
            ]}
          />
          <FilterSelect
            showLabel
            disabled={!filters.className}
            label={t("filterSubclass")}
            value={filters.subclassId || "all"}
            onChange={(subclassId) =>
              setFilters({ ...filters, subclassId: subclassId === "all" ? "" : subclassId })
            }
            options={[
              { value: "all", label: t("allSubclasses") },
              { value: "core", label: t("coreOnly") },
              ...subclasses.map((choice) => ({ value: choice.id, label: choice.name })),
            ]}
          />
        </div>
      }
      list={
        <CatalogList
          items={sorted}
          keyOf={featureKey}
          onPick={(key) => addKeys([key])}
          emptyLabel={t("noResults")}
          selectedKeys={selectedKeys}
          onRemove={removeKey}
          removeLabel={t("removeCard")}
          renderLine={(feature) => <FeatureLine feature={feature} />}
        />
      }
    />
  );
}

function FeatureLine({ feature }: { feature: ClassFeature }) {
  const { t } = useTranslation("classFeatures");
  const detail = feature.subclassName
    ? `${feature.className} · ${feature.subclassName}`
    : feature.className;
  return (
    <span className="block min-w-0">
      <span className="block truncate text-sm">{feature.name}</span>
      <span className="block truncate text-xs text-muted-foreground">
        {detail} · {t("levelValue", { level: feature.level })}
      </span>
    </span>
  );
}

function FeatureAppearanceFields({
  appearance,
  onChange,
}: {
  appearance: FeatureAppearance;
  onChange: (appearance: FeatureAppearance) => void;
}) {
  const { t } = useTranslation("classFeatures");
  const { t: tCards } = useTranslation("cards");
  const layout = appearance.layout;
  return (
    <SharedAppearanceFields
      appearance={appearance}
      onChange={onChange}
      colorModes={FEATURE_COLOR_MODES}
      colorModeLabel={(mode) => t(`color_${mode}`)}
      overflowLabel={tCards("longCards")}
      backInfoLabel={t("backLevel")}
      backDetailLabel={t("backClass")}
      extra={
        <>
          {appearance.colorMode === "class" ? (
            <ColorSetChoice
              value={appearance.classPalette}
              options={paletteChoices(CLASS_PALETTE_IDS)}
              optionLabel={(id) => tCards(id === "custom" ? "palette_custom" : `palette_${id}`)}
              onChange={(id) => {
                const next = applyMapChoice(
                  {
                    palette: appearance.classPalette,
                    colors: appearance.classColors,
                    customColors: appearance.customClassColors,
                  },
                  id,
                  FEATURE_CLASS_PALETTES,
                );
                onChange({
                  ...appearance,
                  classPalette: next.palette,
                  classColors: next.colors,
                  customClassColors: next.customColors,
                });
              }}
            />
          ) : null}
          {appearance.colorMode === "class"
            ? FEATURE_CLASSES.map((className) => (
                <Field key={className}>
                  <FieldLabel>{t(`class_${className}`)}</FieldLabel>
                  <Input
                    type="color"
                    value={appearance.classColors[className]}
                    onChange={(event) => {
                      const next = editMapColor(
                        {
                          palette: appearance.classPalette,
                          colors: appearance.classColors,
                          customColors: appearance.customClassColors,
                        },
                        className,
                        event.target.value,
                      );
                      onChange({
                        ...appearance,
                        classPalette: next.palette,
                        classColors: next.colors,
                        customClassColors: next.customColors,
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
            label={t("showClass")}
            checked={layout.showClass}
            onCheckedChange={(showClass) =>
              onChange({ ...appearance, layout: { ...layout, showClass } })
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
