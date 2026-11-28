import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { isAccountSignInEnabled, signedOutPath } from "./accountSignIn";

describe("isAccountSignInEnabled", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test("the cloud site has no sign-in", () => {
    vi.stubEnv("VITE_SELF_HOSTED", "");
    expect(isAccountSignInEnabled()).toBe(false);
    expect(signedOutPath()).toBe("/");
  });

  test("electron and self-host keep sign-in", () => {
    vi.stubEnv("VITE_SELF_HOSTED", "true");
    expect(isAccountSignInEnabled()).toBe(true);
    expect(signedOutPath()).toBe("/login");
  });
});
