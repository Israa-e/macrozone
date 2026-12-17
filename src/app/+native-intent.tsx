/**
 * Google / Apple sign-in in the browser comes back to the app through a `.../sso-callback` link. Clerk reads the result
 * itself, so the router must not try to open that link as a screen: stay where we are.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  if (path.includes('sso-callback')) return null;
  return path;
}
