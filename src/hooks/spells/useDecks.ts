import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { useTranslation } from "react-i18next";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { toast } from "@/components/ui/toast-manager";
import { useAuthedQuery } from "@/hooks/useAuthedQuery";
import { useOptimisticMutation } from "@/hooks/useOptimisticMutation";
import { messageFromError } from "@/lib/errors/convexError";
import type { CardKind } from "@/lib/cards/kind";
import { FIVE_MINUTES } from "@/lib/queryCache";

export type DeckSummary = {
  _id: Id<"decks">;
  name: string;
  kind: CardKind;
  cardCount: number;
  updatedAt: number;
};

export function decksListQueryKey() {
  return convexQuery(api.decks.list, {}).queryKey;
}

export function deckQueryKey(deckId: Id<"decks">) {
  return convexQuery(api.decks.get, { deckId }).queryKey;
}

export function useDecks(enabled: boolean) {
  return useAuthedQuery(api.decks.list, enabled ? {} : "skip", { gcTime: FIVE_MINUTES });
}

export function useDeck(deckId: Id<"decks"> | null, enabled: boolean) {
  return useAuthedQuery(api.decks.get, enabled && deckId ? { deckId } : "skip", {
    gcTime: FIVE_MINUTES,
  });
}

type SaveDeckArgs = {
  deckId?: Id<"decks">;
  name: string;
  kind: CardKind;
  spellKeys: string[];
  customs: unknown[];
  appearanceJson: string;
};

export function useSaveDeck() {
  const { t } = useTranslation("spells");
  const { t: tCommon } = useTranslation("common");
  const mutationFn = useConvexMutation(api.decks.save);

  return useOptimisticMutation({
    mutationFn: (args: SaveDeckArgs) => mutationFn(args),
    queryKeys: () => [decksListQueryKey()],
    applyOptimisticUpdate: (queryClient, args) => {
      queryClient.setQueryData<DeckSummary[]>(decksListQueryKey(), (old) => {
        const now = Date.now();
        const summary: DeckSummary = {
          _id: (args.deckId ?? `optimistic-${args.name}`) as Id<"decks">,
          name: args.name,
          kind: args.kind,
          cardCount: args.spellKeys.length,
          updatedAt: now,
        };
        if (!old) return [summary];
        if (args.deckId) {
          return old.map((deck) => (deck._id === args.deckId ? summary : deck));
        }
        return [summary, ...old];
      });
    },
    onError: (error) => {
      toast.add({
        title: messageFromError(error, t("accountSaveFailed"), tCommon("rateLimited")),
        type: "error",
      });
    },
  });
}

export function useRenameDeck() {
  const { t } = useTranslation("spells");
  const { t: tCommon } = useTranslation("common");
  const mutationFn = useConvexMutation(api.decks.rename);

  return useOptimisticMutation({
    mutationFn: (args: { deckId: Id<"decks">; name: string }) => mutationFn(args),
    queryKeys: (args) => [decksListQueryKey(), deckQueryKey(args.deckId)],
    applyOptimisticUpdate: (queryClient, args) => {
      queryClient.setQueryData<DeckSummary[]>(decksListQueryKey(), (old) =>
        old?.map((deck) => (deck._id === args.deckId ? { ...deck, name: args.name } : deck)),
      );
    },
    onError: (error) => {
      toast.add({
        title: messageFromError(error, t("accountSaveFailed"), tCommon("rateLimited")),
        type: "error",
      });
    },
  });
}

export function useDeleteDeck() {
  const { t } = useTranslation("spells");
  const { t: tCommon } = useTranslation("common");
  const mutationFn = useConvexMutation(api.decks.remove);

  return useOptimisticMutation({
    mutationFn: (args: { deckId: Id<"decks"> }) => mutationFn(args),
    queryKeys: (args) => [decksListQueryKey(), deckQueryKey(args.deckId)],
    applyOptimisticUpdate: (queryClient, args) => {
      queryClient.setQueryData<DeckSummary[]>(decksListQueryKey(), (old) =>
        old?.filter((deck) => deck._id !== args.deckId),
      );
    },
    onError: (error) => {
      toast.add({
        title: messageFromError(error, t("accountSaveFailed"), tCommon("rateLimited")),
        type: "error",
      });
    },
  });
}
