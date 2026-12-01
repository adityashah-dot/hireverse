// Shared between lib/auth.ts (server) and the sign-in page (client); keep this file import-free.

/** Returned when someone tries a password on an account created via Google/GitHub. */
export const OAUTH_ONLY_ACCOUNT =
  "This account was created with Google or GitHub. Please sign in with that button, or use “Forgot password?” to set a password."
