import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";

import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Button } from "@/components/ui/button";
import { DeckWorkshop, type WorkshopApi } from "@/features/cards/DeckWorkshop";
import { BrowserChrome, CatalogList, FilterSelect } from "@/features/cards/workshopParts";
import { CustomSpellCredenza } from "@/features/spells/CustomSpellCredenza";
import { AppearanceFields } from "@/features/spells/AppearanceSheet";
import { SpellCard } from "@/features/spells/SpellCard";
import { levelLabel, schoolLabel } from "@/features/spells/spellLabels";
import { useSpellFilter } from "@/hooks/spells/useSpellFilter";
import { LANGUAGE_OPTIONS } from "@/lib/languages";
import { COLOR_MODES, type CardAppearance } from "@/lib/spells/appearance";
import { CARD_FACES, isCardFace, isScrollPrice, SCROLL_PRICES } from "@/lib/spells/scrollPrice";
import { bundledSpells } from "@/lib/spells/catalog";
import {
  ALL_SPELL_LEVELS,
  defaultFilters,
  nextLevelFilter,
  sourceOptions,
  subclassOptions,
  type SpellFilters,
} from "@/lib/spells/filter";
import { importSpellDocument } from "@/lib/spells/importSpells";
import { readWorkshop, writeWorkshop } from "@/lib/spells/localStore";
import {
  applyAppearanceParams,
  decodeShareNames,
  encodeShareNames,
  sharePath,
  spellsToExport,
} from "@/lib/spells/share";
import { DECK_SORTS, sortDeckKeys, type DeckSort } from "@/lib/spells/sortDeck";
import { SPELL_CLASSES, SPELL_SCHOOLS, spellKey, type Spell } from "@/lib/spells/types";
import type { WorkshopSearch } from "@/lib/spells/workshopSearch";

const spellStore = {
  read: readWorkshop,
  write: writeWorkshop,
};

function isDeckSort(value: string): value is DeckSort {
  return (DECK_SORTS as readonly string[]).includes(value);
}

function spellSortGroups(t: (key: string) => string) {
  return [
    [
      { id: "level-asc", label: t("sortLevelAsc") },
      { id: "level-desc", label: t("sortLevelDesc") },
    ],
    [
      { id: "name-asc", label: t("sortNameAsc") },
      { id: "name-desc", label: t("sortNameDesc") },
    ],
    [
      { id: "school-asc", label: t("sortSchoolAsc") },
      { id: "school-desc", label: t("sortSchoolDesc") },
    ],
  ];
}

