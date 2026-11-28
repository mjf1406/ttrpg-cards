import { useConvexMutation } from "@convex-dev/react-query";
import { useTranslation } from "react-i18next";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { toast } from "@/components/ui/toast-manager";
import { useOptimisticMutation } from "@/hooks/useOptimisticMutation";
import { messageFromError } from "@/lib/errors/convexError";

type RenameFileArgs = {
  fileId: Id<"files">;
  name: string;
};

export function useRenameFile() {
  const { t } = useTranslation("upload");
  const { t: tCommon } = useTranslation("common");
  const mutationFn = useConvexMutation(api.files.renameFile);

  return useOptimisticMutation({
    mutationFn: (args: RenameFileArgs) => mutationFn({ fileId: args.fileId, name: args.name }),
    queryKeys: () => [],
    onError: (error) => {
      toast.add({
        title: messageFromError(error, t("renameFailed"), tCommon("rateLimited")),
        type: "error",
      });
    },
  });
}
