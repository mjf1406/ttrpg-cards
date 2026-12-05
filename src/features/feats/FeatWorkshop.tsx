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
import { useSrdFeats } from "@/hooks/srd/useSrdCatalog";
import { FeatCard } from "@/features/feats/FeatCard";
import { structuredTextToHtml } from "@/lib/cards/html";
import { compareText, sortKnownKeys } from "@/lib/cards/sort";
import {
  FEAT_COLOR_MODES,
  FEAT_PALETTE_IDS,
  FEAT_PALETTES,
  type FeatAppearance,
} from "@/lib/feats/appearance";
import { readFeats } from "@/lib/feats/catalog";
import { defaultFeatFilters, filterFeats, normalizeFeatFilters } from "@/lib/feats/filter";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import { readFeatWorkshop, writeFeatWorkshop } from "@/lib/feats/localStore";
import {
  FEAT_CATEGORIES,
  FEAT_CATEGORY_LABEL_KEYS,
  featKey,
  isFeatCategory,
  type Feat,
} from "@/lib/feats/types";

const featStore = {
  read: readFeatWorkshop,
  write: writeFeatWorkshop,
};

function categoryText(category: string, translate: (key: string) => string): string {
  if (isFeatCategory(category)) return translate(FEAT_CATEGORY_LABEL_KEYS[category]);
  return category;
}

export function FeatWorkshop() {
  const featsQuery = useSrdFeats();
  const bundled = useCallback(() => featsQuery.data ?? [], [featsQuery.data]);
  const { t } = useTranslation("feats");
  const { t: tCards } = useTranslation("cards");
  const groups = [
    [
      { id: "category-asc", label: t("sortCategoryAsc") },
      { id: "category-desc", label: t("sortCategoryDesc") },
    ],
    [
      { id: "name-asc", label: t("sortNameAsc") },
      { id: "name-desc", label: t("sortNameDesc") },
    ],
  ];

  if (featsQuery.isPending) return <PendingComponent inset />;
  if (featsQuery.isError) {
    return <SrdLoadError error={featsQuery.error} onRetry={() => void featsQuery.refetch()} />;
  }

  return (
    <DeckWorkshop
      kind="feat"
      store={featStore}
      bundled={bundled}
      keyOf={featKey}
      nameOf={(feat) => feat.name}
      htmlFor={(feat) => ({
        bodyHtml: structuredTextToHtml({
          description: feat.description,
          entries: feat.benefits,
        }),
        extraHtml: "",
      })}
      sortGroups={groups}
      sortKeys={(keys, byKey, mode, locale) =>
        sortKnownKeys(keys, byKey, (left, right) => {
          const descending = mode.endsWith("-desc");
          const primary = mode.startsWith("category")
            ? compareText(left.category, right.category, locale)
            : compareText(left.name, right.name, locale);
          if (primary !== 0) return descending ? -primary : primary;
          return compareText(left.name, right.name, locale);
        })
      }
      colorModes={FEAT_COLOR_MODES}
      colorModeLabel={(mode) => t(`color_${mode}`)}
      overflowLabel={tCards("longCards")}
      emptyTitle={t("deckEmptyTitle")}
      emptyDescription={t("deckEmptyBody")}
      removeLabel={t("removeCard")}
      pasteActionLabel={t("addShown")}
      importItems={readFeats}
      exportDocument={(items) => JSON.stringify(items, null, 2)}
      downloadName="feats.json"
      findPastedKey={(catalog, line) => {
        const match = catalog.find((feat) => feat.name.toLowerCase() === line);
        return match ? featKey(match) : null;
      }}
      renderBrowser={(api) => (
        <FeatBrowser
          catalog={api.catalog}
          addKeys={api.addKeys}
          removeKey={api.removeKey}
          deckKeys={api.keys}
          groups={groups}
        />
      )}
      renderLine={(feat) => <FeatLine feat={feat} />}
      renderCard={(props) => (
        <FeatCard
          feat={props.item}
          appearance={props.appearance}
          bodyHtml={props.bodyHtml}
          extraHtml={props.extraHtml}
          part={props.part}
          parts={props.parts}
          face={props.face}
        />
      )}
      renderAppearance={(appearance, onChange) => (
        <FeatAppearanceFields appearance={appearance} onChange={onChange} />
      )}
    />
  );
}

