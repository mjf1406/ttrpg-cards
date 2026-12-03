import { useNavigate } from "@tanstack/react-router";
import { useConvexAuth } from "@convex-dev/auth/react";
import {
  BookmarkIcon,
  CircleQuestionMarkIcon,
  CropIcon,
  DownloadIcon,
  Layers2Icon,
  MoveIcon,
  PrinterIcon,
  SaveIcon,
  Settings2Icon,
  SquareDashedIcon,
  SquareIcon,
  SquareUserIcon,
} from "lucide-react";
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
  type RefObject,
  type SetStateAction,
} from "react";
import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { AppFooter } from "@/components/navigation/AppFooter";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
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
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast-manager";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CardAttribution } from "@/features/cards/CardAttribution";
import { CardFaces } from "@/features/cards/CardFaces";
import { DeckGrid, type DeckGridHandle } from "@/features/cards/DeckGrid";
import { CardSizeOption } from "@/features/cards/CardSizeOption";
import { EdgeSheet } from "@/features/cards/EdgeSheet";
import { choiceLabel, useToolbarLayout, type ToolbarChoice } from "@/features/cards/toolbarChoices";
import {
  CardShapeIcon,
  ColorModeIcon,
  FontGlyphIcon,
  FontSizeIcon,
  OrientationIcon,
  OverflowModeIcon,
  PaperShapeIcon,
} from "@/features/cards/toolbarIcons";
import {
  IconAction,
  IconValueMenu,
  ToolbarMoreButton,
  ToolbarOverflow,
  ValueMenu,
} from "@/features/cards/toolbarMenus";
import { DeckList, NameDialog, SortMenu } from "@/features/cards/workshopParts";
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
import { buildCalibrationPdf } from "@/lib/cards/calibrationPdf";
import {
  clampBackOffsetMm,
  fillPage,
  fitGrid,
  isPaperId,
  mirrorPage,
  paginate,
  paperBox,
  PAPER_IDS,
  printPageRule,
  readPrintPaper,
  resolveOrientation,
  writePrintPaper,
  type BackOffsetMm,
  type PaperId,
} from "@/lib/cards/print";
import { captureNodePng } from "@/lib/cards/captureSheet";
import {
  cardFileName,
  downloadBlob,
  pageFileName,
  pdfFileName,
  zipBlob,
  zipFileName,
  zipPngs,
  type ExportKind,
} from "@/lib/cards/exportFiles";
import {
  buildPrintPdf,
  capturePrintSheets,
  pdfBlob,
  printPdfInFrame,
  waitForPrintCards,
} from "@/lib/cards/printPdf";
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

function isWideWindow(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(min-width: 64rem)").matches;
}

