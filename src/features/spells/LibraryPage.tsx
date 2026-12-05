import { useConvexAuth } from "@convex-dev/auth/react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useEntitlement } from "@/hooks/billing/useEntitlement";
import {
  useDeck,
  useDecks,
  useDeleteDeck,
  useRenameDeck,
  type DeckSummary,
} from "@/hooks/spells/useDecks";
import { CARD_KIND_ROUTES, isCardKind, type CardKind } from "@/lib/cards/kind";
import { normalizeOptionAppearance } from "@/lib/classOptions/appearance";
import { readClassOptions } from "@/lib/classOptions/catalog";
import { readOptionWorkshop, writeOptionWorkshop } from "@/lib/classOptions/localStore";
import { normalizeFeatAppearance } from "@/lib/feats/appearance";
import { readFeats } from "@/lib/feats/catalog";
import { readFeatWorkshop, writeFeatWorkshop } from "@/lib/feats/localStore";
import { readClassFeatures } from "@/lib/classFeatures/catalog";
import { normalizeFeatureAppearance } from "@/lib/classFeatures/appearance";
import { readFeatureWorkshop, writeFeatureWorkshop } from "@/lib/classFeatures/localStore";
import { normalizeMonsterAppearance } from "@/lib/monsters/appearance";
import { readMonsters } from "@/lib/monsters/catalog";
import { readMonsterWorkshop, writeMonsterWorkshop } from "@/lib/monsters/localStore";
import { importSpellDocument } from "@/lib/spells/importSpells";
import { normalizeAppearance, readWorkshop, writeWorkshop } from "@/lib/spells/localStore";
import { spellKey, type Spell } from "@/lib/spells/types";
import { normalizeWeaponAppearance } from "@/lib/weapons/appearance";
import { readWeapons } from "@/lib/weapons/catalog";
import { readWeaponWorkshop, writeWeaponWorkshop } from "@/lib/weapons/localStore";
import { isAccountSignInEnabled } from "@/lib/auth/accountSignIn";
import { isSelfHosted } from "@/lib/selfHosted";
import type { Id } from "../../../convex/_generated/dataModel";

type LocalRow = {
  kind: CardKind;
  name: string;
  count: number;
};

function mergeCustoms(current: Spell[], incoming: Spell[]): Spell[] {
  const map = new Map(current.map((spell) => [spellKey(spell), spell]));
  for (const spell of incoming) map.set(spellKey(spell), spell);
  return [...map.values()];
}