export function SpellWorkshop({ search }: { search: WorkshopSearch }) {
  const { t, i18n } = useTranslation("spells");
  const [customOpen, setCustomOpen] = useState(false);
  const sortLocale =
    LANGUAGE_OPTIONS.find((option) => option.value === i18n.language)?.htmlLang ?? i18n.language;
  const groups = spellSortGroups(t);
  const share = useMemo(() => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(search)) {
      if (value) params.set(key, value);
    }
    return {
      encoded: search.s,
      params,
      decodeKeys: decodeShareNames,
      encodeKeys: encodeShareNames,
      applyAppearance: applyAppearanceParams,
      path: sharePath,
    };
  }, [search]);

  return (
    <DeckWorkshop
      kind="spell"
      store={spellStore}
      bundled={bundledSpells}
      keyOf={spellKey}
      nameOf={(spell) => spell.name}
      htmlFor={(spell) => ({ bodyHtml: spell.description, extraHtml: spell.atHigherLevels })}
      sortGroups={groups}
      sortKeys={(keys, byKey, mode, locale) =>
        isDeckSort(mode)
          ? sortDeckKeys(keys, byKey, mode, (school) => schoolLabel(school, t), locale)
          : [...keys]
      }
      colorModes={COLOR_MODES}
      colorModeLabel={(mode) => t(`color_${mode}`)}
      overflowLabel={t("longSpells")}
      renderToolbar={(appearance, onChange) => (
        <>
          <div className="flex flex-col justify-end gap-1">
            <span className="text-xs leading-none text-muted-foreground">{t("cardFace")}</span>
            <ToggleGroup
              variant="outline"
              size="sm"
              spacing={0}
              aria-label={t("cardFace")}
              value={[appearance.cardFace]}
              onValueChange={(next) => {
                const picked = next[next.length - 1];
                if (!isCardFace(picked)) return;
                onChange({ ...appearance, cardFace: picked });
              }}
            >
              {CARD_FACES.map((mode) => (
                <ToggleGroupItem key={mode} value={mode}>
                  {t(`face_${mode}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <div className="flex flex-col justify-end gap-1">
            <span className="text-xs leading-none text-muted-foreground">{t("scrollPrice")}</span>
            <ToggleGroup
              variant="outline"
              size="sm"
              spacing={0}
              aria-label={t("scrollPrice")}
              value={[appearance.scrollPrice]}
              onValueChange={(next) => {
                const picked = next[next.length - 1];
                if (!isScrollPrice(picked)) return;
                onChange({ ...appearance, scrollPrice: picked });
              }}
            >
              {SCROLL_PRICES.map((mode) => (
                <ToggleGroupItem key={mode} value={mode}>
                  {t(`price_${mode}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </>
      )}
      emptyTitle={t("deckEmptyTitle")}
      emptyDescription={t("deckEmptyBody")}
      removeLabel={t("removeSpell")}
      pasteActionLabel={t("addSpell")}
      share={share}
      importItems={importSpellDocument}
      importCatalog={importSpellDocument}
      loadCatalogLabel={t("loadSpellFile")}
      revertCatalogLabel={t("revertSrd")}
      exportDocument={spellsToExport}
      downloadName="spells.json"
      findPastedKey={(catalog, line) => {
        const match = catalog.find((spell) => spell.name.toLowerCase() === line);
        return match ? spellKey(match) : null;
      }}
      accountCustoms={(spells) =>
        spells.filter((spell) => spell.source === "Custom" || spell.edition === "unknown")
      }
      renderBrowser={(api) => <SpellBrowser api={api} sortLocale={sortLocale} />}
      renderLine={(spell) => <SpellLine spell={spell} />}
      renderCard={({ item, appearance, bodyHtml, extraHtml, part, parts, face }) => (
        <SpellCard
          spell={item}
          appearance={appearance}
          bodyHtml={bodyHtml}
          higherHtml={extraHtml}
          part={part}
          parts={parts}
          face={face}
        />
      )}
      renderAppearance={(appearance, onChange) => (
        <AppearanceFields appearance={appearance} onChange={onChange} />
      )}
      renderMenuExtras={() => (
        <DropdownMenuItem onClick={() => setCustomOpen(true)}>{t("customSpells")}</DropdownMenuItem>
      )}
      renderDialogs={(api) => (
        <CustomSpellCredenza
          open={customOpen}
          onOpenChange={setCustomOpen}
          saved={api.customs}
          deckKeys={api.keys}
          onCreate={(spell) => {
            const key = spellKey(spell);
            api.setSnapshot((current) => ({
              ...current,
              customs: [...current.customs.filter((item) => spellKey(item) !== key), spell],
              keys: current.keys.includes(key) ? current.keys : [...current.keys, key],
            }));
            api.setFocusKey(key);
          }}
          onAdd={(spell) => api.addKeys([spellKey(spell)])}
          onRemove={(spell) => {
            const key = spellKey(spell);
            api.setSnapshot((current) => ({
              ...current,
              customs: current.customs.filter((item) => spellKey(item) !== key),
              keys: current.keys.filter((item) => item !== key),
            }));
            if (api.focusKey === key) api.setFocusKey(null);
          }}
        />
      )}
    />
  );
}

function SpellBrowser({
  api,
  sortLocale,
}: {
  api: WorkshopApi<Spell, CardAppearance>;
  sortLocale: string;
}) {
  const { t } = useTranslation("spells");
  const [filters, setFilters] = useState<SpellFilters>(() => defaultFilters());
  const [browseSort, setBrowseSort] = useState<string | null>(null);
  const selectedKeys = useMemo(() => new Set(api.keys), [api.keys]);
  const shown = useSpellFilter(api.catalog, filters);
  const subclasses = subclassOptions(api.catalog, filters.className);
  const sources = sourceOptions(api.catalog, filters.edition);
  const allLevelsOn = ALL_SPELL_LEVELS.every((level) => filters.levels.includes(level));
  const sortedShown = useMemo(() => {
    if (!browseSort || !isDeckSort(browseSort)) return shown;
    const spellsByKey = new Map(shown.map((spell) => [spellKey(spell), spell]));
    return sortDeckKeys(
      shown.map((spell) => spellKey(spell)),
      spellsByKey,
      browseSort,
      (school) => schoolLabel(school, t),
      sortLocale,
    ).flatMap((key) => {
      const spell = spellsByKey.get(key);
      return spell ? [spell] : [];
    });
  }, [browseSort, shown, sortLocale, t]);

  return (
    <BrowserChrome
      query={filters.query}
      onQuery={(query) => setFilters({ ...filters, query })}
      placeholder={t("searchPlaceholder")}
      countLabel={t("resultsCount", { count: sortedShown.length })}
      sortGroups={spellSortGroups(t)}
      sortValue={browseSort}
      onSort={setBrowseSort}
      onAddShown={() => api.addKeys(sortedShown.map((spell) => spellKey(spell)))}
      filters={
        <>
          <div className="flex flex-wrap items-end gap-2">
            <FilterSelect
              showLabel
              label={t("filterClass")}
              value={filters.className || "all"}
              onChange={(className) =>
                setFilters({
                  ...filters,
                  className: className === "all" ? "" : className,
                  subclass: "",
                })
              }
              options={[
                { value: "all", label: t("allClasses") },
                ...SPELL_CLASSES.map((name) => ({ value: name, label: t(`class_${name}`) })),
              ]}
            />
            <FilterSelect
              showLabel
              disabled={!filters.className}
              label={t("subclass")}
              value={filters.className ? filters.subclass || "all" : "all"}
              onChange={(subclass) =>
                setFilters({ ...filters, subclass: subclass === "all" ? "" : subclass })
              }
              options={[
                { value: "all", label: t("allSubclasses") },
                ...subclasses.map((name) => ({
                  value: name,
                  label: name.replace(/^[^:]+:\s*/, ""),
                })),
              ]}
            />
            <FilterSelect
              showLabel
              label={t("filterSchool")}
              value={filters.school || "all"}
              onChange={(school) =>
                setFilters({ ...filters, school: school === "all" ? "" : school })
              }
              options={[
                { value: "all", label: t("allSchools") },
                ...SPELL_SCHOOLS.map((name) => ({ value: name, label: t(`school_${name}`) })),
              ]}
            />
            <FilterSelect
              showLabel
              label={t("edition")}
              value={filters.edition || "all"}
              onChange={(edition) =>
                setFilters({
                  ...filters,
                  edition: edition === "2014" || edition === "2024" ? edition : "",
                  source: "",
                })
              }
              options={[
                { value: "all", label: t("editionAll") },
                { value: "2014", label: t("edition2014") },
                { value: "2024", label: t("edition2024") },
              ]}
            />
            <FilterSelect
              showLabel
              label={t("source")}
              value={filters.source || "all"}
              onChange={(source) =>
                setFilters({ ...filters, source: source === "all" ? "" : source })
              }
              options={[
                { value: "all", label: t("allSources") },
                ...sources.map((name) => ({ value: name, label: name })),
              ]}
            />
          </div>
          <div className="flex flex-wrap items-start gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={allLevelsOn}
              className="aria-pressed:bg-primary aria-pressed:text-primary-foreground dark:aria-pressed:bg-primary"
              onClick={() => setFilters({ ...filters, levels: [...ALL_SPELL_LEVELS] })}
            >
              {t("allLevels")}
            </Button>
            <ToggleGroup
              multiple
              variant="outline"
              size="sm"
              spacing={1}
              className="min-w-0 flex-1 flex-wrap"
              value={filters.levels.map(String)}
              onValueChange={(value) => {
                const proposed = value
                  .map(Number)
                  .filter((level) => Number.isInteger(level) && level >= 0 && level <= 9);
                setFilters({ ...filters, levels: nextLevelFilter(filters.levels, proposed) });
              }}
            >
              {Array.from({ length: 10 }, (_, level) => (
                <ToggleGroupItem
                  key={level}
                  value={String(level)}
                  className="aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                >
                  {level === 0 ? t("cantrip") : String(level)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </>
      }
      list={
        <CatalogList
          items={sortedShown}
          keyOf={spellKey}
          onPick={(key) => api.addKeys([key])}
          emptyLabel={t("noResults")}
          selectedKeys={selectedKeys}
          onRemove={api.removeKey}
          removeLabel={t("removeSpell")}
          renderLine={(spell) => <SpellLine spell={spell} />}
        />
      }
    />
  );
}

function SpellLine({ spell }: { spell: Spell }) {
  const { t } = useTranslation("spells");
  const edition = spell.edition === "unknown" ? spell.source : spell.edition;
  return (
    <span className="block min-w-0">
      <span className="block truncate text-sm">{spell.name}</span>
      <span className="block truncate text-xs text-muted-foreground">
        {levelLabel(spell.level, t)} · {schoolLabel(spell.school, t)} · {edition}
      </span>
    </span>
  );
}
