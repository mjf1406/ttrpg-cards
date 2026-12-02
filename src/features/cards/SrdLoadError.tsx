import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

export function SrdLoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation("common");

  return (
    <div className="flex min-h-[calc(100dvh-3.5rem)] w-full flex-col items-center justify-center gap-3 p-4">
      <p className="text-lg">{t("errorTitle")}</p>
      <Button type="button" onClick={onRetry}>
        {t("tryAgain")}
      </Button>
    </div>
  );
}
