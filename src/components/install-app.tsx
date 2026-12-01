"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  CircleCheck,
  Download,
  EllipsisVertical,
  ExternalLink,
  LoaderCircle,
  Share,
  Smartphone,
  SquarePlus,
  X,
} from "lucide-react";
import {
  ANDROID_APK_URL,
  closeInstallDialog,
  dismissInstall,
  getInstallMode,
  getServerDeclined,
  getServerDialogOpen,
  getServerDismissed,
  getServerInstallMode,
  inAppBrowser,
  isIos,
  openedFromApp,
  runInstallChecks,
  type InstallCheck,
  isDialogOpen,
  isDismissed,
  startInstall,
  subscribe,
  wasDeclined,
} from "@/lib/install-prompt";

const useInstallMode = () => useSyncExternalStore(subscribe, getInstallMode, getServerInstallMode);
const useDeclined = () => useSyncExternalStore(subscribe, wasDeclined, getServerDeclined);

/** Small "Install App" button for the shop header. Hidden once the app is installed or running as the app. */
export function InstallButton() {
  const mode = useInstallMode();
  if (mode === "hidden" || mode === "installed") return null;
  const installing = mode === "installing";
  return (
    <button
      type="button"
      onClick={startInstall}
      disabled={installing}
      className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-sm font-bold text-primary shadow-sm active:opacity-80 disabled:opacity-70"
    >
      {installing ? (
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
      ) : (
        <Download className="size-4" aria-hidden />
      )}
      {installing ? "Installing…" : "Install App"}
    </button>
  );
}

type Place = "home" | "order" | "help";

const COPY: Record<Place, { title: string; text: string }> = {
  home: { title: "Get our app", text: "Free, one tap." },
  order: { title: "Order faster next time", text: "Install our app on your phone. Free, takes a few seconds." },
  help: { title: "Install our app", text: "Put the shop on your home screen, like any other app. Free." },
};

/** Bigger "Install App" card for the home, help and order-placed pages. Same button, same flow as the header. */
export function InstallApp({ place }: { place: Place }) {
  const mode = useInstallMode();
  const declined = useDeclined();
  const dismissed = useSyncExternalStore(subscribe, isDismissed, getServerDismissed);

  if (mode === "hidden") return null;
  if (place === "home" && dismissed && mode !== "installed" && mode !== "installing") return null;

  if (mode === "installed") {
    return (
      <div role="status" className="flex items-center gap-3 rounded-2xl bg-secondary p-4">
        <CircleCheck className="size-8 shrink-0 text-primary" aria-hidden />
        <p className="text-base">
          <strong>App installed.</strong> Find <strong>Online Karyana</strong> on your home screen.
        </p>
      </div>
    );
  }

  const { title, text } = COPY[place];
  const installing = mode === "installing";

  if (place === "home") {
    // Compact one-row card, so the home page shows products sooner.
    return (
      <section aria-label={title} className="flex flex-col gap-1">
        <div className="flex items-center gap-3 rounded-2xl border bg-card p-2.5 pl-3 shadow-sm">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Smartphone className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-base leading-tight font-bold">{title}</p>
            <p className="truncate text-sm text-muted-foreground">{text}</p>
          </div>
          <button
            type="button"
            onClick={startInstall}
            disabled={installing}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-sm font-bold text-primary-foreground active:opacity-80 disabled:opacity-70"
          >
            {installing ? (
              <LoaderCircle className="size-4 animate-spin" aria-hidden />
            ) : (
              <Download className="size-4" aria-hidden />
            )}
            {installing ? "Installing…" : "Install"}
          </button>
          {!installing && (
            <button
              type="button"
              onClick={dismissInstall}
              aria-label="Not now"
              className="-ml-1 flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-secondary"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>
        {declined && !installing && (
          <p className="text-center text-sm text-muted-foreground">Install cancelled. Tap Install whenever you like.</p>
        )}
      </section>
    );
  }

  return (
    <section aria-label={title} className="rounded-2xl border-2 border-primary bg-card p-4">
      <div className="flex items-center gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Smartphone className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-lg leading-tight font-bold">{title}</p>
          <p className="text-sm text-muted-foreground">{text}</p>
        </div>
      </div>
      <BigButton onClick={startInstall} disabled={installing}>
        {installing ? (
          <>
            <LoaderCircle className="size-5 animate-spin" aria-hidden /> Installing…
          </>
        ) : (
          <>
            <Download className="size-5" aria-hidden /> Install App
          </>
        )}
      </BigButton>
      {declined && !installing && (
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Install cancelled. Tap Install App whenever you like.
        </p>
      )}
    </section>
  );
}

/** Shows how long to keep waiting for the browser before offering the fallback. */
const WAIT_MS = 40_000;

/**
 * The one install dialog (mounted once in the shop layout). Opens when "Install App" is tapped and the
 * browser's own install box is not available yet: iPhone guide, "getting ready" on Android, or why this
 * browser can't install. When the browser becomes ready while it is open, it shows a one-tap Install button.
 */
export function InstallDialog() {
  const open = useSyncExternalStore(subscribe, isDialogOpen, getServerDialogOpen);
  const mode = useInstallMode();
  const declined = useDeclined();
  const ref = useRef<HTMLDialogElement>(null);
  const [waitedLong, setWaitedLong] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    if (!open || mode !== "waiting") return;
    const t = setTimeout(() => setWaitedLong(true), WAIT_MS);
    return () => clearTimeout(t);
  }, [open, mode]);

  return (
    <dialog
      ref={ref}
      onClose={() => {
        setWaitedLong(false);
        closeInstallDialog();
      }}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close(); // tap outside closes
      }}
      aria-labelledby="install-title"
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain rounded-2xl bg-card p-0 text-foreground shadow-xl backdrop:bg-black/50"
    >
      {open && (
        <div className="relative p-5">
          <button
            type="button"
            onClick={() => ref.current?.close()}
            aria-label="Close"
            className="absolute top-2 right-2 flex size-11 items-center justify-center rounded-full text-muted-foreground active:bg-secondary"
          >
            <X className="size-5" aria-hidden />
          </button>
          <DialogBody mode={mode} declined={declined} waitedLong={waitedLong} />
        </div>
      )}
    </dialog>
  );
}

