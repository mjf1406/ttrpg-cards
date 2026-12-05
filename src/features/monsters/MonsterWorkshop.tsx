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
import { useSrdMonsters } from "@/hooks/srd/useSrdCatalog";
import { MonsterCard } from "@/features/monsters/MonsterCard";
import { compareText, sortKnownKeys } from "@/lib/cards/sort";
import {
  MONSTER_COLOR_MODES,
  MONSTER_PALETTE_IDS,
  MONSTER_PALETTES,
  type MonsterAppearance,
} from "@/lib/monsters/appearance";
import { readMonsters } from "@/lib/monsters/catalog";
import {
  defaultMonsterFilters,
  filterMonsters,
  normalizeMonsterFilters,
} from "@/lib/monsters/filter";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import { monsterBodyHtml } from "@/lib/monsters/html";
import { readMonsterWorkshop, writeMonsterWorkshop } from "@/lib/monsters/localStore";
import {
  CREATURE_TYPES,
  CREATURE_TYPE_LABEL_KEYS,
  MONSTER_GROUPS,
  challengeValue,
  isCreatureType,
  monsterKey,
  monsterSubtitle,
  type Monster,
} from "@/lib/monsters/types";

const monsterStore = {
  read: readMonsterWorkshop,
  write: writeMonsterWorkshop,
};

function typeText(type: string, translate: (key: string) => string): string {
  if (isCreatureType(type)) return translate(CREATURE_TYPE_LABEL_KEYS[type]);
  return type;
}

export function MonsterWorkshop() {
  const monstersQuery = useSrdMonsters();
  const bundled = useCallback(() => monstersQuery.data ?? [], [monstersQuery.data]);
  const { t } = useTranslation("monsters");
  const { t: tCards } = useTranslation("cards");
  const groups = [
    [
      { id: "cr-asc", label: t("sortCrAsc") },
      { id: "cr-desc", label: t("sortCrDesc") },
    ],
    [
      { id: "name-asc", label: t("sortNameAsc") },
      { id: "name-desc", label: t("sortNameDesc") },
    ],
  ];

  if (monstersQuery.isPending) return <PendingComponent inset />;
  if (monstersQuery.isError) {
    return (
      <SrdLoadError error={monstersQuery.error} onRetry={() => void monstersQuery.refetch()} />
    );
  }

  return (
    <DeckWorkshop
      kind="monster"
      store={monsterStore}
      bundled={bundled}
      keyOf={monsterKey}
      nameOf={(monster) => monster.name}
      htmlFor={(monster) => ({
        bodyHtml: monsterBodyHtml(monster, {
          skills: t("skills"),
          resistances: t("resistances"),
          vulnerabilities: t("vulnerabilities"),
          immunities: t("immunities"),
          gear: t("gear"),
          senses: t("senses"),
          languages: t("languages"),
          traits: t("traits"),
          actions: t("actions"),
          bonusActions: t("bonusActions"),
          reactions: t("reactions"),
          legendaryActions: t("legendaryActions"),
          abilities: [
            t("abilityStr"),
            t("abilityDex"),
            t("abilityCon"),
            t("abilityInt"),
            t("abilityWis"),
            t("abilityCha"),
          ],
        }),
        extraHtml: "",
      })}
      sortGroups={groups}
      sortKeys={(keys, byKey, mode, locale) =>
        sortKnownKeys(keys, byKey, (left, right) => {
          const descending = mode.endsWith("-desc");
          const primary = mode.startsWith("cr")
            ? challengeValue(left.cr) - challengeValue(right.cr)
            : compareText(left.name, right.name, locale);
          if (primary !== 0) return descending ? -primary : primary;
          return compareText(left.name, right.name, locale);
        })
      }
      colorModes={MONSTER_COLOR_MODES}
      colorModeLabel={(mode) => t(`color_${mode}`)}
      overflowLabel={tCards("longCards")}
      emptyTitle={t("deckEmptyTitle")}
      emptyDescription={t("deckEmptyBody")}
      removeLabel={t("removeCard")}
      pasteActionLabel={t("addShown")}
      importItems={readMonsters}
      exportDocument={(items) => JSON.stringify(items, null, 2)}
      downloadName="monsters.json"
      findPastedKey={(catalog, line) => {
        const match = catalog.find((monster) => monster.name.toLowerCase() === line);
        return match ? monsterKey(match) : null;
      }}
      renderBrowser={(api) => (
        <MonsterBrowser
          catalog={api.catalog}
          addKeys={api.addKeys}
          removeKey={api.removeKey}
          deckKeys={api.keys}
          groups={groups}
        />
      )}
      renderLine={(monster) => <MonsterLine monster={monster} />}
      renderCard={(props) => (
        <MonsterCard
          monster={props.item}
          appearance={props.appearance}
          bodyHtml={props.bodyHtml}
          extraHtml={props.extraHtml}
          part={props.part}
          parts={props.parts}
          face={props.face}
        />
      )}
      renderAppearance={(appearance, onChange) => (
        <MonsterAppearanceFields appearance={appearance} onChange={onChange} />
      )}
    />
  );
}

