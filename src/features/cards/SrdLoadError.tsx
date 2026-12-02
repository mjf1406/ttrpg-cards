import { useEffect } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

export function SrdLoadError({ error, onRetry }: { error?: unknown; onRetry: () => void }) {
  const { t } = useTranslation("common");

  useEffect(() => {
    if (error) console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] w-full flex-col items-center justify-center gap-3 p-4">
      <p className="text-lg">{t("errorTitle")}</p>
      <Button type="button" onClick={onRetry}>
        {t("tryAgain")}
      </Button>
    </div>
  );
}