function DialogBody({ mode, declined, waitedLong }: { mode: string; declined: boolean; waitedLong: boolean }) {
  switch (mode) {
    case "prompt":
      return (
        <>
          <Header icon={<Smartphone className="size-7" aria-hidden />} title="Your app is ready" />
          <p className="mt-2 text-center text-base">Tap the button, then tap Install in the box that opens.</p>
          <BigButton onClick={startInstall}>
            <Download className="size-5" aria-hidden /> Install now
          </BigButton>
        </>
      );
    case "installing":
      return (
        <>
          <Header icon={<LoaderCircle className="size-7 animate-spin" aria-hidden />} title="Installing…" />
          <p className="mt-2 text-center text-base">Your phone is adding the app. This takes a few seconds.</p>
        </>
      );
    case "installed":
      return (
        <>
          <Header icon={<CircleCheck className="size-7" aria-hidden />} title="App installed" />
          <p className="mt-2 text-center text-base">
            Find <strong>Online Karyana</strong> on your home screen and open it from there next time.
          </p>
        </>
      );
    case "ios":
      return <IosGuide />;
    case "apk":
      return <ApkGuide />;
    case "unsupported":
      return <OtherBrowser />;
    case "waiting":
      return (
        <>
          <Header icon={<LoaderCircle className="size-7 animate-spin" aria-hidden />} title="Getting the app ready…" />
          {openedFromApp() && (
            <p className="mt-2 rounded-lg bg-notice p-3 text-center text-sm text-notice-foreground">
              You opened this link from another app. Installing works best in Chrome itself: tap the three dots and
              choose “Open in Chrome”.
            </p>
          )}
          {declined && (
            <p className="mt-2 rounded-lg bg-secondary p-3 text-center text-sm">
              Install was cancelled. Your phone will offer it again in a moment.
            </p>
          )}
          <p className="mt-2 text-center text-base">
            Your phone lets you install the app after you have looked around the shop for a short moment. Keep this
            open: the <strong>Install</strong> button appears here by itself.
          </p>
          {waitedLong && (
            <div className="mt-4 rounded-lg bg-notice p-3 text-sm text-notice-foreground">
              <p className="font-semibold">Still waiting?</p>
              <p className="mt-1">
                The app may already be on your phone: look for <strong>Online Karyana</strong> on your home screen. If not,
                your browser can still install it from its menu: tap
                <Key>
                  <EllipsisVertical className="size-4" aria-label="three dots" />
                </Key>
                at the top right, then <Key>Install app</Key> or <Key>Add to Home screen</Key>.
              </p>
            </div>
          )}
          {waitedLong && <InstallChecks />}
        </>
      );
    default:
      return null;
  }
}