function FeatBrowser({
  catalog,
  addKeys,
  removeKey,
  deckKeys,
  groups,
}: {
  catalog: Feat[];
  addKeys: (keys: string[]) => void;
  removeKey: (key: string) => void;
  deckKeys: readonly string[];
  groups: Array<Array<{ id: string; label: string }>>;
}) {
  const { t } = useTranslation("feats");
  const [filters, setFilters] = useStoredFilters(
    STORAGE_KEYS.featBrowse,
    defaultFeatFilters,
    normalizeFeatFilters,
  );
  const selectedKeys = useMemo(() => new Set(deckKeys), [deckKeys]);
  const [browseSort, setBrowseSort] = useState<string | null>(null);
  const shown = useMemo(() => filterFeats(catalog, filters), [catalog, filters]);
  const sorted = useMemo(() => {
    if (!browseSort) return shown;
    const byKey = new Map(shown.map((feat) => [featKey(feat), feat]));
    return sortKnownKeys(shown.map(featKey), byKey, (left, right) => {
      const descending = browseSort.endsWith("-desc");
      const primary = browseSort.startsWith("category")
        ? compareText(left.category, right.category, "en")
        : compareText(left.name, right.name, "en");
      if (primary !== 0) return descending ? -primary : primary;
      return compareText(left.name, right.name, "en");
    }).flatMap((key) => {
      const feat = byKey.get(key);
      return feat ? [feat] : [];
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
      onAddShown={() => addKeys(sorted.map(featKey))}
      filters={
        <div className="flex flex-wrap items-end gap-2">
          <FilterSelect
            showLabel
            label={t("filterCategory")}
            value={filters.category || "all"}
            onChange={(category) =>
              setFilters({ ...filters, category: category === "all" ? "" : category })
            }
            options={[
              { value: "all", label: t("allCategories") },
              ...FEAT_CATEGORIES.map((category) => ({
                value: category,
                label: t(FEAT_CATEGORY_LABEL_KEYS[category]),
              })),
            ]}
          />
        </div>
      }
      list={
        <CatalogList
          items={sorted}
          keyOf={featKey}
          onPick={(key) => addKeys([key])}
          emptyLabel={t("noResults")}
          selectedKeys={selectedKeys}
          onRemove={removeKey}
          removeLabel={t("removeCard")}
          renderLine={(feat) => <FeatLine feat={feat} />}
        />
      }
    />
  );
}

function FeatLine({ feat }: { feat: Feat }) {
  const { t } = useTranslation("feats");
  const category = categoryText(feat.category, t);
  return (
    <span className="block min-w-0">
      <span className="block truncate text-sm">{feat.name}</span>
      <span className="block truncate text-xs text-muted-foreground">
        {category}
        {feat.prerequisite ? ` · ${feat.prerequisite}` : ""}
      </span>
    </span>
  );
}

function FeatAppearanceFields({
  appearance,
  onChange,
}: {
  appearance: FeatAppearance;
  onChange: (appearance: FeatAppearance) => void;
}) {
  const { t } = useTranslation("feats");
  const { t: tCards } = useTranslation("cards");
  const layout = appearance.layout;
  return (
    <SharedAppearanceFields
      appearance={appearance}
      onChange={onChange}
      colorModes={FEAT_COLOR_MODES}
      colorModeLabel={(mode) => t(`color_${mode}`)}
      overflowLabel={tCards("longCards")}
      backInfoLabel={t("backPrerequisite")}
      backDetailLabel={t("backCategory")}
      extra={
        <>
          {appearance.colorMode === "category" ? (
            <ColorSetChoice
              value={appearance.categoryPalette}
              options={paletteChoices(FEAT_PALETTE_IDS)}
              optionLabel={(id) => tCards(id === "custom" ? "palette_custom" : `palette_${id}`)}
              onChange={(id) => {
                const next = applyMapChoice(
                  {
                    palette: appearance.categoryPalette,
                    colors: appearance.categoryColors,
                    customColors: appearance.customCategoryColors,
                  },
                  id,
                  FEAT_PALETTES,
                );
                onChange({
                  ...appearance,
                  categoryPalette: next.palette,
                  categoryColors: next.colors,
                  customCategoryColors: next.customColors,
                });
              }}
            />
          ) : null}
          {appearance.colorMode === "category"
            ? FEAT_CATEGORIES.map((category) => (
                <Field key={category}>
                  <FieldLabel>{t(FEAT_CATEGORY_LABEL_KEYS[category])}</FieldLabel>
                  <Input
                    type="color"
                    value={appearance.categoryColors[category]}
                    onChange={(event) => {
                      const next = editMapColor(
                        {
                          palette: appearance.categoryPalette,
                          colors: appearance.categoryColors,
                          customColors: appearance.customCategoryColors,
                        },
                        category,
                        event.target.value,
                      );
                      onChange({
                        ...appearance,
                        categoryPalette: next.palette,
                        categoryColors: next.colors,
                        customCategoryColors: next.customColors,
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
            label={t("showCategory")}
            checked={layout.showCategory}
            onCheckedChange={(showCategory) =>
              onChange({ ...appearance, layout: { ...layout, showCategory } })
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
