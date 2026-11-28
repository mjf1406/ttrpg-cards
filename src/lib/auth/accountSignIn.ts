import { isSelfHosted } from "@/lib/selfHosted";

/**
 * Electron and Docker self-host keep password sign-in.
 * The cloud site hides sign-in for now.
 */
export function isAccountSignInEnabled(): boolean {
  return isSelfHosted();
}

/** Where to send a user after sign-out, or when a protected page is closed. */
export function signedOutPath(): "/" | "/login" {
  return isAccountSignInEnabled() ? "/login" : "/";
}