function MonsterBrowser({
  catalog,
  addKeys,
  removeKey,
  deckKeys,
  groups,
}: {
  catalog: Monster[];
  addKeys: (keys: string[]) => void;
  removeKey: (key: string) => void;
  deckKeys: readonly string[];
  groups: Array<Array<{ id: string; label: string }>>;
}) {
  const { t } = useTranslation("monsters");
  const [filters, setFilters] = useStoredFilters(
    STORAGE_KEYS.monsterBrowse,
    defaultMonsterFilters,
    normalizeMonsterFilters,
  );
  const selectedKeys = useMemo(() => new Set(deckKeys), [deckKeys]);
  const [browseSort, setBrowseSort] = useState<string | null>(null);
  const shown = useMemo(() => filterMonsters(catalog, filters), [catalog, filters]);
  const sorted = useMemo(() => {
    if (!browseSort) return shown;
    const byKey = new Map(shown.map((monster) => [monsterKey(monster), monster]));
    return sortKnownKeys(shown.map(monsterKey), byKey, (left, right) => {
      const descending = browseSort.endsWith("-desc");
      const primary = browseSort.startsWith("cr")
        ? challengeValue(left.cr) - challengeValue(right.cr)
        : compareText(left.name, right.name, "en");
      if (primary !== 0) return descending ? -primary : primary;
      return compareText(left.name, right.name, "en");
    }).flatMap((key) => {
      const monster = byKey.get(key);
      return monster ? [monster] : [];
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
      onAddShown={() => addKeys(sorted.map(monsterKey))}
      filters={
        <div className="flex flex-wrap items-end gap-2">
          <FilterSelect
            showLabel
            label={t("filterType")}
            value={filters.type || "all"}
            onChange={(type) => setFilters({ ...filters, type: type === "all" ? "" : type })}
            options={[
              { value: "all", label: t("allTypes") },
              ...CREATURE_TYPES.map((type) => ({
                value: type,
                label: t(CREATURE_TYPE_LABEL_KEYS[type]),
              })),
            ]}
          />
          <FilterSelect
            showLabel
            label={t("filterGroup")}
            value={filters.group || "all"}
            onChange={(group) => setFilters({ ...filters, group: group === "all" ? "" : group })}
            options={[
              { value: "all", label: t("allGroups") },
              ...MONSTER_GROUPS.map((group) => ({
                value: group,
                label: t(`group_${group}`),
              })),
            ]}
          />
        </div>
      }
      list={
        <CatalogList
          items={sorted}
          keyOf={monsterKey}
          onPick={(key) => addKeys([key])}
          emptyLabel={t("noResults")}
          selectedKeys={selectedKeys}
          onRemove={removeKey}
          removeLabel={t("removeCard")}
          renderLine={(monster) => <MonsterLine monster={monster} />}
        />
      }
    />
  );
}

function MonsterLine({ monster }: { monster: Monster }) {
  const { t } = useTranslation("monsters");
  const subtitle = monsterSubtitle(monster, typeText(monster.type, t));
  return (
    <span className="block min-w-0">
      <span className="block truncate text-sm">{monster.name}</span>
      <span className="block truncate text-xs text-muted-foreground">
        {subtitle}
        {monster.cr ? ` · ${t("crValue", { cr: monster.cr })}` : ""}
      </span>
    </span>
  );
}

function MonsterAppearanceFields({
  appearance,
  onChange,
}: {
  appearance: MonsterAppearance;
  onChange: (appearance: MonsterAppearance) => void;
}) {
  const { t } = useTranslation("monsters");
  const { t: tCards } = useTranslation("cards");
  const layout = appearance.layout;
  return (
    <SharedAppearanceFields
      appearance={appearance}
      onChange={onChange}
      colorModes={MONSTER_COLOR_MODES}
      colorModeLabel={(mode) => t(`color_${mode}`)}
      overflowLabel={tCards("longCards")}
      backInfoLabel={t("backCr")}
      backDetailLabel={t("backType")}
      extra={
        <>
          {appearance.colorMode === "type" ? (
            <ColorSetChoice
              value={appearance.typePalette}
              options={paletteChoices(MONSTER_PALETTE_IDS)}
              optionLabel={(id) => tCards(id === "custom" ? "palette_custom" : `palette_${id}`)}
              onChange={(id) => {
                const next = applyMapChoice(
                  {
                    palette: appearance.typePalette,
                    colors: appearance.typeColors,
                    customColors: appearance.customTypeColors,
                  },
                  id,
                  MONSTER_PALETTES,
                );
                onChange({
                  ...appearance,
                  typePalette: next.palette,
                  typeColors: next.colors,
                  customTypeColors: next.customColors,
                });
              }}
            />
          ) : null}
          {appearance.colorMode === "type"
            ? CREATURE_TYPES.map((creatureType) => (
                <Field key={creatureType}>
                  <FieldLabel>{t(CREATURE_TYPE_LABEL_KEYS[creatureType])}</FieldLabel>
                  <Input
                    type="color"
                    value={appearance.typeColors[creatureType]}
                    onChange={(event) => {
                      const next = editMapColor(
                        {
                          palette: appearance.typePalette,
                          colors: appearance.typeColors,
                          customColors: appearance.customTypeColors,
                        },
                        creatureType,
                        event.target.value,
                      );
                      onChange({
                        ...appearance,
                        typePalette: next.palette,
                        typeColors: next.colors,
                        customTypeColors: next.customColors,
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
            label={t("showCr")}
            checked={layout.showCr}
            onCheckedChange={(showCr) => onChange({ ...appearance, layout: { ...layout, showCr } })}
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
