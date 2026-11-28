import { useConvexMutation } from "@convex-dev/react-query";
import { useTranslation } from "react-i18next";

import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { toast } from "@/components/ui/toast-manager";
import { fileBytesQueryKey } from "@/hooks/files/useFileBytes";
import { useOptimisticMutation } from "@/hooks/useOptimisticMutation";
import { messageFromError } from "@/lib/errors/convexError";

type DeleteFileArgs = {
  fileId: Id<"files">;
};

export function useDeleteFile() {
  const { t } = useTranslation("upload");
  const { t: tCommon } = useTranslation("common");
  const mutationFn = useConvexMutation(api.files.deleteFile);

  return useOptimisticMutation({
    mutationFn: (args: DeleteFileArgs) => mutationFn({ fileId: args.fileId }),
    queryKeys: (args) => [fileBytesQueryKey(args.fileId)],
    onError: (error) => {
      toast.add({
        title: messageFromError(error, t("deleteFailed"), tCommon("rateLimited")),
        type: "error",
      });
    },
  });
}
