export const CHECKOUT_PATH = "/checkout";

export function getLoginUrl(redirectTo: string = CHECKOUT_PATH) {
  return `/login?redirect=${encodeURIComponent(redirectTo)}`;
}
