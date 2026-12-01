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
 *
 * Some Android phones never get the offer (Chrome can't add home-screen icons there). When an Android app
 * file is configured (NEXT_PUBLIC_ANDROID_APK_URL) and Chrome hasn't offered the install after a short
 * wait, the button offers that app file instead ("apk"). Without the setting the fallback is switched off.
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
  | "apk" // Android browser that never offered the install: download the Android app file instead
  | "unsupported" // a browser that cannot install apps (in-app browsers like Facebook/Instagram, Firefox)
  | "installing" // the customer accepted; waiting for the browser to confirm
  | "installed"; // the browser confirmed the install

const DISMISS_KEY = "install-banner-dismissed-until";
const DISMISS_DAYS = 14;

/** Android app file offered when Chrome never offers the install, e.g. "/download/online-karyana.apk". Empty: off. */
export const ANDROID_APK_URL = process.env.NEXT_PUBLIC_ANDROID_APK_URL ?? "";
/** How long Chrome gets to offer its own install before the app file is offered instead. */
const APK_AFTER_MS = 15_000;
let offerTimedOut = false;

let deferred: InstallEvent | null = null;
let accepted = false;
let confirmed = false;
let installedAlready = false;
let declined = false; // the customer closed the browser's install box without installing
let dialogOpen = false;
let offerSeen = false; // the browser offered the install at least once on this visit
let relatedApps: "checking" | "installed" | "not-installed" | "unsupported" = "checking";
const loadedAt = Date.now();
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
    offerSeen = true;
    declined = false;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    confirmed = true;
    emit();
  });
  window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", emit);
  if (ANDROID_APK_URL && isAndroid && !inAppBrowser && !isFirefox) {
    setTimeout(() => {
      offerTimedOut = true;
      emit();
    }, APK_AFTER_MS);
  }
  // Android Chrome can tell a page that its own app is installed (manifest "related_applications").
  const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<{ platform: string }[]> };
  if (!nav.getInstalledRelatedApps) relatedApps = "unsupported";
  nav
    .getInstalledRelatedApps?.()
    .then((apps) => {
      relatedApps = apps.some((a) => a.platform === "webapp") ? "installed" : "not-installed";
      if (relatedApps === "installed") installedAlready = true;
      emit();
    })
    .catch(() => {
      relatedApps = "unsupported";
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
  if (isAndroid) {
    if (inAppBrowser || isFirefox) return "unsupported";
    // Once Chrome has offered the install on this visit it works on this phone: never switch to the app file.
    return offerTimedOut && !offerSeen ? "apk" : "waiting";
  }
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

/** Opened from inside another app (WhatsApp, Gmail, …)? Android tells the page through the referrer. */
export function openedFromApp(): string | null {
  if (!isBrowser) return null;
  const m = /^android-app:\/\/([^/]+)/.exec(document.referrer);
  return m && m[1] !== "com.android.chrome" ? m[1] : null;
}

export type InstallCheck = { label: string; value: string; ok: boolean | null };

/**
 * Plain checks shown under "Still waiting?", so the shop owner can see why a phone gets no install offer.
 * The browser never tells a website the reason itself, so this lists everything the page can see.
 */
export async function runInstallChecks(): Promise<InstallCheck[]> {
  const out: InstallCheck[] = [];
  const chrome = /Chrome\/(\d+)/.exec(ua);
  const samsung = /SamsungBrowser\/(\d+)/.exec(ua);
  const browser = samsung
    ? `Samsung Internet ${samsung[1]}`
    : /EdgA\//.test(ua)
      ? "Edge"
      : /OPR\//.test(ua)
        ? "Opera"
        : isFirefox
          ? "Firefox"
          : chrome
            ? `Chrome ${chrome[1]}`
            : "Unknown";
  out.push({ label: "Browser", value: browser, ok: !!(chrome || samsung) && !inAppBrowser && !isFirefox });
  out.push({ label: "Inside another app's browser", value: inAppBrowser ? "Yes" : "No", ok: !inAppBrowser });
  const app = openedFromApp();
  out.push({ label: "Opened from an app", value: app ?? "No", ok: app ? null : true });
  out.push({ label: "Secure (https)", value: window.isSecureContext ? "Yes" : "No", ok: window.isSecureContext });

  let manifestOk = false;
  try {
    const href = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.href;
    if (href) {
      const m = await fetch(href, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null));
      manifestOk = !!m?.name && Array.isArray(m.icons) && m.icons.length > 0;
    }
  } catch {
    manifestOk = false;
  }
  out.push({ label: "App details (manifest)", value: manifestOk ? "OK" : "Missing", ok: manifestOk });

  let sw = "Not supported";
  if ("serviceWorker" in navigator) {
    const reg = await navigator.serviceWorker.getRegistration().catch(() => undefined);
    sw = reg?.active ? "Active" : reg ? "Starting" : "Not registered";
  }
  out.push({ label: "Service worker", value: sw, ok: sw === "Active" });

  out.push({
    label: "Chrome says app installed",
    value: { checking: "Checking…", installed: "Yes", "not-installed": "No", unsupported: "Can't tell" }[relatedApps],
    ok: relatedApps === "installed" ? false : relatedApps === "not-installed" ? true : null,
  });
  out.push({ label: "Running as the app", value: isStandalone() ? "Yes" : "No", ok: null });
  out.push({ label: "Seconds on this page", value: String(Math.round((Date.now() - loadedAt) / 1000)), ok: null });
  out.push({ label: "Browser offered install", value: offerSeen ? "Yes" : "Not yet", ok: offerSeen });
  return out;
}