function IosGuide() {
  return (
    <>
      <Header icon={<Share className="size-7" aria-hidden />} title="Install on iPhone" />
      <p className="mt-2 text-center text-base font-semibold">Tap Share, then select Add to Home Screen.</p>
      <ol className="mt-4 flex flex-col gap-3">
        <Step n={1}>
          Tap the Share button
          <Key>
            <Share className="size-4 text-[#007aff]" aria-label="Share" />
          </Key>
          (in Safari it is at the bottom of the screen).
        </Step>
        <Step n={2}>
          Scroll down and tap
          <Key>
            <SquarePlus className="size-4" aria-hidden /> Add to Home Screen
          </Key>
        </Step>
        <Step n={3}>
          Tap <Key>Add</Key> at the top right. The shop icon appears on your home screen.
        </Step>
      </ol>
      <SafariBar />
      <p className="mt-3 text-center text-xs text-muted-foreground">
        Apple does not allow a one-tap install button on iPhone, so it takes these 3 taps.
      </p>
    </>
  );
}

/** A tiny drawing of Safari's bottom bar with the Share button highlighted. */
function SafariBar() {
  return (
    <div aria-hidden className="mt-4 rounded-xl border bg-secondary/60 p-2">
      <div className="flex items-center justify-around text-muted-foreground">
        <span className="text-xl leading-none">‹</span>
        <span className="text-xl leading-none">›</span>
        <span className="relative flex size-11 items-center justify-center rounded-full bg-white ring-4 ring-primary">
          <Share className="size-6 text-[#007aff]" />
          <span className="absolute -top-7 rounded bg-primary px-1.5 py-0.5 text-xs font-bold whitespace-nowrap text-primary-foreground">
            Tap here
          </span>
        </span>
        <span className="text-lg leading-none">▢</span>
        <span className="text-lg leading-none">⧉</span>
      </div>
    </div>
  );
}

/**
 * Android phones where Chrome never offers the install: download the Android app file (a wrapper that opens
 * this same website). Android shows a few safety messages for apps from outside Play Store, so each one is
 * drawn here with the button to tap.
 */
function ApkGuide() {
  const [started, setStarted] = useState(false);
  const file = ANDROID_APK_URL.split("/").pop() || "app.apk";
  return (
    <>
      <Header icon={<Smartphone className="size-7" aria-hidden />} title="Download our app" />
      <p className="mt-2 text-center text-base">
        Your phone can’t add the app from the browser, so download it here. Free, about 2 MB.
      </p>
      <a
        href={ANDROID_APK_URL}
        download
        onClick={() => setStarted(true)}
        className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary text-lg font-bold text-primary-foreground active:opacity-80"
      >
        <Download className="size-5" aria-hidden /> Download app
      </a>
      {started && (
        <p role="status" className="mt-2 rounded-lg bg-secondary p-3 text-center text-sm">
          Downloading… Follow the steps below.
        </p>
      )}

      <h3 className="mt-6 text-base font-bold">What you will see</h3>
      <p className="text-sm text-muted-foreground">
        Your phone shows a few safety messages for apps that don’t come from Play Store. This is normal: tap the
        green button each time.
      </p>
      <ol className="mt-3 flex flex-col gap-4">
        <Step n={1}>
          Chrome asks about the file. Tap <Key>Download anyway</Key>
          <PhoneMessage title="File might be harmful" text={`Do you want to download ${file} anyway?`} buttons={["Cancel", "Download anyway"]} tap="Download anyway" />
        </Step>
        <Step n={2}>
          When the download finishes, tap <Key>Open</Key> (or open it from <strong>Downloads</strong>).
          <PhoneMessage title={file} text="Download complete" buttons={["Open"]} tap="Open" />
        </Step>
        <Step n={3}>
          If your phone says it isn’t allowed to install apps from Chrome: tap <Key>Settings</Key>, switch on{" "}
          <strong>Allow from this source</strong>, then go back.
          <PhoneMessage
            title="Install unknown apps"
            text="For your security, your phone isn’t allowed to install unknown apps from this source."
            buttons={["Cancel", "Settings"]}
            tap="Settings"
          />
          <ToggleRow label="Allow from this source" />
        </Step>
        <Step n={4}>
          Tap <Key>Install</Key>
          <PhoneMessage title="Online Karyana" text="Do you want to install this app?" buttons={["Cancel", "Install"]} tap="Install" />
        </Step>
        <Step n={5}>
          If <strong>Google Play Protect</strong> shows a warning: tap <Key>More details</Key>, then{" "}
          <Key>Install anyway</Key>
          <PhoneMessage title="Google Play Protect" text="This app may be harmful." buttons={["OK", "More details"]} tap="More details" />
        </Step>
        <Step n={6}>
          Tap <Key>Open</Key>. <strong>Online Karyana</strong> is now on your home screen, like any other app.
        </Step>
      </ol>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Already have our app? Open <strong>Online Karyana</strong> from your home screen.
      </p>
    </>
  );
}

