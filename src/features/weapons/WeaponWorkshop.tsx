import { BookOpenIcon, HammerIcon } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import PendingComponent from "@/components/loading/PendingComponent";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DeckWorkshop } from "@/features/cards/DeckWorkshop";
import { SrdLoadError } from "@/features/cards/SrdLoadError";
import {
  ChoiceField,
  ColorSetChoice,
  SharedAppearanceFields,
  SwitchRow,
} from "@/features/cards/SharedAppearanceFields";
import { applyMapChoice, editMapColor, paletteChoices } from "@/lib/cards/palettes";
import { BrowserChrome, CatalogList, FilterSelect } from "@/features/cards/workshopParts";
import { useStoredFilters } from "@/hooks/useStoredFilters";
import { useSrdItemPrices, useSrdWeapons } from "@/hooks/srd/useSrdCatalog";
import { WeaponCard } from "@/features/weapons/WeaponCard";
import { structuredTextToHtml } from "@/lib/cards/html";
import { compareText, sortKnownKeys } from "@/lib/cards/sort";
import { readWeapons } from "@/lib/weapons/catalog";
import { defaultWeaponFilters, filterWeapons, normalizeWeaponFilters } from "@/lib/weapons/filter";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import {
  RARITY_MARK_MODES,
  RARITY_PRESETS,
  RARITY_PRESET_IDS,
  WEAPON_COLOR_MODES,
  type WeaponAppearance,
} from "@/lib/weapons/appearance";
import { readWeaponWorkshop, writeWeaponWorkshop } from "@/lib/weapons/localStore";
import { PRICE_MODES, isPriceMode } from "@/lib/weapons/price";
import {
  CATEGORY_LABEL_KEYS,
  ITEM_CATEGORIES,
  WEAPON_RARITIES,
  isItemCategory,
  primaryRarity,
  weaponKey,
  type MagicWeapon,
  type WeaponRarity,
} from "@/lib/weapons/types";

const weaponStore = {
  read: readWeaponWorkshop,
  write: writeWeaponWorkshop,
};

const RARITY_RANK: Record<WeaponRarity, number> = {
  Common: 0,
  Uncommon: 1,
  Rare: 2,
  "Very Rare": 3,
  Legendary: 4,
  Artifact: 5,
};

function rarityRank(rarity: string): number {
  const primary = primaryRarity(rarity);
  return primary ? RARITY_RANK[primary] : 99;
}

export function WeaponWorkshop() {
  const weaponsQuery = useSrdWeapons();
  const pricesQuery = useSrdItemPrices();
  const bundled = useCallback(() => weaponsQuery.data ?? [], [weaponsQuery.data]);
  const { t } = useTranslation("weapons");
  const { t: tCards } = useTranslation("cards");
  const groups = [
    [
      { id: "rarity-asc", label: t("sortRarityAsc") },
      { id: "rarity-desc", label: t("sortRarityDesc") },
    ],
    [
      { id: "name-asc", label: t("sortNameAsc") },
      { id: "name-desc", label: t("sortNameDesc") },
    ],
  ];

  if (weaponsQuery.isPending || pricesQuery.isPending) return <PendingComponent inset />;
  if (weaponsQuery.isError || pricesQuery.isError || !pricesQuery.data) {
    return (
      <SrdLoadError
        error={weaponsQuery.error ?? pricesQuery.error}
        onRetry={() => {
          void weaponsQuery.refetch();
          void pricesQuery.refetch();
        }}
      />
    );
  }

  return (
    <DeckWorkshop
      kind="weapon"
      store={weaponStore}
      bundled={bundled}
      keyOf={weaponKey}
      nameOf={(weapon) => weapon.name}
      htmlFor={(weapon) => ({
        bodyHtml: structuredTextToHtml({
          description: weapon.description,
          entries: weapon.entries,
          tables: weapon.tables,
          variants: weapon.variants.map((variant) => ({
            name: variant.name,
            detail: variant.rarity,
          })),
          variantsLabel: t("variants"),
        }),
        extraHtml: "",
      })}
      sortGroups={groups}
      sortKeys={(keys, byKey, mode, locale) =>
        sortKnownKeys(keys, byKey, (left, right) => {
          const descending = mode.endsWith("-desc");
          const primary = mode.startsWith("rarity")
            ? rarityRank(left.rarity) - rarityRank(right.rarity)
            : compareText(left.name, right.name, locale);
          if (primary !== 0) return descending ? -primary : primary;
          return compareText(left.name, right.name, locale);
        })
      }
      colorModes={WEAPON_COLOR_MODES}
      colorModeLabel={(mode) => t(`color_${mode}`)}
      overflowLabel={tCards("longCards")}
      toolbarChoices={(appearance, onChange) => [
        {
          id: "price-mode",
          label: t("priceMode"),
          value: appearance.priceMode,
          description: t("priceModeHint"),
          onChange: (next) => {
            if (!isPriceMode(next)) return;
            onChange({ ...appearance, priceMode: next });
          },
          options: PRICE_MODES.map((mode) => ({
            value: mode,
            label: t(`price_${mode}`),
            icon: mode === "homebrew" ? <HammerIcon /> : <BookOpenIcon />,
          })),
        },
      ]}
      emptyTitle={t("deckEmptyTitle")}
      emptyDescription={t("deckEmptyBody")}
      removeLabel={t("removeCard")}
      pasteActionLabel={t("addShown")}
      importItems={readWeapons}
      exportDocument={(items) => JSON.stringify(items, null, 2)}
      downloadName="magic-items.json"
      findPastedKey={(catalog, line) => {
        const match = catalog.find((weapon) => weapon.name.toLowerCase() === line);
        return match ? weaponKey(match) : null;
      }}
      renderBrowser={(api) => (
        <WeaponBrowser
          catalog={api.catalog}
          addKeys={api.addKeys}
          removeKey={api.removeKey}
          deckKeys={api.keys}
          groups={groups}
        />
      )}
      renderLine={(weapon) => <WeaponLine weapon={weapon} />}
      renderCard={(props) => (
        <WeaponCard
          weapon={props.item}
          appearance={props.appearance}
          bodyHtml={props.bodyHtml}
          extraHtml={props.extraHtml}
          part={props.part}
          parts={props.parts}
          face={props.face}
          prices={pricesQuery.data}
        />
      )}
      renderAppearance={(appearance, onChange) => (
        <WeaponAppearanceFields appearance={appearance} onChange={onChange} />
      )}
    />
  );
}

