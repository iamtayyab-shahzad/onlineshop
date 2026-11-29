/**
 * "Install App" state, shared by the header button, the install cards and the install dialog.
 *
 * Chrome / Samsung Internet / Edge (Android and computer) fire `beforeinstallprompt` once the site is
 * installable and the customer has used it for a moment (Chrome: a tap and about 30 seconds). This
 * module listens from the moment it loads (it is imported by the shop layout), keeps the event, and
 * the "Install App" button opens the browser's own install box with one tap.
 * iPhone has no such event: there the button opens the Share → Add to Home Screen guide.
 *
 * Success is only shown after the browser fires `appinstalled` (or the page runs as the installed app).
 */

type InstallEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/** What the install button can do on this device right now. */
export type InstallMode =
  | "hidden" // running as the app, known to be installed, a computer without an install offer, or the server
  | "prompt" // one tap opens the browser's install box
  | "ios" // iPhone / iPad: Share → Add to Home Screen guide
  | "waiting" // Android browser that can install, but has not offered it yet (Chrome waits for a moment of use)
  | "unsupported" // a browser that cannot install apps (in-app browsers like Facebook/Instagram, Firefox)
  | "installing" // the customer accepted; waiting for the browser to confirm
  | "installed"; // the browser confirmed the install

const DISMISS_KEY = "install-banner-dismissed-until";
const DISMISS_DAYS = 14;

let deferred: InstallEvent | null = null;
let accepted = false;
let confirmed = false;
let installedAlready = false;
let declined = false; // the customer closed the browser's install box without installing
let dialogOpen = false;
let dismissedUntil = 0;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

const isBrowser = typeof window !== "undefined";

const ua = isBrowser ? navigator.userAgent : "";
export const isIos = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && isBrowser && navigator.maxTouchPoints > 1);
const isAndroid = /Android/i.test(ua);
/** In-app browsers (Facebook, Instagram, other apps' web views) and Firefox cannot install web apps with a button. */
export const inAppBrowser = /FBAN|FBAV|FB_IAB|Instagram|Line\/|; wv\)/i.test(ua);
const isFirefox = /Firefox|FxiOS/i.test(ua);

function isStandalone(): boolean {
  if (!isBrowser) return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.matchMedia?.("(display-mode: minimal-ui)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

if (isBrowser) {
  try {
    dismissedUntil = Number(localStorage.getItem(DISMISS_KEY)) || 0;
  } catch {
    // Private mode or blocked storage: the card simply shows again.
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // keep it for our own button instead of the browser's mini bar
    deferred = e as InstallEvent;
    declined = false;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    confirmed = true;
    emit();
  });
  window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", emit);
  // Android Chrome can tell a page that its own app is installed (manifest "related_applications").
  const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<{ platform: string }[]> };
  nav
    .getInstalledRelatedApps?.()
    .then((apps) => {
      if (apps.some((a) => a.platform === "webapp")) {
        installedAlready = true;
        emit();
      }
    })
    .catch(() => {
      // not supported: rely on the other checks
    });
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getInstallMode(): InstallMode {
  if (confirmed) return "installed";
  if (isStandalone()) return "hidden";
  if (accepted) return "installing";
  if (deferred) return "prompt";
  if (installedAlready) return "hidden";
  if (isIos) return inAppBrowser ? "unsupported" : "ios";
  if (isAndroid) return inAppBrowser || isFirefox ? "unsupported" : "waiting";
  return "hidden"; // computers: Chrome/Edge show their own install icon in the address bar anyway
}

export const getServerInstallMode = (): InstallMode => "hidden";

/** True after the customer closed the browser's install box without installing. */
export const wasDeclined = () => declined;
export const getServerDeclined = () => false;

export const isDialogOpen = () => dialogOpen;
export const getServerDialogOpen = () => false;

export function closeInstallDialog() {
  dialogOpen = false;
  emit();
}

export const isDismissed = () => dismissedUntil > Date.now();
export const getServerDismissed = () => true;

/** "Not now" on the home-page card: hide that card for two weeks (the header button stays). */
export function dismissInstall() {
  dismissedUntil = Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000;
  try {
    localStorage.setItem(DISMISS_KEY, String(dismissedUntil));
  } catch {
    // ignore: hidden for this visit only
  }
  emit();
}

/**
 * What every "Install App" button does: when the browser has offered the install, open its install box
 * straight away (one tap); otherwise open our dialog (iPhone guide, "getting ready", or why it can't).
 * Must be called from the tap itself: browsers only show the install box in response to a tap.
 */
export function startInstall() {
  if (deferred) {
    void promptInstall();
    return;
  }
  dialogOpen = true;
  emit();
}

/** Shows the browser's own install box. Returns true if the customer accepted. */
export async function promptInstall(): Promise<boolean> {
  const e = deferred;
  if (!e) return false;
  deferred = null; // the event can only be used once
  try {
    await e.prompt();
    const { outcome } = await e.userChoice;
    if (outcome === "accepted") accepted = true; // "installing" until the browser fires appinstalled
    else declined = true;
    return outcome === "accepted";
  } catch {
    return false;
  } finally {
    emit();
  }
}
