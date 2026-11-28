import { useVirtualizer } from "@tanstack/react-virtual";
import { useNavigate } from "@tanstack/react-router";
import { useConvexAuth } from "@convex-dev/auth/react";
import { PrinterIcon, SaveIcon, SearchIcon, Trash2Icon, XIcon } from "lucide-react";
import {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { AppFooter } from "@/components/navigation/AppFooter";
import { Button } from "@/components/ui/button";
import { AppearanceFields, CardSizeOption } from "@/features/spells/AppearanceSheet";
import { EdgeSheet } from "@/features/spells/EdgeSheet";
import { CustomSpellCredenza } from "@/features/spells/CustomSpellCredenza";
import { SpellAttribution } from "@/features/spells/SpellAttribution";
import { SpellCard } from "@/features/spells/SpellCard";
import { levelLabel, schoolLabel } from "@/features/spells/spellLabels";
import { SpellFaces } from "@/features/spells/SpellFaces";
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
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast-manager";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useEntitlement } from "@/hooks/billing/useEntitlement";
import { LANGUAGE_OPTIONS } from "@/lib/languages";
import { useSaveDeck } from "@/hooks/spells/useDecks";
import { useSpellFilter } from "@/hooks/spells/useSpellFilter";
import { bundledSpells, spellMap } from "@/lib/spells/catalog";
import {
  CARD_FONTS,
  CARD_FONT_STACK,
  CARD_SIZE_IDS,
  CARD_SIZES,
  COLOR_MODES,
  FONT_SIZE_IDS,
  OVERFLOW_MODES,
  resetLayoutSizes,
  type CardAppearance,
} from "@/lib/spells/appearance";
import {
  ALL_SPELL_LEVELS,
  defaultFilters,
  nextLevelFilter,
  sourceOptions,
  subclassOptions,
  type SpellFilters,
} from "@/lib/spells/filter";
import { importSpellDocument } from "@/lib/spells/importSpells";
import {
  readWorkshop,
  writeWorkshop,
  type StoredList,
  type StoredPreset,
  type WorkshopSnapshot,
} from "@/lib/spells/localStore";
import {
  fillPage,
  fitGrid,
  mirrorPage,
  paginate,
  paperBox,
  isPaperId,
  readPrintPaper,
  writePrintPaper,
  PAPER_IDS,
  type PaperId,
} from "@/lib/spells/pages";
import type { SpellSlice } from "@/lib/spells/sliceSpell";
import {
  applyAppearanceParams,
  decodeShareNames,
  encodeShareNames,
  sharePath,
  spellsToExport,
} from "@/lib/spells/share";
import { DECK_SORTS, sortDeckKeys, type DeckSort } from "@/lib/spells/sortDeck";
import { SPELL_CLASSES, SPELL_SCHOOLS, spellKey, type Spell } from "@/lib/spells/types";
import { isAccountSignInEnabled } from "@/lib/auth/accountSignIn";
import { isSelfHosted } from "@/lib/selfHosted";

type ShareSearch = {
  s?: string;
  size?: string;
  font?: string;
  color?: string;
  long?: string;
  backs?: string;
};

type SpellWorkshopProps = {
  search: ShareSearch;
};

function upsertSpell(spells: Spell[], spell: Spell): Spell[] {
  const key = spellKey(spell);
  const without = spells.filter((item) => spellKey(item) !== key);
  return [...without, spell];
}

export function SpellWorkshop({ search }: SpellWorkshopProps) {
  const { t, i18n } = useTranslation("spells");
  const navigate = useNavigate();
  const { isAuthenticated } = useConvexAuth();
  const { entitlement } = useEntitlement();
  const saveDeck = useSaveDeck();
  const canSaveAccount = isSelfHosted() || entitlement?.status === "active";
  const showSaveAccount = isAccountSignInEnabled() || isAuthenticated;

  const [snapshot, setSnapshot] = useState<WorkshopSnapshot>(() => readWorkshop());
  const [filters, setFilters] = useState<SpellFilters>(() => defaultFilters());
  const [deckSort, setDeckSort] = useState<DeckSort | null>(null);
  const [browseSort, setBrowseSort] = useState<DeckSort | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [previewFace, setPreviewFace] = useState<"front" | "back">("front");
  const [printPaper, setPrintPaper] = useState(readPrintPaper);
  const [presetOpen, setPresetOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [presetInvalid, setPresetInvalid] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [loadOpen, setLoadOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [browserSheet, setBrowserSheet] = useState(false);
  const [deckSheet, setDeckSheet] = useState(false);
  const [listName, setListName] = useState("");
  const [pasteText, setPasteText] = useState("");
  const [nameInvalid, setNameInvalid] = useState(false);
  const shareApplied = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    writeWorkshop(snapshot);
  }, [snapshot]);

  useEffect(() => {
    writePrintPaper(printPaper);
  }, [printPaper]);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 64rem)");
    const onChange = () => {
      if (media.matches) setDeckSheet(false);
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const font = snapshot.appearance.back.font;
    if (font === "serif") return;
    const id = `spell-font-${font.replaceAll(" ", "-")}`;
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}&display=swap`;
    document.head.appendChild(link);
  }, [snapshot.appearance.back.font]);

  const catalog = useMemo(() => {
    const base = snapshot.catalog ?? bundledSpells();
    const map = spellMap(base);
    for (const spell of snapshot.customs) map.set(spellKey(spell), spell);
    return [...map.values()];
  }, [snapshot.catalog, snapshot.customs]);

  const byKey = useMemo(() => spellMap(catalog), [catalog]);

  useEffect(() => {
    if (shareApplied.current || !search.s) return;
    shareApplied.current = true;
    void decodeShareNames(search.s)
      .then((keys) => {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries(search)) {
          if (value) params.set(key, value);
        }
        setSnapshot((current) => ({
          ...current,
          keys,
          appearance: applyAppearanceParams(current.appearance, params),
        }));
        setFocusKey(keys[0] ?? null);
      })
      .catch(() => {
        toast.add({ title: t("shareFailed"), type: "error" });
      });
  }, [search, t]);

  const shown = useSpellFilter(catalog, filters);
  const sortLocale =
    LANGUAGE_OPTIONS.find((option) => option.value === i18n.language)?.htmlLang ?? i18n.language;
  const sortedShown = useMemo(() => {
    if (!browseSort) return shown;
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
  const subclasses = useMemo(
    () => subclassOptions(catalog, filters.className),
    [catalog, filters.className],
  );
  const sources = useMemo(
    () => sourceOptions(catalog, filters.edition),
    [catalog, filters.edition],
  );
  const allLevelsOn = ALL_SPELL_LEVELS.every((level) => filters.levels.includes(level));

  const deckSpells = snapshot.keys
    .map((key) => byKey.get(key))
    .filter((spell): spell is Spell => spell !== undefined);

  useEffect(() => {
    if (!focusKey) return;
    const index = snapshot.keys.indexOf(focusKey);
    if (index < 0) return;
    document.getElementById(`deck-card-${index}`)?.scrollIntoView({ block: "nearest" });
  }, [focusKey, snapshot.keys]);

  const update = (patch: Partial<WorkshopSnapshot>) => {
    setSnapshot((current) => ({ ...current, ...patch }));
  };

  const setAppearance = (appearance: CardAppearance) => {
    const backsChanged = appearance.back.enabled !== snapshot.appearance.back.enabled;
    update({ appearance });
    if (backsChanged) setPreviewFace(appearance.back.enabled ? "back" : "front");
  };

  const printBacks = snapshot.appearance.back.enabled;
  const printGrid = fitGrid(
    CARD_SIZES[snapshot.appearance.size],
    paperBox(printPaper.paperId, printPaper.orientation),
  );
  const paperOptions = PAPER_IDS.map((id) => ({ value: id, label: t(`paper_${id}`) }));

  const addKeys = (keys: string[]) => {
    setSnapshot((current) => {
      const next = [...current.keys];
      for (const key of keys) {
        if (!next.includes(key)) next.push(key);
      }
      return { ...current, keys: next };
    });
    setFocusKey(keys[0] ?? null);
  };

  const showSpell = (key: string) => {
    setFocusKey(key);
    setDeckSheet(false);
    const index = snapshot.keys.indexOf(key);
    if (index < 0) return;
    document.getElementById(`deck-card-${index}`)?.scrollIntoView({ block: "nearest" });
  };

  useEffect(() => {
    if (!deckSort) return;
    setSnapshot((current) => {
      const next = sortDeckKeys(
        current.keys,
        byKey,
        deckSort,
        (school) => schoolLabel(school, t),
        sortLocale,
      );
      if (
        next.length === current.keys.length &&
        next.every((key, index) => key === current.keys[index])
      ) {
        return current;
      }
      return { ...current, keys: next };
    });
  }, [byKey, deckSort, snapshot.keys, sortLocale, t]);

  const reorderDeck = (from: number, to: number) => {
    if (!Number.isInteger(from) || from === to) return;
    setDeckSort(null);
    setSnapshot((current) => {
      const keys = [...current.keys];
      const [moved] = keys.splice(from, 1);
      if (!moved) return current;
      keys.splice(to, 0, moved);
      return { ...current, keys };
    });
  };

  const removeSpell = (key: string) => {
    setSnapshot((current) => ({
      ...current,
      keys: current.keys.filter((item) => item !== key),
    }));
  };

  const saveLocalList = () => {
    const name = listName.trim();
    if (!name) {
      setNameInvalid(true);
      return;
    }
    const entry: StoredList = {
      name,
      keys: snapshot.keys,
      customs: snapshot.customs,
      appearance: snapshot.appearance,
    };
    update({
      lists: [...snapshot.lists.filter((list) => list.name !== name), entry],
    });
    setListName("");
    setNameInvalid(false);
    setSaveOpen(false);
  };

  const savePreset = () => {
    const name = presetName.trim();
    if (!name) {
      setPresetInvalid(true);
      return;
    }
    const entry: StoredPreset = {
      name,
      appearance: structuredClone(snapshot.appearance),
      print: { ...printPaper },
    };
    const existing = snapshot.presets.findIndex((item) => item.name === name);
    const presets =
      existing >= 0
        ? snapshot.presets.map((item, index) => (index === existing ? entry : item))
        : [...snapshot.presets, entry];
    update({ presets });
    setPresetName("");
    setPresetInvalid(false);
  };

  const applyPreset = (preset: StoredPreset) => {
    setAppearance(structuredClone(preset.appearance));
    setPrintPaper({ ...preset.print });
    setPresetOpen(false);
  };

  const loadLocalList = (list: StoredList) => {
    setSnapshot((current) => ({
      ...current,
      keys: list.keys,
      customs: [
        ...current.customs,
        ...list.customs.filter(
          (spell) => !current.customs.some((item) => spellKey(item) === spellKey(spell)),
        ),
      ],
      appearance: list.appearance,
    }));
    setFocusKey(list.keys[0] ?? null);
    setLoadOpen(false);
  };

  const saveToAccount = async () => {
    if (!isAuthenticated) {
      if (!isAccountSignInEnabled()) {
        return;
      }
      void navigate({ to: "/login", search: { redirect: "/" } });
      return;
    }
    if (!canSaveAccount) {
      void navigate({ to: "/billing" });
      return;
    }
    const name = listName.trim();
    if (!name) {
      setNameInvalid(true);
      return;
    }
    const customs = deckSpells.filter(
      (spell) => spell.source === "Custom" || spell.edition === "unknown",
    );
    setAccountOpen(false);
    setListName("");
    setNameInvalid(false);
    try {
      await saveDeck.mutateAsync({
        name,
        spellKeys: snapshot.keys,
        customs,
        appearanceJson: JSON.stringify(snapshot.appearance),
      });
    } catch {
      setAccountOpen(true);
      setListName(name);
    }
  };

  const onShare = async () => {
    try {
      const encoded = await encodeShareNames(snapshot.keys);
      const path = sharePath(encoded, snapshot.appearance);
      const url = new URL(path, window.location.origin).toString();
      await navigator.clipboard.writeText(url);
      toast.add({ title: t("shareCopied"), type: "info" });
    } catch {
      toast.add({ title: t("shareFailed"), type: "error" });
    }
  };

  const onCopyText = async () => {
    const text = deckSpells.map((spell) => spell.name).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.add({ title: t("copiedList"), type: "info" });
    } catch {
      toast.add({ title: t("shareFailed"), type: "error" });
    }
  };

  const applyPasted = () => {
    const wanted = pasteText
      .split(/\r?\n/)
      .map((line) => line.trim().toLowerCase())
      .filter(Boolean);
    const keys: string[] = [];
    const missed: string[] = [];
    for (const name of wanted) {
      const match = catalog.find((spell) => spell.name.toLowerCase() === name);
      if (match) keys.push(spellKey(match));
      else missed.push(name);
    }
    addKeys(keys);
    if (missed.length > 0) {
      toast.add({ title: t("unmatchedNames", { count: missed.length }), type: "warning" });
    }
    setPasteText("");
    setPasteOpen(false);
  };

  const readJsonFile = async (file: File, mode: "catalog" | "deck") => {
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const spells = importSpellDocument(parsed);
      if (spells.length === 0) {
        toast.add({ title: t("importFailed"), type: "error" });
        return;
      }
      if (mode === "catalog") {
        update({ catalog: spells });
        return;
      }
      setSnapshot((current) => ({
        ...current,
        customs: spells.reduce(upsertSpell, current.customs),
        keys: [
          ...current.keys,
          ...spells.map((spell) => spellKey(spell)).filter((key) => !current.keys.includes(key)),
        ],
      }));
    } catch {
      toast.add({ title: t("importFailed"), type: "error" });
    }
  };

  const browser = () => (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-3">
      <InputGroup>
        <InputGroupAddon>
          <SearchIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput
          value={filters.query}
          placeholder={t("searchPlaceholder")}
          aria-label={t("searchPlaceholder")}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setFilters({ ...filters, query: event.target.value })}
        />
        {filters.query ? (
          <InputGroupAddon align="inline-end">
            <InputGroupButton
              size="icon-xs"
              aria-label={t("searchClear")}
              onClick={() => setFilters({ ...filters, query: "" })}
            >
              <XIcon />
            </InputGroupButton>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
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
            ...subclasses.map((name) => ({ value: name, label: name.replace(/^[^:]+:\s*/, "") })),
          ]}
        />
        <FilterSelect
          showLabel
          label={t("filterSchool")}
          value={filters.school || "all"}
          onChange={(school) => setFilters({ ...filters, school: school === "all" ? "" : school })}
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
          onChange={(source) => setFilters({ ...filters, source: source === "all" ? "" : source })}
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {t("resultsCount", { count: sortedShown.length })}
        </p>
        <div className="flex items-center gap-2">
          <SortDeckMenu value={browseSort} onSort={setBrowseSort} />
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => addKeys(sortedShown.map((spell) => spellKey(spell)))}
          >
            {t("addShown")}
          </Button>
        </div>
      </div>
      <SpellResultList
        spells={sortedShown}
        onPick={(key) => {
          addKeys([key]);
        }}
      />
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden print:h-auto print:overflow-visible">
      <div className="no-print flex flex-wrap items-stretch gap-2 border-b px-3 py-2">
        <div className="flex self-stretch">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={<Button type="button" variant="outline" className="h-auto self-stretch" />}
            >
              {t("libraryMenu")}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => setLoadOpen(true)}>
                  {t("loadBrowser")}
                </DropdownMenuItem>
                {showSaveAccount ? (
                  <DropdownMenuItem onClick={() => setAccountOpen(true)}>
                    {t("saveAccount")}
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem onClick={() => void navigate({ to: "/library" })}>
                  {t("openLibrary")}
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => void onShare()}>{t("shareLink")}</DropdownMenuItem>
                <DropdownMenuItem onClick={() => void onCopyText()}>
                  {t("copyText")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setPasteOpen(true)}>
                  {t("pasteList")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    const blob = new Blob([spellsToExport(deckSpells)], {
                      type: "application/json",
                    });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = "spells.json";
                    link.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  {t("exportJson")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => importRef.current?.click()}>
                  {t("importJson")}
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => fileRef.current?.click()}>
                  {t("loadSpellFile")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => update({ catalog: null })}>
                  {t("revertSrd")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setCustomOpen(true)}>
                  {t("customSpells")}
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <FilterSelect
          showLabel
          label={t("cardSize")}
          value={snapshot.appearance.size}
          contentClassName="w-max min-w-36"
          onChange={(next) => {
            if (!isListed(next, CARD_SIZE_IDS)) return;
            setAppearance({ ...snapshot.appearance, size: next });
          }}
          options={CARD_SIZE_IDS.map((id) => ({
            value: id,
            label: t(`size_${id}`),
            content: <CardSizeOption id={id} align="start" />,
          }))}
        />
        <FilterSelect
          showLabel
          label={t("cardFont")}
          value={snapshot.appearance.font}
          triggerStyle={{ fontFamily: CARD_FONT_STACK[snapshot.appearance.font] }}
          onChange={(next) => {
            if (!isListed(next, CARD_FONTS)) return;
            setAppearance({ ...snapshot.appearance, font: next });
          }}
          options={CARD_FONTS.map((id) => ({
            value: id,
            label: t(`font_${id}`),
            content: <span style={{ fontFamily: CARD_FONT_STACK[id] }}>{t(`font_${id}`)}</span>,
          }))}
        />
        <FilterSelect
          showLabel
          label={t("fontSize")}
          value={snapshot.appearance.fontSize}
          onChange={(next) => {
            if (!isListed(next, FONT_SIZE_IDS)) return;
            setAppearance(resetLayoutSizes({ ...snapshot.appearance, fontSize: next }));
          }}
          options={FONT_SIZE_IDS.map((id) => ({ value: id, label: t(`font_${id}`) }))}
        />
        <FilterSelect
          showLabel
          label={t("colors")}
          value={snapshot.appearance.colorMode}
          onChange={(next) => {
            if (!isListed(next, COLOR_MODES)) return;
            setAppearance({ ...snapshot.appearance, colorMode: next });
          }}
          options={COLOR_MODES.map((id) => ({ value: id, label: t(`color_${id}`) }))}
        />
        <FilterSelect
          showLabel
          label={t("longSpells")}
          value={snapshot.appearance.overflow}
          onChange={(next) => {
            if (!isListed(next, OVERFLOW_MODES)) return;
            setAppearance({ ...snapshot.appearance, overflow: next });
          }}
          options={OVERFLOW_MODES.map((id) => ({ value: id, label: t(id) }))}
        />
        <Button
          type="button"
          variant="secondary"
          className="self-end"
          onClick={() => setSaveOpen(true)}
        >
          <SaveIcon data-icon="inline-start" />
          {t("saveBrowser")}
        </Button>
        <div className="flex items-center gap-2 self-end">
          <span className="text-sm text-muted-foreground">{t("previewFace")}</span>
          <ToggleGroup
            variant="outline"
            size="sm"
            spacing={0}
            aria-label={t("previewFace")}
            value={[previewFace]}
            onValueChange={(next) => {
              const picked = next[next.length - 1];
              if (picked === "back" && !printBacks) return;
              if (picked === "front" || picked === "back") setPreviewFace(picked);
            }}
          >
            <ToggleGroupItem value="front">{t("previewFronts")}</ToggleGroupItem>
            <ToggleGroupItem
              value="back"
              disabled={!printBacks}
              className={cn(
                !printBacks &&
                  "border-zinc-700 bg-black text-zinc-400 disabled:pointer-events-auto disabled:cursor-not-allowed disabled:opacity-100 hover:border-zinc-700 hover:bg-black hover:text-zinc-400",
              )}
            >
              {t("previewBacks")}
            </ToggleGroupItem>
          </ToggleGroup>
          <div className="flex items-center gap-2">
            <Label
              htmlFor="toolbar-print-backs"
              className="text-sm font-normal text-muted-foreground"
            >
              {t("printBacks")}
            </Label>
            <Switch
              id="toolbar-print-backs"
              checked={printBacks}
              onCheckedChange={(enabled) =>
                setAppearance({
                  ...snapshot.appearance,
                  back: { ...snapshot.appearance.back, enabled },
                })
              }
            />
          </div>
        </div>
        <div className="ml-auto flex items-stretch gap-2">
          <div className="flex flex-wrap items-end gap-2">
            <FilterSelect
              showLabel
              label={t("paperSize")}
              value={printPaper.paperId}
              options={paperOptions}
              onChange={(next) => {
                if (!isPaperId(next)) return;
                setPrintPaper((current) => ({ ...current, paperId: next }));
              }}
            />
            <div className="flex flex-col justify-end gap-1">
              <span className="text-xs leading-none text-muted-foreground">
                {t("paperOrientation")}
              </span>
              <ToggleGroup
                variant="outline"
                size="sm"
                spacing={0}
                aria-label={t("paperOrientation")}
                value={[printPaper.orientation]}
                onValueChange={(next) => {
                  const picked = next[next.length - 1];
                  if (picked === "portrait" || picked === "landscape") {
                    setPrintPaper((current) => ({ ...current, orientation: picked }));
                  }
                }}
              >
                <ToggleGroupItem value="portrait">{t("paperPortrait")}</ToggleGroupItem>
                <ToggleGroupItem value="landscape">{t("paperLandscape")}</ToggleGroupItem>
              </ToggleGroup>
            </div>
            <p
              className={cn(
                "self-end text-sm",
                printGrid.fits ? "text-muted-foreground" : "text-destructive",
              )}
            >
              {printGrid.fits
                ? t("cardsPerSheet", { count: printGrid.cols * printGrid.rows })
                : t("paperTooSmall")}
            </p>
            <div className="flex items-center gap-2 self-end pb-1">
              <Label
                htmlFor="toolbar-cut-marks"
                className="text-sm font-normal text-muted-foreground"
              >
                {t("cutMarks")}
              </Label>
              <Switch
                id="toolbar-cut-marks"
                checked={printPaper.cutMarks}
                onCheckedChange={(cutMarks) =>
                  setPrintPaper((current) => ({ ...current, cutMarks }))
                }
              />
            </div>
            <Button
              type="button"
              variant="outline"
              className="self-end"
              onClick={() => setPresetOpen(true)}
            >
              {t("presets")}
            </Button>
          </div>
          <Button
            type="button"
            className="h-auto self-stretch"
            onClick={() => window.print()}
            disabled={deckSpells.length === 0}
          >
            <PrinterIcon data-icon="inline-start" />
            {t("print")}
          </Button>
        </div>
        {printBacks ? (
          <p className="basis-full text-xs text-muted-foreground">
            {t(snapshot.appearance.back.flip === "short" ? "duplexHintShort" : "duplexHintLong")}
          </p>
        ) : null}
      </div>

      <div className="relative min-h-0 flex-1 overflow-x-clip">
        <div className="no-print grid h-full min-h-0 lg:grid-cols-[26rem_minmax(0,1fr)_minmax(18rem,22rem)]">
          <aside className="hidden min-h-0 flex-col border-r p-3 lg:flex">{browser()}</aside>
          <section className="flex min-h-0 flex-col gap-3 p-3 pl-12 pr-12 lg:pl-3 lg:pr-3">
            <div className="flex justify-end">
              <SortDeckMenu
                disabled={deckSpells.length < 2}
                value={deckSort}
                onSort={setDeckSort}
              />
            </div>
            {deckSpells.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>{t("deckEmptyTitle")}</EmptyTitle>
                  <EmptyDescription>{t("deckEmptyBody")}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex min-h-0 flex-1 flex-wrap content-start items-start gap-4 overflow-auto">
                {deckSpells.map((spell, spellIndex) => {
                  const key = spellKey(spell);
                  return (
                    <SpellFaces key={key} spell={spell} appearance={snapshot.appearance}>
                      {(slices) => (
                        <div className="contents">
                          {slices.map((slice, index) => (
                            <div
                              key={`${key}-${index}`}
                              id={index === 0 ? `deck-card-${spellIndex}` : undefined}
                              className={
                                focusKey === key ? "rounded-lg ring-2 ring-primary" : undefined
                              }
                            >
                              <SpellCard
                                spell={spell}
                                appearance={snapshot.appearance}
                                bodyHtml={previewFace === "back" ? "" : slice.bodyHtml}
                                higherHtml={previewFace === "back" ? "" : slice.higherHtml}
                                part={index + 1}
                                parts={slices.length}
                                face={previewFace}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </SpellFaces>
                  );
                })}
              </div>
            )}
            <SpellAttribution className="text-xs text-muted-foreground" />
          </section>
          <aside className="hidden min-h-0 flex-col border-l lg:flex">
            <div className="min-h-0 flex-1 overflow-hidden p-3 pr-12">
              <DeckList
                spells={deckSpells}
                focusKey={focusKey}
                onFocus={showSpell}
                onClear={() => update({ keys: [] })}
                onRemove={removeSpell}
                onReorder={reorderDeck}
              />
            </div>
            <AppFooter variant="sidebar" className="pr-12" />
          </aside>
        </div>
        <EdgeSheet
          openId={browserSheet ? "browse" : null}
          onOpenId={(id) => {
            setBrowserSheet(id !== null);
            if (id) {
              setAppearanceOpen(false);
              setDeckSheet(false);
            }
          }}
          side="left"
          closeLabel={t("close")}
          className="lg:hidden"
          panels={[
            {
              id: "browse",
              label: t("browse"),
              children: <div className="h-full min-h-0 p-3">{browser()}</div>,
            },
          ]}
        />
        <EdgeSheet
          openId={deckSheet ? "deck" : appearanceOpen ? "appearance" : null}
          onOpenId={(id) => {
            setDeckSheet(id === "deck");
            setAppearanceOpen(id === "appearance");
            if (id) setBrowserSheet(false);
          }}
          side="right"
          closeLabel={t("close")}
          panels={[
            {
              id: "appearance",
              label: t("appearance"),
              children: (
                <AppearanceFields appearance={snapshot.appearance} onChange={setAppearance} />
              ),
            },
            {
              id: "deck",
              label: t("deckTitle", { count: deckSpells.length }),
              tabClassName: "lg:hidden",
              children: (
                <div className="h-full min-h-0 overflow-hidden p-3">
                  <DeckList
                    spells={deckSpells}
                    focusKey={focusKey}
                    onFocus={showSpell}
                    onClear={() => update({ keys: [] })}
                    onRemove={removeSpell}
                    onReorder={reorderDeck}
                    showHeading={false}
                  />
                </div>
              ),
            },
          ]}
        />
      </div>

      <PrintDeck
        spells={deckSpells}
        appearance={snapshot.appearance}
        paperId={printPaper.paperId}
        orientation={printPaper.orientation}
        cutMarks={printPaper.cutMarks}
      />

      <CustomSpellCredenza
        open={customOpen}
        onOpenChange={setCustomOpen}
        saved={snapshot.customs}
        deckKeys={snapshot.keys}
        onCreate={(spell) => {
          const key = spellKey(spell);
          setSnapshot((current) => ({
            ...current,
            customs: upsertSpell(current.customs, spell),
            keys: current.keys.includes(key) ? current.keys : [...current.keys, key],
          }));
          setFocusKey(key);
        }}
        onAdd={(spell) => addKeys([spellKey(spell)])}
        onRemove={(spell) => {
          const key = spellKey(spell);
          setSnapshot((current) => ({
            ...current,
            customs: current.customs.filter((item) => spellKey(item) !== key),
            keys: current.keys.filter((item) => item !== key),
          }));
          setFocusKey((current) => (current === key ? null : current));
        }}
      />

      <NameDialog
        open={saveOpen}
        title={t("saveBrowser")}
        name={listName}
        invalid={nameInvalid}
        onNameChange={(value) => {
          setListName(value);
          setNameInvalid(false);
        }}
        onOpenChange={setSaveOpen}
        onSubmit={saveLocalList}
      />
      <NameDialog
        open={accountOpen}
        title={t("saveAccount")}
        description={canSaveAccount ? t("saveAccountHint") : t("accountNeedsPlan")}
        name={listName}
        invalid={nameInvalid}
        onNameChange={(value) => {
          setListName(value);
          setNameInvalid(false);
        }}
        onOpenChange={setAccountOpen}
        onSubmit={() => void saveToAccount()}
      />

      <Dialog open={loadOpen} onOpenChange={setLoadOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("loadBrowser")}</DialogTitle>
          </DialogHeader>
          {snapshot.lists.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noLocalLists")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {snapshot.lists.map((list) => (
                <li key={list.name} className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    className="text-left text-sm"
                    onClick={() => loadLocalList(list)}
                  >
                    {list.name}
                    <span className="text-muted-foreground"> · {list.keys.length}</span>
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      update({ lists: snapshot.lists.filter((item) => item.name !== list.name) })
                    }
                  >
                    {t("deleteList")}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={presetOpen} onOpenChange={setPresetOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("presets")}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{t("presetHint")}</p>
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              savePreset();
            }}
          >
            <Field data-invalid={presetInvalid || undefined}>
              <FieldLabel>{t("presetName")}</FieldLabel>
              <Input
                value={presetName}
                aria-invalid={presetInvalid}
                onChange={(event) => {
                  setPresetName(event.target.value);
                  setPresetInvalid(false);
                }}
              />
            </Field>
            <DialogFooter>
              <Button type="submit">{t("savePreset")}</Button>
            </DialogFooter>
          </form>
          {snapshot.presets.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noPresets")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {snapshot.presets.map((preset) => (
                <li key={preset.name} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-sm">{preset.name}</span>
                  <span className="flex shrink-0 items-center gap-1">
                    <Button type="button" size="sm" onClick={() => applyPreset(preset)}>
                      {t("usePreset")}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        update({
                          presets: snapshot.presets.filter((item) => item.name !== preset.name),
                        })
                      }
                    >
                      {t("deleteList")}
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={pasteOpen} onOpenChange={setPasteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("pasteList")}</DialogTitle>
          </DialogHeader>
          <Textarea
            value={pasteText}
            onChange={(event) => setPasteText(event.target.value)}
            rows={8}
          />
          <DialogFooter>
            <Button type="button" onClick={applyPasted}>
              {t("addSpell")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <input
        ref={fileRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void readJsonFile(file, "catalog");
          event.target.value = "";
        }}
      />
      <input
        ref={importRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void readJsonFile(file, "deck");
          event.target.value = "";
        }}
      />
    </div>
  );
}

function SpellResultList({ spells, onPick }: { spells: Spell[]; onPick: (key: string) => void }) {
  const { t } = useTranslation("spells");
  const listRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: spells.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 56,
    overscan: 8,
  });

  return (
    <div ref={listRef} className="min-h-0 flex-1 overflow-auto">
      {spells.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>{t("noResults")}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((row) => {
            const spell = spells[row.index];
            if (!spell) return null;
            const key = spellKey(spell);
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
                  <SpellLine spell={spell} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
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

const SORT_GROUPS: DeckSort[][] = [
  ["level-asc", "level-desc"],
  ["name-asc", "name-desc"],
  ["school-asc", "school-desc"],
];

const SORT_LABEL = {
  "level-asc": "sortLevelAsc",
  "level-desc": "sortLevelDesc",
  "name-asc": "sortNameAsc",
  "name-desc": "sortNameDesc",
  "school-asc": "sortSchoolAsc",
  "school-desc": "sortSchoolDesc",
} as const;

function isDeckSort(value: string): value is DeckSort {
  return (DECK_SORTS as readonly string[]).includes(value);
}

function SortDeckMenu({
  disabled = false,
  value,
  onSort,
}: {
  disabled?: boolean;
  value: DeckSort | null;
  onSort: (mode: DeckSort) => void;
}) {
  const { t } = useTranslation("spells");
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
            if (isDeckSort(next)) onSort(next);
          }}
        >
          {SORT_GROUPS.map((group, index) => (
            <Fragment key={group[0]}>
              {index > 0 ? <DropdownMenuSeparator /> : null}
              {group.map((mode) => (
                <DropdownMenuRadioItem key={mode} value={mode} closeOnClick>
                  {t(SORT_LABEL[mode])}
                </DropdownMenuRadioItem>
              ))}
            </Fragment>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function DeckList({
  spells,
  focusKey,
  onFocus,
  onClear,
  onRemove,
  onReorder,
  showHeading = true,
}: {
  spells: Spell[];
  focusKey: string | null;
  onFocus: (key: string) => void;
  onClear: () => void;
  onRemove: (key: string) => void;
  onReorder: (from: number, to: number) => void;
  showHeading?: boolean;
}) {
  const { t } = useTranslation("spells");
  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div
        className={cn("flex items-center gap-2", showHeading ? "justify-between" : "justify-end")}
      >
        {showHeading ? (
          <h2 className="text-sm font-medium">{t("deckTitle", { count: spells.length })}</h2>
        ) : null}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClear}
          disabled={spells.length === 0}
        >
          {t("clearDeck")}
        </Button>
      </div>
      <ul className="min-h-0 flex-1 overflow-auto">
        {spells.map((spell, index) => {
          const key = spellKey(spell);
          return (
            <li
              key={key}
              draggable
              onDragStart={(event) => event.dataTransfer.setData("text/plain", String(index))}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const from = Number(event.dataTransfer.getData("text/plain"));
                onReorder(from, index);
              }}
              className="flex items-center gap-2 border-b py-1"
            >
              <button
                type="button"
                className={`min-w-0 flex-1 text-left ${focusKey === key ? "font-medium" : ""}`}
                onClick={() => onFocus(key)}
              >
                <SpellLine spell={spell} />
              </button>
              <Button
                type="button"
                variant="destructive"
                size="icon-sm"
                className="mr-1"
                aria-label={t("removeSpell")}
                onClick={() => onRemove(key)}
              >
                <Trash2Icon />
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FilterSelect({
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

function isListed<T extends string>(value: string, options: readonly T[]): value is T {
  return (options as readonly string[]).includes(value);
}

function NameDialog({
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
  const { t } = useTranslation("spells");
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

type PrintCard = {
  spell: Spell;
  slice: SpellSlice;
  part: number;
  parts: number;
};

function sameSlices(left: SpellSlice[] | undefined, right: SpellSlice[]): boolean {
  if (!left || left.length !== right.length) return false;
  return left.every(
    (item, index) =>
      item.bodyHtml === right[index]?.bodyHtml && item.higherHtml === right[index]?.higherHtml,
  );
}

function SliceReport({
  id,
  slices,
  onSlices,
}: {
  id: string;
  slices: SpellSlice[];
  onSlices: (id: string, slices: SpellSlice[]) => void;
}) {
  useLayoutEffect(() => {
    onSlices(id, slices);
  }, [id, slices, onSlices]);
  return null;
}

function PrintDeck({
  spells,
  appearance,
  paperId,
  orientation,
  cutMarks,
}: {
  spells: Spell[];
  appearance: CardAppearance;
  paperId: PaperId;
  orientation: "portrait" | "landscape";
  cutMarks: boolean;
}) {
  const [reported, setReported] = useState<Record<string, SpellSlice[]>>({});
  const onSlices = useCallback((id: string, slices: SpellSlice[]) => {
    setReported((current) => {
      if (sameSlices(current[id], slices)) return current;
      return { ...current, [id]: slices };
    });
  }, []);

  const card = CARD_SIZES[appearance.size];
  const box = paperBox(paperId, orientation);
  const grid = fitGrid(card, box);
  const cards: PrintCard[] = [];
  for (const spell of spells) {
    const key = spellKey(spell);
    const slices = reported[key] ?? [
      { bodyHtml: spell.description, higherHtml: spell.atHigherLevels },
    ];
    slices.forEach((slice, index) => {
      cards.push({ spell, slice, part: index + 1, parts: slices.length });
    });
  }

  const duplex = appearance.back.enabled;
  const fronts = paginate(cards, grid.cols * grid.rows);
  const pageStyle: CSSProperties = {
    width: `${grid.pageWidthIn}in`,
    height: `${grid.pageHeightIn}in`,
    padding: `${grid.marginIn}in`,
    columnGap: `${grid.gapIn}in`,
    rowGap: `${grid.gapIn}in`,
    gridTemplateColumns: `repeat(${grid.cols}, ${card.widthIn}in)`,
    gridAutoRows: `${card.heightIn}in`,
  };

  return (
    <div className="spell-print-sheet" aria-hidden="true">
      <style>{`@media print { @page { size: ${box.pageCss}; margin: 0; } }`}</style>
      {spells.map((spell) => {
        const key = spellKey(spell);
        return (
          <SpellFaces key={key} spell={spell} appearance={appearance}>
            {(slices) => <SliceReport id={key} slices={slices} onSlices={onSlices} />}
          </SpellFaces>
        );
      })}
      {fronts.flatMap((page, pageIndex) => {
        const last = pageIndex === fronts.length - 1;
        const sheets = [
          <CardPrintPage
            key={`front-${pageIndex}`}
            items={fillPage(page, grid.cols, grid.rows)}
            appearance={appearance}
            face="front"
            style={pageStyle}
            cols={grid.cols}
            rows={grid.rows}
            cutMarks={cutMarks}
            showNote={!duplex && last && spells.length > 0}
          />,
        ];
        if (!duplex) return sheets;
        sheets.push(
          <CardPrintPage
            key={`back-${pageIndex}`}
            items={mirrorPage(page, grid.cols, grid.rows, appearance.back.flip)}
            appearance={appearance}
            face="back"
            style={pageStyle}
            cols={grid.cols}
            rows={grid.rows}
            cutMarks={cutMarks}
            showNote={last && spells.length > 0}
          />,
        );
        return sheets;
      })}
    </div>
  );
}

function CardPrintPage({
  items,
  appearance,
  face,
  style,
  cols,
  rows,
  cutMarks,
  showNote,
}: {
  items: Array<PrintCard | null>;
  appearance: CardAppearance;
  face: "front" | "back";
  style: CSSProperties;
  cols: number;
  rows: number;
  cutMarks: boolean;
  showNote: boolean;
}) {
  return (
    <section
      className="spell-print-page"
      data-face={face}
      data-cols={cols}
      data-rows={rows}
      style={style}
    >
      {items.map((item, slot) => (
        <div
          key={item ? `${spellKey(item.spell)}-${item.part}` : `empty-${slot}`}
          className={cn(
            "spell-print-slot",
            !item && "spell-print-slot-empty",
            item && cutMarks && "spell-print-marks",
          )}
        >
          {item ? (
            <SpellCard
              spell={item.spell}
              appearance={appearance}
              bodyHtml={face === "back" ? "" : item.slice.bodyHtml}
              higherHtml={face === "back" ? "" : item.slice.higherHtml}
              part={item.part}
              parts={item.parts}
              face={face}
            />
          ) : null}
        </div>
      ))}
      {showNote ? <SpellAttribution className="spell-print-note text-[#333]!" /> : null}
    </section>
  );
}
