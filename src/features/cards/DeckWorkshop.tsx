import { useNavigate } from "@tanstack/react-router";
import { useConvexAuth } from "@convex-dev/auth/react";
import { PrinterIcon, SaveIcon } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { AppFooter } from "@/components/navigation/AppFooter";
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
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast-manager";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CardAttribution } from "@/features/cards/CardAttribution";
import { CardFaces } from "@/features/cards/CardFaces";
import { CardSizeOption } from "@/features/cards/CardSizeOption";
import { EdgeSheet } from "@/features/cards/EdgeSheet";
import { DeckList, FilterSelect, NameDialog, SortMenu } from "@/features/cards/workshopParts";
import { useEntitlement } from "@/hooks/billing/useEntitlement";
import { useSaveDeck } from "@/hooks/spells/useDecks";
import { LANGUAGE_OPTIONS } from "@/lib/languages";
import { isAccountSignInEnabled } from "@/lib/auth/accountSignIn";
import {
  applyFontSize,
  CARD_FONTS,
  CARD_FONT_STACK,
  CARD_SIZE_IDS,
  CARD_SIZES,
  FONT_SIZE_IDS,
  isCardFont,
  isCardSize,
  isFontSize,
  isOverflowMode,
  type SharedAppearance,
} from "@/lib/cards/appearance";
import type { CardKind } from "@/lib/cards/kind";
import { CARD_KIND_ROUTES } from "@/lib/cards/kind";
import {
  fillPage,
  fitGrid,
  isPaperId,
  mirrorPage,
  paginate,
  paperBox,
  PAPER_IDS,
  readPrintPaper,
  writePrintPaper,
  type PaperId,
} from "@/lib/cards/print";
import type { CardSlice } from "@/lib/cards/slice";
import type { StoredList, StoredPreset, WorkshopSnapshot } from "@/lib/cards/store";
import { isSelfHosted } from "@/lib/selfHosted";

export type DeckAppearance = SharedAppearance & { colorMode: string };

export type WorkshopApi<T, A> = {
  catalog: T[];
  customs: T[];
  deckItems: T[];
  keys: string[];
  focusKey: string | null;
  appearance: A;
  addKeys: (keys: string[]) => void;
  removeKey: (key: string) => void;
  setSnapshot: Dispatch<SetStateAction<WorkshopSnapshot<T, A>>>;
  setFocusKey: (key: string | null) => void;
};

export type CardRenderProps<T, A> = {
  item: T;
  appearance: A;
  bodyHtml: string;
  extraHtml: string;
  part: number;
  parts: number;
  face: "front" | "back";
};

type ShareConfig<A> = {
  encoded?: string;
  params: URLSearchParams;
  decodeKeys: (encoded: string) => Promise<string[]>;
  encodeKeys: (keys: string[]) => Promise<string>;
  applyAppearance: (appearance: A, params: URLSearchParams) => A;
  path: (encoded: string, appearance: A) => string;
};

type SortGroup = Array<{ id: string; label: string }>;

function scrollSourcesOn(kind: string, appearance: object): boolean {
  return kind === "spell" && "cardFace" in appearance && appearance.cardFace === "scroll";
}

function sameSlices(left: CardSlice[] | undefined, right: CardSlice[]): boolean {
  if (!left || left.length !== right.length) return false;
  return left.every(
    (item, index) =>
      item.bodyHtml === right[index]?.bodyHtml && item.extraHtml === right[index]?.extraHtml,
  );
}

function mergeCustoms<T>(
  current: readonly T[],
  incoming: readonly T[],
  keyOf: (item: T) => string,
): T[] {
  const map = new Map(current.map((item) => [keyOf(item), item]));
  for (const item of incoming) map.set(keyOf(item), item);
  return [...map.values()];
}