function parseAppearance<T>(raw: string, fallback: T, normalize: (value: unknown) => T): T {
  try {
    return normalize(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

function localRows(): LocalRow[] {
  return [
    ...readWorkshop().lists.map((list) => ({
      kind: "spell" as const,
      name: list.name,
      count: list.keys.length,
    })),
    ...readWeaponWorkshop().lists.map((list) => ({
      kind: "weapon" as const,
      name: list.name,
      count: list.keys.length,
    })),
    ...readFeatureWorkshop().lists.map((list) => ({
      kind: "classFeature" as const,
      name: list.name,
      count: list.keys.length,
    })),
    ...readOptionWorkshop().lists.map((list) => ({
      kind: "classOption" as const,
      name: list.name,
      count: list.keys.length,
    })),
    ...readMonsterWorkshop().lists.map((list) => ({
      kind: "monster" as const,
      name: list.name,
      count: list.keys.length,
    })),
    ...readFeatWorkshop().lists.map((list) => ({
      kind: "feat" as const,
      name: list.name,
      count: list.keys.length,
    })),
  ];
}

export function LibraryPage() {
  const { t } = useTranslation("cards");
  const kindLabel: Record<CardKind, string> = {
    spell: t("kindSpell"),
    weapon: t("kindWeapon"),
    classFeature: t("kindClassFeature"),
    classOption: t("kindClassOption"),
    monster: t("kindMonster"),
    feat: t("kindFeat"),
  };
  const { t: tCommon } = useTranslation("common");
  const navigate = useNavigate();
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { entitlement, isPending: entitlementPending } = useEntitlement();
  const canUseAccount = isSelfHosted() || entitlement?.status === "active";
  const showAccountDecks = isAccountSignInEnabled() || isAuthenticated;
  const accountReady = isAuthenticated && canUseAccount && !entitlementPending;
  const decks = useDecks(accountReady);
  const [lists, setLists] = useState<LocalRow[]>(localRows);
  const [openingId, setOpeningId] = useState<Id<"decks"> | null>(null);
  const opened = useDeck(openingId, accountReady);
  const removeDeck = useDeleteDeck();
  const renameDeck = useRenameDeck();
  const [renameTarget, setRenameTarget] = useState<DeckSummary | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [renameInvalid, setRenameInvalid] = useState(false);

  useEffect(() => {
    if (!opened.data || !openingId) return;
    const kind = isCardKind(opened.data.kind) ? opened.data.kind : "spell";
    if (kind === "weapon") {
      const current = readWeaponWorkshop();
      const appearance = parseAppearance(
        opened.data.appearanceJson,
        current.appearance,
        normalizeWeaponAppearance,
      );
      writeWeaponWorkshop({
        ...current,
        keys: opened.data.spellKeys,
        customs: readWeapons(opened.data.customs),
        appearance,
      });
    } else if (kind === "classFeature") {
      const current = readFeatureWorkshop();
      const appearance = parseAppearance(
        opened.data.appearanceJson,
        current.appearance,
        normalizeFeatureAppearance,
      );
      writeFeatureWorkshop({
        ...current,
        keys: opened.data.spellKeys,
        customs: readClassFeatures(opened.data.customs),
        appearance,
      });
    } else if (kind === "classOption") {
      const current = readOptionWorkshop();
      const appearance = parseAppearance(
        opened.data.appearanceJson,
        current.appearance,
        normalizeOptionAppearance,
      );
      writeOptionWorkshop({
        ...current,
        keys: opened.data.spellKeys,
        customs: readClassOptions(opened.data.customs),
        appearance,
      });
    } else if (kind === "monster") {
      const current = readMonsterWorkshop();
      const appearance = parseAppearance(
        opened.data.appearanceJson,
        current.appearance,
        normalizeMonsterAppearance,
      );
      writeMonsterWorkshop({
        ...current,
        keys: opened.data.spellKeys,
        customs: readMonsters(opened.data.customs),
        appearance,
      });
    } else if (kind === "feat") {
      const current = readFeatWorkshop();
      const appearance = parseAppearance(
        opened.data.appearanceJson,
        current.appearance,
        normalizeFeatAppearance,
      );
      writeFeatWorkshop({
        ...current,
        keys: opened.data.spellKeys,
        customs: readFeats(opened.data.customs),
        appearance,
      });
    } else {
      const current = readWorkshop();
      const appearance = parseAppearance(
        opened.data.appearanceJson,
        current.appearance,
        normalizeAppearance,
      );
      writeWorkshop({
        ...current,
        keys: opened.data.spellKeys,
        customs: mergeCustoms(current.customs, importSpellDocument(opened.data.customs)),
        appearance,
      });
    }
    setOpeningId(null);
    void navigate({ to: CARD_KIND_ROUTES[kind] });
  }, [navigate, opened.data, openingId]);

  const openLocal = (row: LocalRow) => {
    if (row.kind === "weapon") {
      const current = readWeaponWorkshop();
      const list = current.lists.find((item) => item.name === row.name);
      if (!list) return;
      writeWeaponWorkshop({
        ...current,
        keys: list.keys,
        customs: list.customs,
        appearance: list.appearance,
      });
    } else if (row.kind === "classFeature") {
      const current = readFeatureWorkshop();
      const list = current.lists.find((item) => item.name === row.name);
      if (!list) return;
      writeFeatureWorkshop({
        ...current,
        keys: list.keys,
        customs: list.customs,
        appearance: list.appearance,
      });
    } else if (row.kind === "classOption") {
      const current = readOptionWorkshop();
      const list = current.lists.find((item) => item.name === row.name);
      if (!list) return;
      writeOptionWorkshop({
        ...current,
        keys: list.keys,
        customs: list.customs,
        appearance: list.appearance,
      });
    } else if (row.kind === "monster") {
      const current = readMonsterWorkshop();
      const list = current.lists.find((item) => item.name === row.name);
      if (!list) return;
      writeMonsterWorkshop({
        ...current,
        keys: list.keys,
        customs: list.customs,
        appearance: list.appearance,
      });
    } else if (row.kind === "feat") {
      const current = readFeatWorkshop();
      const list = current.lists.find((item) => item.name === row.name);
      if (!list) return;
      writeFeatWorkshop({
        ...current,
        keys: list.keys,
        customs: list.customs,
        appearance: list.appearance,
      });
    } else {
      const current = readWorkshop();
      const list = current.lists.find((item) => item.name === row.name);
      if (!list) return;
      writeWorkshop({
        ...current,
        keys: list.keys,
        customs: mergeCustoms(current.customs, list.customs),
        appearance: list.appearance,
      });
    }
    void navigate({ to: CARD_KIND_ROUTES[row.kind] });
  };

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("libraryTitle")}</h1>
        <p className="text-sm text-muted-foreground">{t("libraryIntro")}</p>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">{t("browserLists")}</h2>
        {lists.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{t("noLocalLists")}</EmptyTitle>
              <EmptyDescription>{t("keptInBrowser")}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="flex flex-col gap-2">
            {lists.map((list) => (
              <li
                key={`${list.kind}-${list.name}`}
                className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
              >
                <button type="button" className="text-left" onClick={() => openLocal(list)}>
                  <span className="block text-sm font-medium">{list.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {kindLabel[list.kind]} · {t("cardCount", { count: list.count })}
                  </span>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (list.kind === "weapon") {
                      const current = readWeaponWorkshop();
                      writeWeaponWorkshop({
                        ...current,
                        lists: current.lists.filter((item) => item.name !== list.name),
                      });
                    } else if (list.kind === "classFeature") {
                      const current = readFeatureWorkshop();
                      writeFeatureWorkshop({
                        ...current,
                        lists: current.lists.filter((item) => item.name !== list.name),
                      });
                    } else if (list.kind === "classOption") {
                      const current = readOptionWorkshop();
                      writeOptionWorkshop({
                        ...current,
                        lists: current.lists.filter((item) => item.name !== list.name),
                      });
                    } else if (list.kind === "monster") {
                      const current = readMonsterWorkshop();
                      writeMonsterWorkshop({
                        ...current,
                        lists: current.lists.filter((item) => item.name !== list.name),
                      });
                    } else if (list.kind === "feat") {
                      const current = readFeatWorkshop();
                      writeFeatWorkshop({
                        ...current,
                        lists: current.lists.filter((item) => item.name !== list.name),
                      });
                    } else {
                      const current = readWorkshop();
                      writeWorkshop({
                        ...current,
                        lists: current.lists.filter((item) => item.name !== list.name),
                      });
                    }
                    setLists(localRows());
                  }}
                >
                  {t("deleteList")}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showAccountDecks ? (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-medium">{t("accountDecks")}</h2>
          {isLoading || (isAuthenticated && entitlementPending && !isSelfHosted()) ? (
            <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>
          ) : null}
          {!isLoading && !isAuthenticated ? (
            <p className="text-sm">
              <Link to="/login" search={{ redirect: "/library" }} className="underline">
                {t("signInToSave")}
              </Link>
            </p>
          ) : null}
          {!isLoading && isAuthenticated && !canUseAccount && !entitlementPending ? (
            <p className="text-sm">
              <Link to="/billing" className="underline">
                {t("accountNeedsPlan")}
              </Link>
            </p>
          ) : null}
          {accountReady && decks.data && decks.data.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>{t("noAccountDecks")}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : null}
          {accountReady && decks.data && decks.data.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {decks.data.map((deck) => (
                <li
                  key={deck._id}
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                >
                  <button
                    type="button"
                    className="text-left"
                    onClick={() => setOpeningId(deck._id)}
                  >
                    <span className="block text-sm font-medium">{deck.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {kindLabel[deck.kind]} · {t("cardCount", { count: deck.cardCount })}
                    </span>
                  </button>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setRenameTarget(deck);
                        setRenameValue(deck.name);
                        setRenameInvalid(false);
                      }}
                    >
                      {t("rename")}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void removeDeck.mutateAsync({ deckId: deck._id })}
                    >
                      {t("deleteList")}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      <Dialog
        open={renameTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("rename")}</DialogTitle>
          </DialogHeader>
          <FieldGroup>
            <Field data-invalid={renameInvalid || undefined}>
              <FieldLabel>{t("listName")}</FieldLabel>
              <Input
                value={renameValue}
                aria-invalid={renameInvalid}
                onChange={(event) => {
                  setRenameValue(event.target.value);
                  setRenameInvalid(false);
                }}
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button
              type="button"
              onClick={() => {
                const target = renameTarget;
                const name = renameValue.trim();
                if (!target || !name) {
                  setRenameInvalid(true);
                  return;
                }
                setRenameTarget(null);
                void renameDeck.mutateAsync({ deckId: target._id, name }).catch(() => {
                  setRenameTarget(target);
                  setRenameValue(name);
                });
              }}
            >
              {t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