/** A small drawing of a phone's pop-up message, with the button to tap highlighted. */
function PhoneMessage({ title, text, buttons, tap }: { title: string; text?: string; buttons: string[]; tap: string }) {
  return (
    <div aria-hidden className="mt-2 rounded-xl border bg-white p-3 text-sm text-neutral-800 shadow-sm">
      <p className="font-semibold break-all">{title}</p>
      {text && <p className="mt-0.5 text-xs text-neutral-500">{text}</p>}
      <div className="mt-2 flex items-center justify-end gap-2">
        {buttons.map((b) =>
          b === tap ? (
            <span key={b} className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground ring-2 ring-primary ring-offset-2">
              {b}
            </span>
          ) : (
            <span key={b} className="px-2 py-1 text-xs font-semibold text-neutral-400">
              {b}
            </span>
          ),
        )}
      </div>
    </div>
  );
}

/** A small drawing of a settings switch turned on. */
function ToggleRow({ label }: { label: string }) {
  return (
    <div aria-hidden className="mt-2 flex items-center justify-between rounded-xl border bg-white p-3 text-sm text-neutral-800">
      <span className="font-semibold">{label}</span>
      <span className="flex h-6 w-11 items-center justify-end rounded-full bg-primary p-0.5 ring-2 ring-primary ring-offset-2">
        <span className="size-5 rounded-full bg-white" />
      </span>
    </div>
  );
}

/** In-app browsers (Facebook, Instagram, …) and Firefox can't install the app: send the customer to Chrome / Safari. */
function OtherBrowser() {
  const ios = isIos;
  const href = `intent://${location.host}${location.pathname}${location.search}#Intent;scheme=https;package=com.android.chrome;end`;
  return (
    <>
      <Header icon={<ExternalLink className="size-7" aria-hidden />} title={`Open in ${ios ? "Safari" : "Chrome"} first`} />
      <p className="mt-2 text-center text-base">
        {inAppBrowser ? "This app’s built-in browser" : "This browser"} can’t install apps. Open the shop in{" "}
        {ios ? "Safari" : "Chrome"}, then tap <strong>Install App</strong> again.
      </p>
      {ios ? (
        <p className="mt-3 rounded-lg bg-secondary p-3 text-sm">
          Tap the <Key>⋯</Key> or the compass button and choose <Key>Open in Safari</Key>.
        </p>
      ) : (
        <>
          <a
            href={href}
            className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary text-lg font-bold text-primary-foreground active:opacity-80"
          >
            <ExternalLink className="size-5" aria-hidden /> Open in Chrome
          </a>
          <p className="mt-3 text-center text-sm text-muted-foreground">
            If nothing happens, tap the three dots and choose “Open in Chrome”.
          </p>
        </>
      )}
    </>
  );
}

function Header({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex flex-col items-center gap-2 pt-2 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
        {icon}
      </span>
      <h2 id="install-title" className="text-xl font-bold">
        {title}
      </h2>
    </div>
  );
}

function BigButton({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary text-lg font-bold text-primary-foreground active:opacity-80 disabled:opacity-60"
    >
      {children}
    </button>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3 text-base">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary font-bold text-primary">
        {n}
      </span>
      <div className="min-w-0 flex-1 pt-1">{children}</div>
    </li>
  );
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <span className="mx-1 inline-flex items-center gap-1 rounded-md border bg-secondary px-1.5 py-0.5 align-middle font-semibold">
      {children}
    </span>
  );
}

/** "Check my phone": everything the page can see about why the browser hasn't offered the install. */
function InstallChecks() {
  const [checks, setChecks] = useState<InstallCheck[] | null>(null);
  const [copied, setCopied] = useState(false);

  async function run() {
    setChecks(await runInstallChecks());
  }

  async function copy() {
    if (!checks) return;
    const text = [...checks.map((c) => `${c.label}: ${c.value}`), navigator.userAgent].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  if (!checks) {
    return (
      <button
        type="button"
        onClick={run}
        className="mt-3 h-11 w-full rounded-xl border-2 border-primary text-base font-semibold text-primary active:bg-secondary"
      >
        Check my phone
      </button>
    );
  }
  return (
    <div className="mt-3 rounded-lg border p-3 text-sm">
      <ul className="flex flex-col gap-1">
        {checks.map((c) => (
          <li key={c.label} className="flex justify-between gap-3">
            <span className="text-muted-foreground">{c.label}</span>
            <span
              className={
                "text-right font-semibold " +
                (c.ok === false ? "text-destructive" : c.ok === true ? "text-primary" : "")
              }
            >
              {c.value}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={run} className="h-10 flex-1 rounded-lg bg-secondary font-semibold">
          Check again
        </button>
        <button type="button" onClick={copy} className="h-10 flex-1 rounded-lg bg-secondary font-semibold">
          {copied ? "Copied" : "Copy details"}
        </button>
      </div>
    </div>
  );
}