function WeaponBrowser({
  catalog,
  addKeys,
  removeKey,
  deckKeys,
  groups,
}: {
  catalog: MagicWeapon[];
  addKeys: (keys: string[]) => void;
  removeKey: (key: string) => void;
  deckKeys: readonly string[];
  groups: Array<Array<{ id: string; label: string }>>;
}) {
  const { t } = useTranslation("weapons");
  const [filters, setFilters] = useStoredFilters(
    STORAGE_KEYS.weaponBrowse,
    defaultWeaponFilters,
    normalizeWeaponFilters,
  );
  const selectedKeys = useMemo(() => new Set(deckKeys), [deckKeys]);
  const [browseSort, setBrowseSort] = useState<string | null>(null);
  const shown = useMemo(() => filterWeapons(catalog, filters), [catalog, filters]);
  const sorted = useMemo(() => {
    if (!browseSort) return shown;
    const byKey = new Map(shown.map((weapon) => [weaponKey(weapon), weapon]));
    return sortKnownKeys(shown.map(weaponKey), byKey, (left, right) => {
      const descending = browseSort.endsWith("-desc");
      const primary = browseSort.startsWith("rarity")
        ? rarityRank(left.rarity) - rarityRank(right.rarity)
        : compareText(left.name, right.name, "en");
      if (primary !== 0) return descending ? -primary : primary;
      return compareText(left.name, right.name, "en");
    }).flatMap((key) => {
      const weapon = byKey.get(key);
      return weapon ? [weapon] : [];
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
      onAddShown={() => addKeys(sorted.map(weaponKey))}
      filters={
        <div className="flex flex-wrap items-end gap-2">
          <FilterSelect
            showLabel
            label={t("category")}
            value={filters.category || "all"}
            onChange={(category) =>
              setFilters({ ...filters, category: category === "all" ? "" : category })
            }
            options={[
              { value: "all", label: t("allCategories") },
              ...ITEM_CATEGORIES.map((category) => ({
                value: category,
                label: t(CATEGORY_LABEL_KEYS[category]),
              })),
            ]}
          />
          <FilterSelect
            showLabel
            label={t("filterRarity")}
            value={filters.rarity || "all"}
            onChange={(rarity) =>
              setFilters({ ...filters, rarity: rarity === "all" ? "" : rarity })
            }
            options={[
              { value: "all", label: t("allRarities") },
              ...WEAPON_RARITIES.map((rarity) => ({
                value: rarity,
                label: t(`rarity_${rarity.replaceAll(" ", "")}`),
              })),
            ]}
          />
          <FilterSelect
            showLabel
            label={t("attunement")}
            value={filters.attunement || "all"}
            onChange={(attunement) =>
              setFilters({
                ...filters,
                attunement: attunement === "yes" || attunement === "no" ? attunement : "",
              })
            }
            options={[
              { value: "all", label: t("attunementAny") },
              { value: "yes", label: t("attunementYes") },
              { value: "no", label: t("attunementNo") },
            ]}
          />
        </div>
      }
      list={
        <CatalogList
          items={sorted}
          keyOf={weaponKey}
          onPick={(key) => addKeys([key])}
          emptyLabel={t("noResults")}
          selectedKeys={selectedKeys}
          onRemove={removeKey}
          removeLabel={t("removeCard")}
          renderLine={(weapon) => <WeaponLine weapon={weapon} />}
        />
      }
    />
  );
}

function WeaponLine({ weapon }: { weapon: MagicWeapon }) {
  const { t } = useTranslation("weapons");
  const rarity = primaryRarity(weapon.rarity);
  return (
    <span className="block min-w-0">
      <span className="block truncate text-sm">{weapon.name}</span>
      <span className="block truncate text-xs text-muted-foreground">
        {isItemCategory(weapon.category)
          ? t(CATEGORY_LABEL_KEYS[weapon.category])
          : weapon.category}
        {" · "}
        {rarity ? t(`rarity_${rarity.replaceAll(" ", "")}`) : weapon.rarity}
        {weapon.attunement ? ` · ${t("attunementYes")}` : ""}
      </span>
    </span>
  );
}

function WeaponAppearanceFields({
  appearance,
  onChange,
}: {
  appearance: WeaponAppearance;
  onChange: (appearance: WeaponAppearance) => void;
}) {
  const { t } = useTranslation("weapons");
  const { t: tCards } = useTranslation("cards");
  const layout = appearance.layout;
  return (
    <SharedAppearanceFields
      appearance={appearance}
      onChange={onChange}
      colorModes={WEAPON_COLOR_MODES}
      colorModeLabel={(mode) => t(`color_${mode}`)}
      overflowLabel={tCards("longCards")}
      backInfoLabel={t("backType")}
      backDetailLabel={t("backRarity")}
      extra={
        <>
          {appearance.colorMode === "rarity" ? (
            <ColorSetChoice
              value={appearance.rarityPalette}
              options={paletteChoices(RARITY_PRESET_IDS)}
              optionLabel={(id) => (id === "custom" ? tCards("palette_custom") : t(`preset_${id}`))}
              onChange={(id) => {
                const next = applyMapChoice(
                  {
                    palette: appearance.rarityPalette,
                    colors: appearance.rarityColors,
                    customColors: appearance.customRarityColors,
                  },
                  id,
                  RARITY_PRESETS.map((item) => ({ id: item.id, colors: item.light })),
                );
                onChange({
                  ...appearance,
                  rarityPalette: next.palette,
                  rarityColors: next.colors,
                  customRarityColors: next.customColors,
                });
              }}
            />
          ) : null}
          {appearance.colorMode === "rarity"
            ? WEAPON_RARITIES.map((rarity) => (
                <Field key={rarity}>
                  <FieldLabel>{t(`rarity_${rarity.replaceAll(" ", "")}`)}</FieldLabel>
                  <Input
                    type="color"
                    value={appearance.rarityColors[rarity]}
                    onChange={(event) => {
                      const next = editMapColor(
                        {
                          palette: appearance.rarityPalette,
                          colors: appearance.rarityColors,
                          customColors: appearance.customRarityColors,
                        },
                        rarity,
                        event.target.value,
                      );
                      onChange({
                        ...appearance,
                        rarityPalette: next.palette,
                        rarityColors: next.colors,
                        customRarityColors: next.customColors,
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
            label={t("showRarity")}
            checked={layout.showRarity}
            onCheckedChange={(showRarity) =>
              onChange({ ...appearance, layout: { ...layout, showRarity } })
            }
          />
          <ChoiceField
            label={t("rarityMark")}
            value={appearance.rarityMark}
            options={RARITY_MARK_MODES}
            optionLabel={(option) => t(`rarityMark_${option}`)}
            disabled={!layout.showRarity}
            onChange={(rarityMark) => onChange({ ...appearance, rarityMark })}
          />
          <SwitchRow
            label={t("showType")}
            checked={layout.showType}
            onCheckedChange={(showType) =>
              onChange({ ...appearance, layout: { ...layout, showType } })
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
