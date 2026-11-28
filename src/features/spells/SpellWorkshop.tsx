import { useVirtualizer } from "@tanstack/react-virtual";
import { useNavigate } from "@tanstack/react-router";
import { useConvexAuth } from "@convex-dev/auth/react";
import { PrinterIcon, SaveIcon, SearchIcon, Trash2Icon, XIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { AppFooter } from "@/components/navigation/AppFooter";
import { Button } from "@/components/ui/button";
import { AppearanceSheet } from "@/features/spells/AppearanceSheet";
import { EdgeSheet } from "@/features/spells/EdgeSheet";
import { CustomSpellDialog } from "@/features/spells/CustomSpellDialog";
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
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast-manager";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useEntitlement } from "@/hooks/billing/useEntitlement";
import { useSaveDeck } from "@/hooks/spells/useDecks";
import { useSpellFilter } from "@/hooks/spells/useSpellFilter";
import { bundledSpells, spellMap } from "@/lib/spells/catalog";
import { CARD_SIZES, type CardAppearance } from "@/lib/spells/appearance";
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
  type WorkshopSnapshot,
} from "@/lib/spells/localStore";
import { cardsPerPage, mirrorPage, paginate } from "@/lib/spells/pages";
import {
  applyAppearanceParams,
  decodeShareNames,
  encodeShareNames,
  sharePath,
  spellsToExport,
} from "@/lib/spells/share";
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
  const { t } = useTranslation("spells");
  const navigate = useNavigate();
  const { isAuthenticated } = useConvexAuth();
  const { entitlement } = useEntitlement();
  const saveDeck = useSaveDeck();
  const canSaveAccount = isSelfHosted() || entitlement?.status === "active";
  const showSaveAccount = isAccountSignInEnabled() || isAuthenticated;

  const [snapshot, setSnapshot] = useState<WorkshopSnapshot>(() => readWorkshop());
  const [filters, setFilters] = useState<SpellFilters>(() => defaultFilters());
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [previewFace, setPreviewFace] = useState<"front" | "back">("front");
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

  const reorderDeck = (from: number, to: number) => {
    if (!Number.isInteger(from) || from === to) return;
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
      <div className="flex flex-wrap gap-2">
        <FilterSelect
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
          label={t("filterSchool")}
          value={filters.school || "all"}
          onChange={(school) => setFilters({ ...filters, school: school === "all" ? "" : school })}
          options={[
            { value: "all", label: t("allSchools") },
            ...SPELL_SCHOOLS.map((name) => ({ value: name, label: t(`school_${name}`) })),
          ]}
        />
        <FilterSelect
          label={t("subclass")}
          value={filters.subclass || "all"}
          onChange={(subclass) =>
            setFilters({ ...filters, subclass: subclass === "all" ? "" : subclass })
          }
          options={[
            { value: "all", label: t("allSubclasses") },
            ...subclasses.map((name) => ({ value: name, label: name.replace(/^[^:]+:\s*/, "") })),
          ]}
        />
        <FilterSelect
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
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          {t("resultsCount", { count: shown.length })}
        </p>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={() => addKeys(shown.map((spell) => spellKey(spell)))}
        >
          {t("addShown")}
        </Button>
      </div>
      <SpellResultList
        spells={shown}
        onPick={(key) => {
          addKeys([key]);
          setBrowserSheet(false);
        }}
      />
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden print:h-auto print:overflow-visible">
      <div className="no-print flex flex-wrap items-center gap-2 border-b px-3 py-2">
        <Button type="button" onClick={() => window.print()} disabled={deckSpells.length === 0}>
          <PrinterIcon data-icon="inline-start" />
          {t("print")}
        </Button>
        <Button type="button" variant="secondary" onClick={() => setSaveOpen(true)}>
          <SaveIcon data-icon="inline-start" />
          {t("saveBrowser")}
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button type="button" variant="outline" />}>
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
              <DropdownMenuItem onClick={() => void onCopyText()}>{t("copyText")}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setPasteOpen(true)}>
                {t("pasteList")}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  const blob = new Blob([spellsToExport(deckSpells)], { type: "application/json" });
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
                {t("newSpell")}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="flex items-center gap-2">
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
        <Button
          type="button"
          variant="outline"
          className="lg:hidden"
          onClick={() => setDeckSheet(true)}
        >
          {t("deckTitle", { count: deckSpells.length })}
        </Button>
        <p className="ml-auto text-sm text-muted-foreground">{t("keptInBrowser")}</p>
      </div>

      <div className="relative min-h-0 flex-1 overflow-x-clip">
        <div className="no-print grid h-full min-h-0 lg:grid-cols-[20rem_minmax(0,1fr)_minmax(18rem,22rem)]">
          <aside className="hidden min-h-0 flex-col border-r p-3 lg:flex">{browser()}</aside>
          <section className="flex min-h-0 flex-col gap-3 p-3 pl-12 pr-12 lg:pl-3 lg:pr-3">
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
          open={browserSheet}
          onOpenChange={(next) => {
            setBrowserSheet(next);
            if (next) setAppearanceOpen(false);
          }}
          side="left"
          label={t("browse")}
          closeLabel={t("close")}
          className="lg:hidden"
        >
          <div className="h-full min-h-0 p-3">{browser()}</div>
        </EdgeSheet>
        <AppearanceSheet
          open={appearanceOpen}
          onOpenChange={(next) => {
            setAppearanceOpen(next);
            if (next) setBrowserSheet(false);
          }}
          appearance={snapshot.appearance}
          onChange={setAppearance}
        />
      </div>

      <PrintDeck spells={deckSpells} appearance={snapshot.appearance} />

      <Sheet open={deckSheet} onOpenChange={setDeckSheet}>
        <SheetContent side="right" className="w-full sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{t("deckTitle", { count: deckSpells.length })}</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-auto p-4">
            <DeckList
              spells={deckSpells}
              focusKey={focusKey}
              onFocus={showSpell}
              onClear={() => update({ keys: [] })}
              onRemove={removeSpell}
              onReorder={reorderDeck}
            />
          </div>
        </SheetContent>
      </Sheet>

      <CustomSpellDialog
        open={customOpen}
        onOpenChange={setCustomOpen}
        onCreate={(spell) => {
          const key = spellKey(spell);
          setSnapshot((current) => ({
            ...current,
            customs: upsertSpell(current.customs, spell),
            keys: current.keys.includes(key) ? current.keys : [...current.keys, key],
          }));
          setFocusKey(key);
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

function DeckList({
  spells,
  focusKey,
  onFocus,
  onClear,
  onRemove,
  onReorder,
}: {
  spells: Spell[];
  focusKey: string | null;
  onFocus: (key: string) => void;
  onClear: () => void;
  onRemove: (key: string) => void;
  onReorder: (from: number, to: number) => void;
}) {
  const { t } = useTranslation("spells");
  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium">{t("deckTitle", { count: spells.length })}</h2>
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
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <Select items={options} value={value} onValueChange={(next) => onChange(next ?? "all")}>
      <SelectTrigger size="sm" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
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

function PrintDeck({ spells, appearance }: { spells: Spell[]; appearance: CardAppearance }) {
  const size = CARD_SIZES[appearance.size];
  const perPage = cardsPerPage(appearance.size);
  return (
    <div className="spell-print-sheet">
      {spells.map((spell) => (
        <SpellFaces key={spellKey(spell)} spell={spell} appearance={appearance}>
          {(slices) => {
            const fronts = slices.map((slice, index) => ({ slice, index }));
            const pages = paginate(fronts, perPage);
            return pages.flatMap((page, pageIndex) => {
              const front = (
                <section
                  key={`${spellKey(spell)}-front-${pageIndex}`}
                  className="spell-print-page"
                  style={{ gridTemplateColumns: `repeat(${size.cols}, ${size.widthIn}in)` }}
                >
                  {page.map((item) => (
                    <div key={item.index} className="spell-print-slot">
                      <SpellCard
                        spell={spell}
                        appearance={appearance}
                        bodyHtml={item.slice.bodyHtml}
                        higherHtml={item.slice.higherHtml}
                        part={item.index + 1}
                        parts={slices.length}
                      />
                    </div>
                  ))}
                </section>
              );
              if (!appearance.back.enabled) return [front];
              const backs = mirrorPage(page, size.cols, size.rows, appearance.back.flip);
              return [
                front,
                <section
                  key={`${spellKey(spell)}-back-${pageIndex}`}
                  className="spell-print-page"
                  style={{ gridTemplateColumns: `repeat(${size.cols}, ${size.widthIn}in)` }}
                >
                  {backs.map((item, slot) => (
                    <div key={slot} className="spell-print-slot">
                      {item ? (
                        <SpellCard
                          spell={spell}
                          appearance={appearance}
                          bodyHtml=""
                          higherHtml=""
                          face="back"
                        />
                      ) : null}
                    </div>
                  ))}
                </section>,
              ];
            });
          }}
        </SpellFaces>
      ))}
      {spells.length > 0 ? (
        <SpellAttribution className="spell-print-note text-xs text-[#333]" />
      ) : null}
    </div>
  );
}
