/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as account from "../account.js";
import type * as adminUsers from "../adminUsers.js";
import type * as appConfig from "../appConfig.js";
import type * as auth from "../auth.js";
import type * as billing from "../billing.js";
import type * as billingActions from "../billingActions.js";
import type * as crons from "../crons.js";
import type * as customSpells from "../customSpells.js";
import type * as decks from "../decks.js";
import type * as feedback from "../feedback.js";
import type * as files from "../files.js";
import type * as filesInternal from "../filesInternal.js";
import type * as githubCloneSync from "../githubCloneSync.js";
import type * as http from "../http.js";
import type * as lib_accountDeletion from "../lib/accountDeletion.js";
import type * as lib_admin from "../lib/admin.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_avatarUrl from "../lib/avatarUrl.js";
import type * as lib_billingGuards from "../lib/billingGuards.js";
import type * as lib_customFunctions from "../lib/customFunctions.js";
import type * as lib_email from "../lib/email.js";
import type * as lib_entitlement from "../lib/entitlement.js";
import type * as lib_fileAccess from "../lib/fileAccess.js";
import type * as lib_filesCleanup from "../lib/filesCleanup.js";
import type * as lib_languages from "../lib/languages.js";
import type * as lib_polarEnv from "../lib/polarEnv.js";
import type * as lib_polarErrors from "../lib/polarErrors.js";
import type * as lib_polarSubscription from "../lib/polarSubscription.js";
import type * as lib_rateLimitActions from "../lib/rateLimitActions.js";
import type * as lib_rateLimiter from "../lib/rateLimiter.js";
import type * as lib_selfHosted from "../lib/selfHosted.js";
import type * as lib_uploadPresets from "../lib/uploadPresets.js";
import type * as lib_usageTracking from "../lib/usageTracking.js";
import type * as lib_userImage from "../lib/userImage.js";
import type * as lib_zipEntries from "../lib/zipEntries.js";
import type * as migrations from "../migrations.js";
import type * as polar from "../polar.js";
import type * as polarReconcile from "../polarReconcile.js";
import type * as usage from "../usage.js";
import type * as users from "../users.js";

import type { ApiFromModules, FilterApi, FunctionReference } from "convex/server";

declare const fullApi: ApiFromModules<{
  account: typeof account;
  adminUsers: typeof adminUsers;
  appConfig: typeof appConfig;
  auth: typeof auth;
  billing: typeof billing;
  billingActions: typeof billingActions;
  crons: typeof crons;
  customSpells: typeof customSpells;
  decks: typeof decks;
  feedback: typeof feedback;
  files: typeof files;
  filesInternal: typeof filesInternal;
  githubCloneSync: typeof githubCloneSync;
  http: typeof http;
  "lib/accountDeletion": typeof lib_accountDeletion;
  "lib/admin": typeof lib_admin;
  "lib/auth": typeof lib_auth;
  "lib/avatarUrl": typeof lib_avatarUrl;
  "lib/billingGuards": typeof lib_billingGuards;
  "lib/customFunctions": typeof lib_customFunctions;
  "lib/email": typeof lib_email;
  "lib/entitlement": typeof lib_entitlement;
  "lib/fileAccess": typeof lib_fileAccess;
  "lib/filesCleanup": typeof lib_filesCleanup;
  "lib/languages": typeof lib_languages;
  "lib/polarEnv": typeof lib_polarEnv;
  "lib/polarErrors": typeof lib_polarErrors;
  "lib/polarSubscription": typeof lib_polarSubscription;
  "lib/rateLimitActions": typeof lib_rateLimitActions;
  "lib/rateLimiter": typeof lib_rateLimiter;
  "lib/selfHosted": typeof lib_selfHosted;
  "lib/uploadPresets": typeof lib_uploadPresets;
  "lib/usageTracking": typeof lib_usageTracking;
  "lib/userImage": typeof lib_userImage;
  "lib/zipEntries": typeof lib_zipEntries;
  migrations: typeof migrations;
  polar: typeof polar;
  polarReconcile: typeof polarReconcile;
  usage: typeof usage;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<typeof fullApi, FunctionReference<any, "public">>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<typeof fullApi, FunctionReference<any, "internal">>;

export declare const components: {
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
  polar: import("@convex-dev/polar/_generated/component.js").ComponentApi<"polar">;
  migrations: import("@convex-dev/migrations/_generated/component.js").ComponentApi<"migrations">;
  usageByKind: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"usageByKind">;
  usageByDownloadOs: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"usageByDownloadOs">;
  githubClones: import("@convex-dev/aggregate/_generated/component.js").ComponentApi<"githubClones">;
};
