/**
 * TEMPLATE: Single brand config — change these when cloning (`bun run post-clone`).
 * Neutral slug/tenant id are `vctr`; sample URLs below still use ClassClarus placeholders
 * until post-clone retargets them. Brand images: `public/brand/` (sun sample assets).
 * Favicon: `public/favicon.svg` (Lucide playing-cards fan, same mark as the logo).
 * `name` is never translated — i18n uses it via defaultVariables.appName.
 */
export const APP_CONFIG = {
  name: "TTRPG Cards",
  /** Storage keys (`${slug}-…` via src/lib/storageKeys.ts) and package-name check. */
  slug: "vctr",
  /** Appended after name in the document title (`Name | suffix`). */
  titleSuffix: "D&D 5e",
  /** Canonical app origin (printed join URLs, production deep links). */
  appUrl: "https://app.classclarus.com",
  marketingUrl: "https://www.classclarus.com",
  privacyUrl: "https://www.classclarus.com/privacy-policy",
  termsUrl: "https://www.classclarus.com/terms-and-conditions",
  cookieUrl: "https://www.classclarus.com/cookie-policy",
  changeLog: "https://changelog.mijofi.com/ttrpg-cards",
  roadMap: "https://changelog.mijofi.com/ttrpg-cards/board",
  github: "https://github.com/mjf1406/ttrpg-cards",
  /** Electron / desktop release landing page. Billing Free downloads use desktopDownloads.ts. */
  downloadUrl: "https://github.com/mjf1406/ttrpg-cards/releases/latest",
  /** Self-hosting docs (billing Free card). Change when cloning. */
  selfHostUrl: "https://github.com/mjf1406/ttrpg-cards/blob/master/docs/SELF_HOSTING.md",
  /** Tip / gift links (billing page; replace placeholders). */
  kofiUrl: "https://ko-fi.com/YOUR_PAGE",
  patreonUrl: "https://www.patreon.com/YOUR_PAGE",
  /** Product-level authz namespace — set before first real deploy; rematerialize if changed later. */
  authzTenantId: "vctr",
  /** Browser chrome — hex (meta theme-color is unreliable with oklch). */
  themeColors: {
    light: "#ffffff",
    /** Match `.dark --background` feel (oklch 0.145 ≈ #252525). */
    dark: "#252525",
  },
  /** Keep aligned with page background. */
  backgroundColors: {
    light: "#ffffff",
    dark: "#252525",
  },
  /**
   * Upload size limits and per-user storage quota.
   * Tunable without touching preset MIME lists — keep under Convex action return
   * limits (16 MiB) so private byte serving stays viable.
   */
  uploads: {
    quotaBytes: 100 * 1024 * 1024,
    maxSizeBytes: {
      images: 2 * 1024 * 1024,
      documents: 500 * 1024,
      audio: 5 * 1024 * 1024,
    },
  },
} as const;
