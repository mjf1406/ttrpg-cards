import { APP_CONFIG } from "@/config/app";

/** Browser storage key scoped to the product slug (avoids clashes when multiple apps share an origin). */
export function appStorageKey(suffix: string): string {
  return `${APP_CONFIG.slug}-${suffix}`;
}

export const STORAGE_KEYS = {
  language: appStorageKey("language"),
  theme: appStorageKey("ui-theme"),
  spellWorkshop: appStorageKey("spell-workshop"),
  weaponWorkshop: appStorageKey("weapon-workshop"),
  classFeatureWorkshop: appStorageKey("class-feature-workshop"),
  classOptionWorkshop: appStorageKey("class-option-workshop"),
  monsterWorkshop: appStorageKey("monster-workshop"),
  featWorkshop: appStorageKey("feat-workshop"),
  spellBrowse: appStorageKey("spell-browse"),
  weaponBrowse: appStorageKey("weapon-browse"),
  classFeatureBrowse: appStorageKey("class-feature-browse"),
  classOptionBrowse: appStorageKey("class-option-browse"),
  monsterBrowse: appStorageKey("monster-browse"),
  featBrowse: appStorageKey("feat-browse"),
  printPaper: appStorageKey("print-paper"),
  selfHostUpdateDismissed: appStorageKey("self-host-update-dismissed"),
  /** sessionStorage: hide banner for this version until the tab session ends. */
  selfHostUpdateRemindLater: appStorageKey("self-host-update-remind-later"),
  /** sessionStorage: hide PWA reload banner until the tab session ends. */
  pwaUpdateLater: appStorageKey("pwa-update-later"),
} as const;