function OffsetNumber({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: number;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = (raw: string) => {
    if (raw.trim() === "" || raw === "-" || raw.endsWith(".")) return;
    const next = Number(raw);
    if (!Number.isFinite(next)) return;
    onCommit(clampBackOffsetMm(next));
  };

  return (
    <label className="grid gap-1">
      <span className="text-muted-foreground">{label}</span>
      <Input
        type="number"
        inputMode="decimal"
        step={0.5}
        min={-15}
        max={15}
        value={draft}
        onChange={(event) => {
          const raw = event.target.value;
          setDraft(raw);
          commit(raw);
        }}
        onBlur={() => {
          const next = clampBackOffsetMm(Number(draft));
          onCommit(next);
          setDraft(String(next));
        }}
      />
    </label>
  );
}

function BackOffsetMenu({
  mode,
  offset,
  onChange,
  onPrintTest,
}: {
  mode: "full" | "icon";
  offset: BackOffsetMm;
  onChange: (next: BackOffsetMm) => void;
  onPrintTest: () => void;
}) {
  const { t } = useTranslation("cards");
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size={mode === "icon" ? "icon" : undefined}
            className="shrink-0"
            aria-label={t("backOffset")}
          />
        }
      >
        {mode === "icon" ? <MoveIcon /> : t("backOffset")}
      </PopoverTrigger>
      <PopoverContent className="w-72 gap-3 text-left">
        <div className="grid grid-cols-2 gap-2">
          <OffsetNumber
            label={t("backOffsetRight")}
            value={offset.x}
            onCommit={(x) => onChange({ ...offset, x })}
          />
          <OffsetNumber
            label={t("backOffsetDown")}
            value={offset.y}
            onCommit={(y) => onChange({ ...offset, y })}
          />
        </div>
        <PopoverDescription className="text-popover-foreground">
          {t("backOffsetHint")}
        </PopoverDescription>
        <Button type="button" variant="outline" onClick={onPrintTest}>
          {t("printTestSheet")}
        </Button>
      </PopoverContent>
    </Popover>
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
  toolbarChoices,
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
  toolbarChoices?: (appearance: A, onChange: (appearance: A) => void) => ToolbarChoice[];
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
  const printSheetRef = useRef<HTMLDivElement>(null);
  const deckGridRef = useRef<DeckGridHandle>(null);
  const exportBusy = useRef(false);
  const [printLive, setPrintLive] = useState(false);
  const [browserSheet, setBrowserSheet] = useState(false);
  const [deckSheet, setDeckSheet] = useState(false);
  const [wide, setWide] = useState(isWideWindow);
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
      setWide(media.matches);
      if (media.matches) {
        setDeckSheet(false);
        setBrowserSheet(false);
      }
    };
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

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
    const onBeforePrint = () => {
      flushSync(() => setPrintLive(true));
    };
    const onAfterPrint = () => {
      if (exportBusy.current) return;
      setPrintLive(false);
    };
    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);
    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
    };
  }, []);

  const update = (patch: Partial<WorkshopSnapshot<T, A>>) => {
    setSnapshot((current) => ({ ...current, ...patch }));
  };

  const setAppearance = (appearance: A) => {
    const backsChanged = appearance.back.enabled !== snapshot.appearance.back.enabled;
    update({ appearance });
    if (backsChanged) setPreviewFace(appearance.back.enabled ? "back" : "front");
  };

  const printBacks = snapshot.appearance.back.enabled;
  const printCard = CARD_SIZES[snapshot.appearance.size];
  const printOrientation = resolveOrientation(
    printCard,
    printPaper.paperId,
    printPaper.orientation,
  );
  const printGrid = fitGrid(printCard, paperBox(printPaper.paperId, printOrientation));
  const sheetText = printGrid.fits
    ? t("cardsPerSheet", { count: printGrid.cols * printGrid.rows })
    : t("paperTooSmall");
  const cardChoices: ToolbarChoice[] = [
    {
      id: "size",
      label: t("cardSize"),
      value: snapshot.appearance.size,
      onChange: (next) => {
        if (!isCardSize(next)) return;
        setAppearance({ ...snapshot.appearance, size: next });
      },
      options: CARD_SIZE_IDS.map((id) => ({
        value: id,
        label: t(`size_${id}`),
        icon: <CardShapeIcon id={id} />,
        content: <CardSizeOption id={id} align="start" />,
      })),
    },
    {
      id: "font",
      label: t("cardFont"),
      value: snapshot.appearance.font,
      description: t("cardFontHint"),
      buttonStyle: { fontFamily: CARD_FONT_STACK[snapshot.appearance.font] },
      onChange: (next) => {
        if (!isCardFont(next)) return;
        setAppearance({ ...snapshot.appearance, font: next });
      },
      options: CARD_FONTS.map((id) => ({
        value: id,
        label: t(`font_${id}`),
        icon: <FontGlyphIcon font={id} />,
        content: <span style={{ fontFamily: CARD_FONT_STACK[id] }}>{t(`font_${id}`)}</span>,
      })),
    },
    {
      id: "fontSize",
      label: t("fontSize"),
      value: snapshot.appearance.fontSize,
      description: t("fontPresetResets"),
      onChange: (next) => {
        if (!isFontSize(next)) return;
        setAppearance(applyFontSize(snapshot.appearance, next));
      },
      options: FONT_SIZE_IDS.map((id) => ({
        value: id,
        label: t(`font_${id}`),
        icon: <FontSizeIcon id={id} />,
      })),
    },
    {
      id: "overflow",
      label: overflowLabel,
      value: snapshot.appearance.overflow,
      description: t("overflowHint"),
      onChange: (next) => {
        if (!isOverflowMode(next)) return;
        setAppearance({ ...snapshot.appearance, overflow: next });
      },
      options: ["truncate", "split"].map((id) => ({
        value: id,
        label: t(id),
        icon: <OverflowModeIcon id={id} />,
      })),
    },
    {
      id: "colors",
      label: t("colors"),
      value: snapshot.appearance.colorMode,
      onChange: (next) => {
        if (!(colorModes as readonly string[]).includes(next)) return;
        setAppearance({ ...snapshot.appearance, colorMode: next });
      },
      options: colorModes.map((id) => ({
        value: id,
        label: colorModeLabel(id),
        icon: <ColorModeIcon mode={id} />,
      })),
    },
    ...(toolbarChoices?.(snapshot.appearance, setAppearance) ?? []),
  ];
  const paperChoice: ToolbarChoice = {
    id: "paper",
    label: t("paperSize"),
    value: printPaper.paperId,
    description: sheetText,
    descriptionClassName: printGrid.fits ? undefined : "text-destructive",
    onChange: (next) => {
      if (!isPaperId(next)) return;
      setPrintPaper((current) => ({ ...current, paperId: next }));
    },
    options: PAPER_IDS.map((id) => ({
      value: id,
      label: t(`paper_${id}`),
      icon: <PaperShapeIcon id={id} />,
    })),
  };
  const orientationChoice: ToolbarChoice = {
    id: "orientation",
    label: t("paperOrientation"),
    value: printPaper.orientation,
    onChange: (next) => {
      if (next !== "auto" && next !== "portrait" && next !== "landscape") return;
      setPrintPaper((current) => ({ ...current, orientation: next }));
    },
    options: [
      {
        value: "auto",
        label: t("paperOrientationAuto"),
        icon: <OrientationIcon orientation="auto" />,
      },
      {
        value: "portrait",
        label: t("paperPortrait"),
        icon: <OrientationIcon orientation="portrait" />,
      },
      {
        value: "landscape",
        label: t("paperLandscape"),
        icon: <OrientationIcon orientation="landscape" />,
      },
    ],
  };
  const previewChoice: ToolbarChoice = {
    id: "preview",
    label: t("previewFace"),
    value: previewFace,
    onChange: (next) => {
      if (next === "back" && !printBacks) return;
      if (next === "front" || next === "back") setPreviewFace(next);
    },
    options: [
      { value: "front", label: t("previewFronts"), icon: <SquareUserIcon /> },
      {
        value: "back",
        label: t("previewBacks"),
        icon: <SquareDashedIcon />,
        disabled: !printBacks,
      },
    ],
  };
  const backsChoice: ToolbarChoice = {
    id: "backs",
    label: t("previewBacks"),
    value: printBacks ? "on" : "off",
    description: t("duplexHintLong"),
    onChange: (next) => {
      setAppearance({
        ...snapshot.appearance,
        back: { ...snapshot.appearance.back, enabled: next === "on" },
      });
    },
    options: [
      { value: "on", label: t("on"), icon: <Layers2Icon /> },
      { value: "off", label: t("off"), icon: <SquareIcon /> },
    ],
  };
  const cutChoice: ToolbarChoice = {
    id: "cut",
    label: t("cutMarks"),
    value: printPaper.cutMarks ? "on" : "off",
    description: t("cutMarksHint"),
    onChange: (next) => {
      setPrintPaper((current) => ({ ...current, cutMarks: next === "on" }));
    },
    options: [
      { value: "on", label: t("on"), icon: <CropIcon /> },
      { value: "off", label: t("off"), icon: <SquareIcon /> },
    ],
  };
  const runCalibration = async () => {
    try {
      const bytes = await buildCalibrationPdf({
        paper: paperBox(printPaper.paperId, printOrientation),
        flip: snapshot.appearance.back.flip,
      });
      const blob = pdfBlob(bytes);
      const opened = await printPdfInFrame(blob);
      if (!opened) downloadBlob(blob, "back-offset-test.pdf");
    } catch {
      toast.add({
        type: "error",
        title: t("printFailed"),
        timeout: 5000,
      });
    }
  };

  const toolbarSlotRef = useRef<HTMLDivElement>(null);
  const toolbarFullRef = useRef<HTMLDivElement>(null);
  const toolbarIconRef = useRef<HTMLDivElement>(null);
  const toolbarItems = [
    ...cardChoices.map((choice) => ({
      id: choice.id,
      end: false,
      full: <ValueMenu choice={choice} />,
      icon: <IconValueMenu choice={choice} />,
    })),
    {
      id: "save",
      end: false,
      full: (
        <Button
          type="button"
          variant="secondary"
          className="shrink-0"
          onClick={() => setSaveOpen(true)}
        >
          <SaveIcon data-icon="inline-start" />
          {t("saveBrowser")}
        </Button>
      ),
      icon: (
        <IconAction label={t("saveBrowser")} variant="secondary" onClick={() => setSaveOpen(true)}>
          <SaveIcon />
        </IconAction>
      ),
    },
    {
      id: "preview",
      end: false,
      full: (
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
      ),
      icon: <IconValueMenu choice={previewChoice} />,
    },
    {
      id: "backs",
      end: false,
      full: (
        <div className="flex items-center gap-1">
          <Label
            htmlFor="toolbar-print-backs"
            className="text-sm font-normal text-muted-foreground"
          >
            {t("previewBacks")}
          </Label>
          <Popover>
            <PopoverTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("printBacksHelpLabel")}
                />
              }
            >
              <CircleQuestionMarkIcon />
            </PopoverTrigger>
            <PopoverContent side="bottom" className="w-64 text-left">
              <PopoverDescription className="text-popover-foreground">
                {t("duplexHintLong")}
              </PopoverDescription>
            </PopoverContent>
          </Popover>
          <Switch
            id="toolbar-print-backs"
            className="ml-1"
            checked={printBacks}
            onCheckedChange={(enabled) =>
              setAppearance({
                ...snapshot.appearance,
                back: { ...snapshot.appearance.back, enabled },
              })
            }
          />
        </div>
      ),
      icon: <IconValueMenu choice={backsChoice} />,
    },
    {
      id: "paper",
      end: true,
      full: (
        <>
          <ValueMenu choice={paperChoice} />
          <p
            className={cn(
              "text-sm whitespace-nowrap",
              printGrid.fits ? "text-muted-foreground" : "text-destructive",
            )}
          >
            {sheetText}
          </p>
        </>
      ),
      icon: <IconValueMenu choice={paperChoice} />,
    },
    {
      id: "orientation",
      end: true,
      full: <ValueMenu choice={orientationChoice} />,
      icon: <IconValueMenu choice={orientationChoice} />,
    },
    ...(printBacks
      ? [
          {
            id: "backOffset",
            end: true,
            full: (
              <BackOffsetMenu
                mode="full"
                offset={printPaper.backOffsetMm}
                onChange={(backOffsetMm) =>
                  setPrintPaper((current) => ({ ...current, backOffsetMm }))
                }
                onPrintTest={() => void runCalibration()}
              />
            ),
            icon: (
              <BackOffsetMenu
                mode="icon"
                offset={printPaper.backOffsetMm}
                onChange={(backOffsetMm) =>
                  setPrintPaper((current) => ({ ...current, backOffsetMm }))
                }
                onPrintTest={() => void runCalibration()}
              />
            ),
          },
        ]
      : []),
    {
      id: "cut",
      end: true,
      full: (
        <div className="flex items-center gap-2">
          <Label htmlFor="toolbar-cut-marks" className="text-sm font-normal text-muted-foreground">
            {t("cutMarks")}
          </Label>
          <Switch
            id="toolbar-cut-marks"
            checked={printPaper.cutMarks}
            onCheckedChange={(cutMarks) => setPrintPaper((current) => ({ ...current, cutMarks }))}
          />
        </div>
      ),
      icon: <IconValueMenu choice={cutChoice} />,
    },
    {
      id: "presets",
      end: true,
      full: (
        <Button type="button" variant="outline" onClick={() => setPresetOpen(true)}>
          {t("presets")}
        </Button>
      ),
      icon: (
        <IconAction label={t("presets")} onClick={() => setPresetOpen(true)}>
          <BookmarkIcon />
        </IconAction>
      ),
    },
  ];
  const toolbarEndAt = toolbarItems.findIndex((item) => item.end);
  const toolbarLeading = toolbarEndAt === -1 ? toolbarItems : toolbarItems.slice(0, toolbarEndAt);
  const toolbarTrailing = toolbarEndAt === -1 ? [] : toolbarItems.slice(toolbarEndAt);
  const toolbarMeasureKey = [
    i18n.language,
    ...cardChoices.map(choiceLabel),
    choiceLabel(paperChoice),
    choiceLabel(orientationChoice),
    sheetText,
    t("saveBrowser"),
    t("previewBacks"),
    t("cutMarks"),
    t("presets"),
  ].join("\u0000");
  const toolbarLayout = useToolbarLayout(
    toolbarSlotRef,
    toolbarFullRef,
    toolbarIconRef,
    toolbarItems.length,
    toolbarMeasureKey,
  );
  const toolbarShown = toolbarItems.slice(0, toolbarLayout.visibleCount);
  const toolbarHidden = toolbarItems.slice(toolbarLayout.visibleCount);

  const runPrintPdf = async (mode: "print" | "download") => {
    if (exportBusy.current || deckItems.length === 0) return;
    exportBusy.current = true;
    const toastId = toast.add({
      type: "loading",
      title: t("printPreparing"),
      timeout: 0,
    });
    flushSync(() => setPrintLive(true));
    try {
      const sheet = printSheetRef.current;
      if (!sheet) throw new Error("No sheet");
      await waitForPrintCards(sheet);
      const sheets = await capturePrintSheets(sheet);
      if (sheets.every((page) => page.cards.length === 0)) throw new Error("No cards");
      const bytes = await buildPrintPdf({
        paper: paperBox(printPaper.paperId, printOrientation),
        grid: printGrid,
        card: CARD_SIZES[snapshot.appearance.size],
        sheets,
        cutMarks: printPaper.cutMarks,
        flip: snapshot.appearance.back.enabled ? snapshot.appearance.back.flip : null,
        backOffsetMm: printPaper.backOffsetMm,
      });
      const blob = pdfBlob(bytes);
      const fileName = pdfFileName(downloadName);
      toast.close(toastId);
      if (mode === "download") {
        downloadBlob(blob, fileName);
        return;
      }
      const opened = await printPdfInFrame(blob);
      if (!opened) downloadBlob(blob, fileName);
    } catch {
      toast.update(toastId, {
        type: "error",
        title: t("printFailed"),
        timeout: 5000,
      });
    } finally {
      exportBusy.current = false;
      setPrintLive(false);
    }
  };

  const exportImages = async (kind: ExportKind) => {
    if (exportBusy.current) return;
    exportBusy.current = true;
    const toastId = toast.add({
      type: "loading",
      title: t("exportPreparing"),
      timeout: 0,
    });
    flushSync(() => setPrintLive(true));
    const sheet = printSheetRef.current;
    try {
      if (!sheet) throw new Error("No images");
      const files: Array<{ name: string; bytes: Uint8Array }> = [];
      if (kind === "pages") {
        for (const page of sheet.querySelectorAll<HTMLElement>("[data-print-page]")) {
          const name = page.dataset.printPage;
          if (!name) continue;
          const blob = await captureNodePng(page);
          files.push({ name, bytes: new Uint8Array(await blob.arrayBuffer()) });
        }
      } else {
        for (const slot of sheet.querySelectorAll<HTMLElement>("[data-card-export]")) {
          const name = slot.dataset.cardExport;
          const card = slot.querySelector<HTMLElement>(".spell-card");
          if (!name || !card) continue;
          const blob = await captureNodePng(card);
          files.push({ name, bytes: new Uint8Array(await blob.arrayBuffer()) });
        }
      }
      if (files.length === 0) throw new Error("No images");
      const zipped = await zipPngs(files);
      downloadBlob(zipBlob(zipped), zipFileName(downloadName, kind));
      toast.close(toastId);
    } catch {
      toast.update(toastId, {
        type: "error",
        title: t("exportFailed"),
        timeout: 5000,
      });
    } finally {
      exportBusy.current = false;
      setPrintLive(false);
    }
  };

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
    deckGridRef.current?.scrollToKey(key);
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
    setPrintPaper((current) => ({
      ...preset.print,
      backOffsetMm: current.backOffsetMm,
    }));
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
      <div className="no-print relative flex w-full min-w-0 items-center gap-2 overflow-x-hidden border-b px-3 py-2">
        <div className="flex shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button type="button" variant="outline" size="icon" aria-label={t("libraryMenu")} />
              }
            >
              <Settings2Icon />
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
        <div ref={toolbarSlotRef} className="flex min-w-0 flex-1 items-center overflow-hidden">
          {toolbarLayout.mode === "full" ? (
            <div ref={toolbarFullRef} className="flex w-full min-w-0 items-center gap-2">
              {toolbarLeading.map((item) => (
                <div key={item.id} className="flex shrink-0 items-center gap-2">
                  {item.full}
                </div>
              ))}
              {toolbarTrailing.length > 0 ? (
                <div className="ml-auto flex shrink-0 items-center gap-2">
                  {toolbarTrailing.map((item) => (
                    <div key={item.id} className="flex shrink-0 items-center gap-2">
                      {item.full}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="flex min-w-0 items-center gap-2">
              {toolbarShown.map((item) => (
                <div key={item.id} className="shrink-0">
                  {item.icon}
                </div>
              ))}
              {toolbarHidden.length > 0 ? (
                <ToolbarOverflow label={t("moreTools")}>
                  {toolbarHidden.map((item) => (
                    <div key={item.id} className="shrink-0">
                      {item.icon}
                    </div>
                  ))}
                </ToolbarOverflow>
              ) : null}
            </div>
          )}
        </div>
        <div
          className="pointer-events-none invisible absolute top-0 left-0 -z-10 flex w-max flex-col gap-2"
          aria-hidden
          inert
        >
          {toolbarLayout.mode !== "full" ? (
            <div ref={toolbarFullRef} className="flex w-max items-center gap-2">
              {toolbarItems.map((item) => (
                <div key={item.id} className="flex shrink-0 items-center gap-2">
                  {item.full}
                </div>
              ))}
            </div>
          ) : null}
          <div ref={toolbarIconRef} className="flex w-max items-center gap-2">
            {toolbarItems.map((item) => (
              <div key={item.id} data-toolbar-measure="" className="shrink-0">
                {item.icon}
              </div>
            ))}
            <div data-toolbar-more-measure="" className="shrink-0">
              <ToolbarMoreButton label={t("moreTools")} />
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  type="button"
                  variant="default"
                  size="icon"
                  aria-label={t("print")}
                  onClick={() => void runPrintPdf("print")}
                  disabled={deckItems.length === 0}
                />
              }
            >
              <PrinterIcon />
            </TooltipTrigger>
            <TooltipContent>{t("printScaleHint")}</TooltipContent>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="default"
                  size="icon"
                  aria-label={t("downloadMenu")}
                  disabled={deckItems.length === 0}
                />
              }
            >
              <DownloadIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => void runPrintPdf("download")}>
                  {t("savePdf")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void exportImages("pages")}>
                  {t("downloadPages")}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => void exportImages("cards")}>
                  {t("downloadCards")}
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="relative min-h-0 flex-1 overflow-x-clip">
        <div className="no-print grid h-full min-h-0 lg:grid-cols-[26rem_minmax(0,1fr)_minmax(18rem,22rem)]">
          {wide ? <aside className="flex min-h-0 flex-col border-r p-3">{browser}</aside> : null}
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
              <DeckGrid
                ref={deckGridRef}
                items={deckItems}
                focusKey={focusKey}
                appearance={snapshot.appearance}
                previewFace={previewFace}
                keyOf={keyOf}
                htmlFor={htmlFor}
                renderCard={renderCard}
              />
            )}
            <CardAttribution
              className="text-xs text-muted-foreground"
              showPriceSources={kind === "weapon"}
              showScrollSources={scrollSourcesOn(kind, snapshot.appearance)}
            />
          </section>
          {wide ? (
            <aside className="flex min-h-0 flex-col border-l">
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
          ) : null}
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
              children: wide ? null : <div className="h-full min-h-0 p-3">{browser}</div>,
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
              children: wide ? null : (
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

      {printLive ? (
        <PrintDeck
          sheetRef={printSheetRef}
          items={deckItems}
          appearance={snapshot.appearance}
          paperId={printPaper.paperId}
          orientation={printOrientation}
          cutMarks={printPaper.cutMarks}
          keyOf={keyOf}
          nameOf={nameOf}
          htmlFor={htmlFor}
          renderCard={renderCard}
          showPriceSources={kind === "weapon"}
          showScrollSources={scrollSourcesOn(kind, snapshot.appearance)}
        />
      ) : null}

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

type PrintCard<T> = {
  item: T;
  slice: CardSlice;
  part: number;
  parts: number;
  fileIndex: number;
};

function PrintDeck<T, A extends DeckAppearance>({
  sheetRef,
  items,
  appearance,
  paperId,
  orientation,
  cutMarks,
  keyOf,
  nameOf,
  htmlFor,
  renderCard,
  showPriceSources = false,
  showScrollSources = false,
}: {
  sheetRef: RefObject<HTMLDivElement | null>;
  items: readonly T[];
  appearance: A;
  paperId: PaperId;
  orientation: "portrait" | "landscape";
  cutMarks: boolean;
  keyOf: (item: T) => string;
  nameOf: (item: T) => string;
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
  const cards: PrintCard<T>[] = [];
  for (const item of items) {
    const key = keyOf(item);
    const html = htmlFor(item);
    const slices = reported[key] ?? [{ bodyHtml: html.bodyHtml, extraHtml: html.extraHtml }];
    slices.forEach((slice, index) => {
      cards.push({
        item,
        slice,
        part: index + 1,
        parts: slices.length,
        fileIndex: cards.length + 1,
      });
    });
  }

  const duplex = appearance.back.enabled;
  const fronts = paginate(cards, grid.cols * grid.rows);
  const sheets: Array<{
    face: "front" | "back";
    items: Array<PrintCard<T> | null>;
    pageFile: string;
    showNote: boolean;
  }> = [];
  fronts.forEach((page, pageIndex) => {
    const last = pageIndex === fronts.length - 1;
    sheets.push({
      face: "front",
      items: fillPage(page, grid.cols, grid.rows),
      pageFile: pageFileName(sheets.length + 1, "front"),
      showNote: !duplex && last && items.length > 0,
    });
    if (!duplex) return;
    sheets.push({
      face: "back",
      items: mirrorPage(page, grid.cols, grid.rows, appearance.back.flip),
      pageFile: pageFileName(sheets.length + 1, "back"),
      showNote: last && items.length > 0,
    });
  });
  const pageName = printPageRule(paperId, orientation).name;
  const pageStyle: CSSProperties = {
    width: `calc(${grid.pageWidthIn}in - 1px)`,
    height: `calc(${grid.pageHeightIn}in - 1px)`,
    padding: `${grid.offsetYIn}in ${grid.offsetXIn}in`,
    columnGap: `${grid.gapIn}in`,
    rowGap: `${grid.gapIn}in`,
    gridTemplateColumns: `repeat(${grid.cols}, ${card.widthIn}in)`,
    gridAutoRows: `${card.heightIn}in`,
  };

  return (
    <div ref={sheetRef} className="spell-print-sheet" aria-hidden="true">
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
      {sheets.map((sheet) => (
        <CardPrintPage
          key={sheet.pageFile}
          items={sheet.items}
          appearance={appearance}
          face={sheet.face}
          pageFile={sheet.pageFile}
          pageName={pageName}
          style={pageStyle}
          cutMarks={cutMarks}
          showNote={sheet.showNote}
          showPriceSources={showPriceSources}
          showScrollSources={showScrollSources}
          keyOf={keyOf}
          nameOf={nameOf}
          renderCard={renderCard}
        />
      ))}
    </div>
  );
}

function CardPrintPage<T, A extends DeckAppearance>({
  items,
  appearance,
  face,
  pageFile,
  pageName,
  style,
  cutMarks,
  showNote,
  showPriceSources = false,
  showScrollSources = false,
  keyOf,
  nameOf,
  renderCard,
}: {
  items: Array<PrintCard<T> | null>;
  appearance: A;
  face: "front" | "back";
  pageFile: string;
  pageName: string;
  style: CSSProperties;
  cutMarks: boolean;
  showNote: boolean;
  showPriceSources?: boolean;
  showScrollSources?: boolean;
  keyOf: (item: T) => string;
  nameOf: (item: T) => string;
  renderCard: (props: CardRenderProps<T, A>) => ReactNode;
}) {
  return (
    <section
      className="spell-print-page"
      data-face={face}
      data-page={pageName}
      data-print-page={pageFile}
      style={style}
    >
      {items.map((entry, slot) => (
        <div
          key={entry ? `${keyOf(entry.item)}-${entry.part}-${face}` : `empty-${slot}`}
          className={cn(
            "spell-print-slot",
            !entry && "spell-print-slot-empty",
            entry && cutMarks && "spell-print-marks",
          )}
          data-card-export={
            entry
              ? cardFileName(entry.fileIndex, nameOf(entry.item), entry.part, entry.parts, face)
              : undefined
          }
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