export function DeckWorkshop<T, A extends DeckAppearance>({
  kind,
  store,
  bundled,
  keyOf,
  nameOf,
  htmlFor,
  sortGroups,
  sortKeys,
  colorModes,
  colorModeLabel,
  overflowLabel,
  renderBrowser,
  renderCard,
  renderLine,
  renderAppearance,
  renderToolbar,
  renderMenuExtras,
  renderDialogs,
  emptyTitle,
  emptyDescription,
  removeLabel,
  share,
  importItems,
  importCatalog,
  loadCatalogLabel,
  revertCatalogLabel,
  exportDocument,
  downloadName,
  findPastedKey,
  pasteActionLabel,
  accountCustoms,
}: {
  kind: CardKind;
  store: {
    read: () => WorkshopSnapshot<T, A>;
    write: (snapshot: WorkshopSnapshot<T, A>) => void;
  };
  bundled: () => T[];
  keyOf: (item: T) => string;
  nameOf: (item: T) => string;
  htmlFor: (item: T) => { bodyHtml: string; extraHtml: string };
  sortGroups: SortGroup[];
  sortKeys: (
    keys: readonly string[],
    byKey: ReadonlyMap<string, T>,
    mode: string,
    locale: string,
  ) => string[];
  colorModes: readonly string[];
  colorModeLabel: (mode: string) => string;
  overflowLabel: string;
  renderBrowser: (api: WorkshopApi<T, A>) => ReactNode;
  renderCard: (props: CardRenderProps<T, A>) => ReactNode;
  renderLine: (item: T) => ReactNode;
  renderAppearance: (appearance: A, onChange: (appearance: A) => void) => ReactNode;
  renderToolbar?: (appearance: A, onChange: (appearance: A) => void) => ReactNode;
  renderMenuExtras?: (api: WorkshopApi<T, A>) => ReactNode;
  renderDialogs?: (api: WorkshopApi<T, A>) => ReactNode;
  emptyTitle: string;
  emptyDescription: string;
  removeLabel: string;
  share?: ShareConfig<A>;
  importItems?: (parsed: unknown) => T[];
  importCatalog?: (parsed: unknown) => T[];
  loadCatalogLabel?: string;
  revertCatalogLabel?: string;
  exportDocument?: (items: readonly T[]) => string;
  downloadName?: string;
  findPastedKey?: (catalog: readonly T[], line: string) => string | null;
  pasteActionLabel: string;
  accountCustoms?: (items: readonly T[]) => unknown[];
}) {
  const { t, i18n } = useTranslation("cards");
  const navigate = useNavigate();
  const { isAuthenticated } = useConvexAuth();
  const { entitlement } = useEntitlement();
  const saveDeck = useSaveDeck();
  const canSaveAccount = isSelfHosted() || entitlement?.status === "active";
  const showSaveAccount = isAccountSignInEnabled() || isAuthenticated;

  const [snapshot, setSnapshot] = useState<WorkshopSnapshot<T, A>>(() => store.read());
  const [deckSort, setDeckSort] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [previewFace, setPreviewFace] = useState<"front" | "back">("front");
  const [printPaper, setPrintPaper] = useState(readPrintPaper);
  const [presetOpen, setPresetOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [presetInvalid, setPresetInvalid] = useState(false);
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
  const catalogFileRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);

  const storeRef = useRef(store);
  storeRef.current = store;

  useEffect(() => {
    storeRef.current.write(snapshot);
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
    const id = `card-font-${font.replaceAll(" ", "-")}`;
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(font)}&display=swap`;
    document.head.appendChild(link);
  }, [snapshot.appearance.back.font]);

  const catalog = useMemo(() => {
    const base = snapshot.catalog ?? bundled();
    const map = new Map(base.map((item) => [keyOf(item), item]));
    for (const item of snapshot.customs) map.set(keyOf(item), item);
    return [...map.values()];
  }, [bundled, keyOf, snapshot.catalog, snapshot.customs]);

  const byKey = useMemo(
    () => new Map(catalog.map((item) => [keyOf(item), item])),
    [catalog, keyOf],
  );

  useEffect(() => {
    if (!share?.encoded || shareApplied.current) return;
    shareApplied.current = true;
    void share
      .decodeKeys(share.encoded)
      .then((keys) => {
        setSnapshot((current) => ({
          ...current,
          keys,
          appearance: share.applyAppearance(current.appearance, share.params),
        }));
        setFocusKey(keys[0] ?? null);
      })
      .catch(() => {
        toast.add({ title: t("shareFailed"), type: "error" });
      });
  }, [share, t]);

  const deckItems = snapshot.keys
    .map((key) => byKey.get(key))
    .filter((item): item is T => item !== undefined);

  useEffect(() => {
    if (!focusKey) return;
    const index = snapshot.keys.indexOf(focusKey);
    if (index < 0) return;
    document.getElementById(`deck-card-${index}`)?.scrollIntoView({ block: "nearest" });
  }, [focusKey, snapshot.keys]);

  const update = (patch: Partial<WorkshopSnapshot<T, A>>) => {
    setSnapshot((current) => ({ ...current, ...patch }));
  };

  const setAppearance = (appearance: A) => {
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

  const showItem = (key: string) => {
    setFocusKey(key);
    setDeckSheet(false);
    const index = snapshot.keys.indexOf(key);
    if (index < 0) return;
    document.getElementById(`deck-card-${index}`)?.scrollIntoView({ block: "nearest" });
  };

  const sortLocale =
    LANGUAGE_OPTIONS.find((option) => option.value === i18n.language)?.htmlLang ?? i18n.language;

  useEffect(() => {
    if (!deckSort) return;
    setSnapshot((current) => {
      const next = sortKeys(current.keys, byKey, deckSort, sortLocale);
      if (
        next.length === current.keys.length &&
        next.every((key, index) => key === current.keys[index])
      ) {
        return current;
      }
      return { ...current, keys: next };
    });
  }, [byKey, deckSort, snapshot.keys, sortKeys, sortLocale]);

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

  const removeItem = (key: string) => {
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
    const entry: StoredList<T, A> = {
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
    const entry: StoredPreset<A> = {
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

  const applyPreset = (preset: StoredPreset<A>) => {
    setAppearance(structuredClone(preset.appearance));
    setPrintPaper({ ...preset.print });
    setPresetOpen(false);
  };

  const loadLocalList = (list: StoredList<T, A>) => {
    setSnapshot((current) => ({
      ...current,
      keys: list.keys,
      customs: mergeCustoms(current.customs, list.customs, keyOf),
      appearance: list.appearance,
    }));
    setFocusKey(list.keys[0] ?? null);
    setLoadOpen(false);
  };

  const saveToAccount = async () => {
    const redirect = CARD_KIND_ROUTES[kind];
    if (!isAuthenticated) {
      if (!isAccountSignInEnabled()) return;
      void navigate({ to: "/login", search: { redirect } });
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
    const customs = accountCustoms ? accountCustoms(deckItems) : [];
    setAccountOpen(false);
    setListName("");
    setNameInvalid(false);
    try {
      await saveDeck.mutateAsync({
        name,
        kind,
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
    if (!share) return;
    try {
      const encoded = await share.encodeKeys(snapshot.keys);
      const path = share.path(encoded, snapshot.appearance);
      const url = new URL(path, window.location.origin).toString();
      await navigator.clipboard.writeText(url);
      toast.add({ title: t("shareCopied"), type: "info" });
    } catch {
      toast.add({ title: t("shareFailed"), type: "error" });
    }
  };

  const onCopyText = async () => {
    const text = deckItems.map((item) => nameOf(item)).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      toast.add({ title: t("copiedList"), type: "info" });
    } catch {
      toast.add({ title: t("shareFailed"), type: "error" });
    }
  };

  const applyPasted = () => {
    if (!findPastedKey) return;
    const wanted = pasteText
      .split(/\r?\n/)
      .map((line) => line.trim().toLowerCase())
      .filter(Boolean);
    const keys: string[] = [];
    const missed: string[] = [];
    for (const name of wanted) {
      const key = findPastedKey(catalog, name);
      if (key) keys.push(key);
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
      const items = mode === "catalog" ? importCatalog?.(parsed) : importItems?.(parsed);
      if (!items || items.length === 0) {
        toast.add({ title: t("importFailed"), type: "error" });
        return;
      }
      if (mode === "catalog") {
        update({ catalog: items });
        return;
      }
      setSnapshot((current) => ({
        ...current,
        customs: mergeCustoms(current.customs, items, keyOf),
        keys: [
          ...current.keys,
          ...items.map((item) => keyOf(item)).filter((key) => !current.keys.includes(key)),
        ],
      }));
    } catch {
      toast.add({ title: t("importFailed"), type: "error" });
    }
  };

  const api: WorkshopApi<T, A> = {
    catalog,
    customs: snapshot.customs,
    deckItems,
    keys: snapshot.keys,
    focusKey,
    appearance: snapshot.appearance,
    addKeys,
    removeKey: removeItem,
    setSnapshot,
    setFocusKey,
  };

  const browser = renderBrowser(api);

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
                {share ? (
                  <DropdownMenuItem onClick={() => void onShare()}>
                    {t("shareLink")}
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem onClick={() => void onCopyText()}>
                  {t("copyText")}
                </DropdownMenuItem>
                {findPastedKey ? (
                  <DropdownMenuItem onClick={() => setPasteOpen(true)}>
                    {t("pasteList")}
                  </DropdownMenuItem>
                ) : null}
                {exportDocument ? (
                  <DropdownMenuItem
                    onClick={() => {
                      const blob = new Blob([exportDocument(deckItems)], {
                        type: "application/json",
                      });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = downloadName ?? "cards.json";
                      link.click();
                      URL.revokeObjectURL(url);
                    }}
                  >
                    {t("exportJson")}
                  </DropdownMenuItem>
                ) : null}
                {importItems ? (
                  <DropdownMenuItem onClick={() => importRef.current?.click()}>
                    {t("importJson")}
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuGroup>
              {loadCatalogLabel || revertCatalogLabel || renderMenuExtras ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    {loadCatalogLabel && importCatalog ? (
                      <DropdownMenuItem onClick={() => catalogFileRef.current?.click()}>
                        {loadCatalogLabel}
                      </DropdownMenuItem>
                    ) : null}
                    {revertCatalogLabel ? (
                      <DropdownMenuItem onClick={() => update({ catalog: null })}>
                        {revertCatalogLabel}
                      </DropdownMenuItem>
                    ) : null}
                    {renderMenuExtras?.(api)}
                  </DropdownMenuGroup>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <FilterSelect
          showLabel
          label={t("cardSize")}
          value={snapshot.appearance.size}
          contentClassName="w-max min-w-36"
          onChange={(next) => {
            if (!isCardSize(next)) return;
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
            if (!isCardFont(next)) return;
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
            if (!isFontSize(next)) return;
            setAppearance(applyFontSize(snapshot.appearance, next));
          }}
          options={FONT_SIZE_IDS.map((id) => ({ value: id, label: t(`font_${id}`) }))}
        />
        <FilterSelect
          showLabel
          label={overflowLabel}
          value={snapshot.appearance.overflow}
          onChange={(next) => {
            if (!isOverflowMode(next)) return;
            setAppearance({ ...snapshot.appearance, overflow: next });
          }}
          options={["truncate", "split"].map((id) => ({ value: id, label: t(id) }))}
        />
        <FilterSelect
          showLabel
          label={t("colors")}
          value={snapshot.appearance.colorMode}
          onChange={(next) => {
            if (!(colorModes as readonly string[]).includes(next)) return;
            setAppearance({ ...snapshot.appearance, colorMode: next });
          }}
          options={colorModes.map((id) => ({ value: id, label: colorModeLabel(id) }))}
        />
        {renderToolbar?.(snapshot.appearance, setAppearance)}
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
            disabled={deckItems.length === 0}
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
          <aside className="hidden min-h-0 flex-col border-r p-3 lg:flex">{browser}</aside>
          <section className="flex min-h-0 flex-col gap-3 p-3 pl-12 pr-12 lg:pl-3 lg:pr-3">
            <div className="flex justify-end">
              <SortMenu
                disabled={deckItems.length < 2}
                value={deckSort}
                groups={sortGroups}
                onSort={setDeckSort}
              />
            </div>
            {deckItems.length === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>{emptyTitle}</EmptyTitle>
                  <EmptyDescription>{emptyDescription}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex min-h-0 flex-1 flex-wrap content-start items-start gap-4 overflow-auto">
                {deckItems.map((item, itemIndex) => {
                  const key = keyOf(item);
                  const html = htmlFor(item);
                  return (
                    <CardFaces
                      key={key}
                      bodyHtml={html.bodyHtml}
                      extraHtml={html.extraHtml}
                      appearance={snapshot.appearance}
                    >
                      {(slices) => (
                        <div className="contents">
                          {slices.map((slice, index) => (
                            <div
                              key={`${key}-${index}`}
                              id={index === 0 ? `deck-card-${itemIndex}` : undefined}
                              className={
                                focusKey === key ? "rounded-lg ring-2 ring-primary" : undefined
                              }
                            >
                              {renderCard({
                                item,
                                appearance: snapshot.appearance,
                                bodyHtml: previewFace === "back" ? "" : slice.bodyHtml,
                                extraHtml: previewFace === "back" ? "" : slice.extraHtml,
                                part: index + 1,
                                parts: slices.length,
                                face: previewFace,
                              })}
                            </div>
                          ))}
                        </div>
                      )}
                    </CardFaces>
                  );
                })}
              </div>
            )}
            <CardAttribution
              className="text-xs text-muted-foreground"
              showPriceSources={kind === "weapon"}
              showScrollSources={scrollSourcesOn(kind, snapshot.appearance)}
            />
          </section>
          <aside className="hidden min-h-0 flex-col border-l lg:flex">
            <div className="min-h-0 flex-1 overflow-hidden p-3 pr-12">
              <DeckList
                items={deckItems}
                focusKey={focusKey}
                keyOf={keyOf}
                renderLine={renderLine}
                onFocus={showItem}
                onClear={() => update({ keys: [] })}
                onRemove={removeItem}
                onReorder={reorderDeck}
                removeLabel={removeLabel}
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
              children: <div className="h-full min-h-0 p-3">{browser}</div>,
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
              children: renderAppearance(snapshot.appearance, setAppearance),
            },
            {
              id: "deck",
              label: t("deckTitle", { count: deckItems.length }),
              tabClassName: "lg:hidden",
              children: (
                <div className="h-full min-h-0 overflow-hidden p-3">
                  <DeckList
                    items={deckItems}
                    focusKey={focusKey}
                    keyOf={keyOf}
                    renderLine={renderLine}
                    onFocus={showItem}
                    onClear={() => update({ keys: [] })}
                    onRemove={removeItem}
                    onReorder={reorderDeck}
                    showHeading={false}
                    removeLabel={removeLabel}
                  />
                </div>
              ),
            },
          ]}
        />
      </div>

      <PrintDeck
        items={deckItems}
        appearance={snapshot.appearance}
        paperId={printPaper.paperId}
        orientation={printPaper.orientation}
        cutMarks={printPaper.cutMarks}
        keyOf={keyOf}
        htmlFor={htmlFor}
        renderCard={renderCard}
        showPriceSources={kind === "weapon"}
        showScrollSources={scrollSourcesOn(kind, snapshot.appearance)}
      />

      {renderDialogs?.(api)}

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

      {findPastedKey ? (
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
                {pasteActionLabel}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}

      {importCatalog ? (
        <input
          ref={catalogFileRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void readJsonFile(file, "catalog");
            event.target.value = "";
          }}
        />
      ) : null}
      {importItems ? (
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
      ) : null}
    </div>
  );
}

function SliceReport({
  id,
  slices,
  onSlices,
}: {
  id: string;
  slices: CardSlice[];
  onSlices: (id: string, slices: CardSlice[]) => void;
}) {
  useLayoutEffect(() => {
    onSlices(id, slices);
  }, [id, onSlices, slices]);
  return null;
}

function PrintDeck<T, A extends DeckAppearance>({
  items,
  appearance,
  paperId,
  orientation,
  cutMarks,
  keyOf,
  htmlFor,
  renderCard,
  showPriceSources = false,
  showScrollSources = false,
}: {
  items: readonly T[];
  appearance: A;
  paperId: PaperId;
  orientation: "portrait" | "landscape";
  cutMarks: boolean;
  keyOf: (item: T) => string;
  htmlFor: (item: T) => { bodyHtml: string; extraHtml: string };
  renderCard: (props: CardRenderProps<T, A>) => ReactNode;
  showPriceSources?: boolean;
  showScrollSources?: boolean;
}) {
  const [reported, setReported] = useState<Record<string, CardSlice[]>>({});
  const onSlices = useCallback((id: string, slices: CardSlice[]) => {
    setReported((current) => {
      if (sameSlices(current[id], slices)) return current;
      return { ...current, [id]: slices };
    });
  }, []);

  const card = CARD_SIZES[appearance.size];
  const box = paperBox(paperId, orientation);
  const grid = fitGrid(card, box);
  const cards: Array<{ item: T; slice: CardSlice; part: number; parts: number }> = [];
  for (const item of items) {
    const key = keyOf(item);
    const html = htmlFor(item);
    const slices = reported[key] ?? [{ bodyHtml: html.bodyHtml, extraHtml: html.extraHtml }];
    slices.forEach((slice, index) => {
      cards.push({ item, slice, part: index + 1, parts: slices.length });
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
      {items.map((item) => {
        const key = keyOf(item);
        const html = htmlFor(item);
        return (
          <CardFaces
            key={key}
            bodyHtml={html.bodyHtml}
            extraHtml={html.extraHtml}
            appearance={appearance}
          >
            {(slices) => <SliceReport id={key} slices={slices} onSlices={onSlices} />}
          </CardFaces>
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
            cutMarks={cutMarks}
            showNote={!duplex && last && items.length > 0}
            showPriceSources={showPriceSources}
            showScrollSources={showScrollSources}
            keyOf={keyOf}
            renderCard={renderCard}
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
            cutMarks={cutMarks}
            showNote={last && items.length > 0}
            showPriceSources={showPriceSources}
            showScrollSources={showScrollSources}
            keyOf={keyOf}
            renderCard={renderCard}
          />,
        );
        return sheets;
      })}
    </div>
  );
}

function CardPrintPage<T, A extends DeckAppearance>({
  items,
  appearance,
  face,
  style,
  cutMarks,
  showNote,
  showPriceSources = false,
  showScrollSources = false,
  keyOf,
  renderCard,
}: {
  items: Array<{ item: T; slice: CardSlice; part: number; parts: number } | null>;
  appearance: A;
  face: "front" | "back";
  style: CSSProperties;
  cutMarks: boolean;
  showNote: boolean;
  showPriceSources?: boolean;
  showScrollSources?: boolean;
  keyOf: (item: T) => string;
  renderCard: (props: CardRenderProps<T, A>) => ReactNode;
}) {
  return (
    <section className="spell-print-page" data-face={face} style={style}>
      {items.map((entry, slot) => (
        <div
          key={entry ? `${keyOf(entry.item)}-${entry.part}` : `empty-${slot}`}
          className={cn(
            "spell-print-slot",
            !entry && "spell-print-slot-empty",
            entry && cutMarks && "spell-print-marks",
          )}
        >
          {entry
            ? renderCard({
                item: entry.item,
                appearance,
                bodyHtml: face === "back" ? "" : entry.slice.bodyHtml,
                extraHtml: face === "back" ? "" : entry.slice.extraHtml,
                part: entry.part,
                parts: entry.parts,
                face,
              })
            : null}
        </div>
      ))}
      {showNote ? (
        <CardAttribution
          className="spell-print-note text-[#333]!"
          showPriceSources={showPriceSources}
          showScrollSources={showScrollSources}
        />
      ) : null}
    </section>
  );
}
