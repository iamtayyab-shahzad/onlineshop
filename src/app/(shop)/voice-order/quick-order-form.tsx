"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Camera, ImagePlus, Mic, RotateCcw, Square, Trash2, X } from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { createQuickOrder } from "./actions";

const MAX_SECONDS = 180;
const MAX_PHOTOS = 3;

type Addr = { id: string; label: string; area: string; address_line: string; is_default: boolean };
type Photo = { key: string; blob: Blob; url: string; ext: "webp" | "jpg" | "png" };

function pickMime(): { mime: string; ext: string } {
  const options = [
    { mime: "audio/webm;codecs=opus", ext: "webm" },
    { mime: "audio/webm", ext: "webm" },
    { mime: "audio/mp4", ext: "m4a" },
    { mime: "audio/ogg;codecs=opus", ext: "ogg" },
  ];
  for (const o of options) if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(o.mime)) return o;
  return { mime: "", ext: "webm" };
}

/** Phone photos are big: make them at most 1600 px and save as WebP (or JPEG where WebP is not supported). */
async function shrinkPhoto(file: File): Promise<Pick<Photo, "blob" | "ext">> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    bmp = await createImageBitmap(file);
  }
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const encode = (type: string) =>
    new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), type, 0.8));
  const webp = await encode("image/webp");
  if (webp.type === "image/webp") return { blob: webp, ext: "webp" };
  return { blob: await encode("image/jpeg"), ext: "jpg" };
}

/** Microphone recording with a timer; up to 3 minutes. */
function useRecorder(onError: (msg: string) => void) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const fmt = useRef<{ mime: string; ext: string } | null>(null);
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);

  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
  useEffect(() => () => void (timer.current && clearInterval(timer.current)), []);

  function stop() {
    if (timer.current) clearInterval(timer.current);
    if (rec.current?.state === "recording") rec.current.stop();
  }

  async function start() {
    try {
      fmt.current ??= pickMime();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: BlobPart[] = [];
      const r = new MediaRecorder(stream, fmt.current.mime ? { mimeType: fmt.current.mime } : undefined);
      r.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setBlob(new Blob(chunks, { type: (r.mimeType || "audio/webm").split(";")[0] }));
        setRecording(false);
      };
      rec.current = r;
      r.start();
      setSeconds(0);
      setRecording(true);
      timer.current = setInterval(() => {
        setSeconds((s) => {
          if (s + 1 >= MAX_SECONDS) stop();
          return s + 1;
        });
      }, 1000);
    } catch {
      onError("Please allow the microphone to record. Or call us instead.");
    }
  }

  return { recording, seconds, blob, url, start, stop, clear: () => setBlob(null) };
}

/**
 * Order without typing: "voice" mode needs a recording (photos optional),
 * "photo" mode needs 1–3 photos of the items (a voice message optional).
 */
export function QuickOrderForm({
  mode,
  userId,
  addresses,
}: {
  mode: "voice" | "photo";
  userId: string;
  addresses: Addr[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [note, setNote] = useState("");
  const [addressId, setAddressId] = useState(addresses.find((a) => a.is_default)?.id ?? addresses[0]?.id ?? "");
  const voice = useRecorder(setError);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [adding, setAdding] = useState(false);
  const photosRef = useRef(photos);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);
  useEffect(() => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  async function addFiles(list: FileList | null) {
    if (!list?.length) return;
    setError(null);
    const room = MAX_PHOTOS - photos.length;
    const files = Array.from(list).filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return setError("Please choose a photo.");
    if (files.length > room) setError(`Only ${MAX_PHOTOS} photos can be sent. The first ${room} were added.`);
    setAdding(true);
    try {
      const added: Photo[] = [];
      for (const f of files.slice(0, room)) {
        const { blob, ext } = await shrinkPhoto(f);
        added.push({ key: crypto.randomUUID(), blob, ext, url: URL.createObjectURL(blob) });
      }
      setPhotos((p) => [...p, ...added].slice(0, MAX_PHOTOS));
    } catch {
      setError("Could not read that photo. Please try another one.");
    } finally {
      setAdding(false);
    }
  }

  function removePhoto(key: string) {
    setPhotos((list) => {
      const gone = list.find((p) => p.key === key);
      if (gone) URL.revokeObjectURL(gone.url);
      return list.filter((p) => p.key !== key);
    });
  }

  const ready = mode === "voice" ? !!voice.blob : photos.length > 0;

  async function send() {
    if (!ready || voice.recording) return;
    setSending(true);
    setError(null);
    try {
      const storage = createBrowserSupabase().storage.from("voice-orders");
      const photoPaths = await Promise.all(
        photos.map(async (p) => {
          const path = `${userId}/${crypto.randomUUID()}.${p.ext}`;
          const type = p.ext === "jpg" ? "image/jpeg" : `image/${p.ext}`;
          const { error: upErr } = await storage.upload(path, p.blob, { contentType: type });
          if (upErr) throw upErr;
          return path;
        }),
      );
      let audioPath: string | null = null;
      if (voice.blob) {
        const type = voice.blob.type || "audio/webm";
        const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        audioPath = `${userId}/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await storage.upload(audioPath, voice.blob, {
          contentType: ext === "m4a" ? "audio/mp4" : type,
        });
        if (upErr) throw upErr;
      }
      const res = await createQuickOrder({
        audioPath,
        durationSeconds: voice.seconds,
        photoPaths,
        addressId: addressId || null,
        note,
      });
      if (!res.ok) {
        setError(res.error ?? "Could not send.");
        return;
      }
      setSent(true);
    } catch {
      setError("Could not send. Please check your internet and try again.");
    } finally {
      setSending(false);
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl bg-secondary p-6 text-center">
        <p className="text-xl font-bold">Thank you! We got your {mode === "voice" ? "voice" : "photo"} order.</p>
        <p className="text-base">We will check it and call you to confirm the items and price.</p>
        <Link
          href="/"
          className="mt-2 flex h-12 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground"
        >
          Back to shop
        </Link>
      </div>
    );
  }

  const recorder = <RecorderPanel voice={voice} big={mode === "voice"} disabled={sending} />;
  const photoPanel = (
    <PhotoPanel
      photos={photos}
      big={mode === "photo"}
      adding={adding}
      disabled={sending}
      onAdd={addFiles}
      onRemove={removePhoto}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      {mode === "voice" ? (
        <>
          {recorder}
          {photoPanel}
        </>
      ) : (
        <>
          {photoPanel}
          {recorder}
        </>
      )}

      {addresses.length > 0 ? (
        <label className="flex flex-col gap-1 text-base font-semibold">
          Deliver to
          <select
            value={addressId}
            onChange={(e) => setAddressId(e.target.value)}
            className="h-12 rounded-xl border-2 bg-background px-3 text-base"
          >
            {addresses.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label} — {a.address_line}, {a.area}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p className="rounded-xl bg-muted p-3 text-base">
          No saved address yet.{" "}
          <Link
            href={`/account/addresses/new?next=/${mode === "voice" ? "voice-order" : "photo-order"}`}
            className="font-semibold text-primary"
          >
            Add your address
          </Link>{" "}
          or write it in the note.
        </p>
      )}

      <label className="flex flex-col gap-1 text-base font-semibold">
        Note (optional)
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={500}
          rows={2}
          placeholder={mode === "photo" ? "e.g. 2 of each, call me after 5 pm" : "e.g. call me after 5 pm"}
          className="rounded-xl border-2 bg-background p-3 text-base font-normal"
        />
      </label>

      {error && (
        <p role="alert" className="text-base font-medium text-destructive">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={send}
        disabled={!ready || sending || voice.recording || adding}
        className="h-14 rounded-xl bg-primary text-lg font-bold text-primary-foreground disabled:opacity-50"
      >
        {sending ? "Sending…" : mode === "voice" ? "Send voice order" : "Send photo order"}
      </button>
      {!ready && (
        <p className="-mt-2 text-center text-sm text-muted-foreground">
          {mode === "voice" ? "Record your list first." : "Add at least one photo first."}
        </p>
      )}
    </div>
  );
}

function RecorderPanel({
  voice,
  big,
  disabled,
}: {
  voice: ReturnType<typeof useRecorder>;
  big: boolean;
  disabled: boolean;
}) {
  const mmss = `${Math.floor(voice.seconds / 60)}:${String(voice.seconds % 60).padStart(2, "0")}`;
  const btn = big ? "size-32" : "size-16";
  const icon = big ? "size-12" : "size-7";
  return (
    <section
      aria-label={big ? "Voice message" : "Voice message (optional)"}
      className={cn("flex rounded-2xl border bg-card", big ? "flex-col items-center gap-3 p-6" : "flex-col gap-3 p-4")}
    >
      {!big && (
        <p className="text-base font-semibold">
          Add a voice message <span className="font-normal text-muted-foreground">(optional)</span>
        </p>
      )}
      <div className={cn("flex items-center gap-4", big && "flex-col gap-3")}>
        {voice.recording ? (
          <button
            type="button"
            onClick={voice.stop}
            className={cn("flex shrink-0 items-center justify-center rounded-full bg-destructive text-white shadow-lg", btn)}
            aria-label="Stop recording"
          >
            <Square className={icon} fill="currentColor" />
          </button>
        ) : (
          <button
            type="button"
            onClick={voice.start}
            disabled={disabled}
            className={cn(
              "flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg disabled:opacity-60",
              btn,
            )}
            aria-label={voice.blob ? "Record again" : "Start recording"}
          >
            {voice.blob ? <RotateCcw className={icon} /> : <Mic className={big ? "size-14" : "size-8"} />}
          </button>
        )}
        <p className={cn("font-semibold", big ? "text-center text-lg" : "text-base")} aria-live="polite">
          {voice.recording
            ? `Recording… ${mmss} (tap to stop)`
            : voice.blob
              ? "Listen below, or tap to record again"
              : big
                ? "Tap the microphone and say your items"
                : "Tap the microphone and speak"}
        </p>
      </div>
      {voice.recording && <p className="text-sm text-muted-foreground">Up to 3 minutes</p>}
      {voice.url && !voice.recording && (
        <div className="flex w-full items-center gap-2">
          <audio controls src={voice.url} className="min-w-0 flex-1" />
          {!big && (
            <button
              type="button"
              onClick={voice.clear}
              disabled={disabled}
              aria-label="Delete voice message"
              className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 text-destructive"
            >
              <Trash2 className="size-5" />
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function PhotoPanel({
  photos,
  big,
  adding,
  disabled,
  onAdd,
  onRemove,
}: {
  photos: Photo[];
  big: boolean;
  adding: boolean;
  disabled: boolean;
  onAdd: (files: FileList | null) => void;
  onRemove: (key: string) => void;
}) {
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const full = photos.length >= MAX_PHOTOS;
  const pick = (input: HTMLInputElement | null) => input?.click();

  return (
    <section aria-label="Photos" className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <p className="text-base font-semibold">
        {big ? (
          <>
            Photos of your items{" "}
            <span className="font-normal text-muted-foreground">
              ({photos.length}/{MAX_PHOTOS})
            </span>
          </>
        ) : (
          <>
            Add photos <span className="font-normal text-muted-foreground">(optional, up to {MAX_PHOTOS})</span>
          </>
        )}
      </p>

      {(photos.length > 0 || big) && (
        <ul className="grid grid-cols-3 gap-2">
          {photos.map((p, i) => (
            <li key={p.key} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.url}
                alt={`Photo ${i + 1}`}
                className="aspect-square w-full rounded-xl border bg-muted object-cover"
              />
              <button
                type="button"
                onClick={() => onRemove(p.key)}
                disabled={disabled}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute -top-2 -right-2 flex size-9 items-center justify-center rounded-full bg-destructive text-white shadow-md"
              >
                <X className="size-5" />
              </button>
            </li>
          ))}
          {big &&
            Array.from({ length: MAX_PHOTOS - photos.length }, (_, i) => (
              <li key={`empty-${i}`}>
                <button
                  type="button"
                  onClick={() => pick(camera.current)}
                  disabled={disabled || adding}
                  aria-label="Take a photo"
                  className="flex aspect-square w-full items-center justify-center rounded-xl border-2 border-dashed border-primary/40 bg-secondary/40 text-primary"
                >
                  <Camera className="size-8" aria-hidden />
                </button>
              </li>
            ))}
        </ul>
      )}

      {adding && <p className="text-sm text-muted-foreground">Adding photo…</p>}

      {!full && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => pick(camera.current)}
            disabled={disabled || adding}
            className="flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-2 text-base font-semibold text-primary-foreground disabled:opacity-60"
          >
            <Camera className="size-5" aria-hidden />
            Take photo
          </button>
          <button
            type="button"
            onClick={() => pick(gallery.current)}
            disabled={disabled || adding}
            className="flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-primary px-2 text-base font-semibold text-primary disabled:opacity-60"
          >
            <ImagePlus className="size-5" aria-hidden />
            From gallery
          </button>
        </div>
      )}
      {big && (
        <p className="text-sm text-muted-foreground">
          Take photos of the packets, or of your written list. Up to {MAX_PHOTOS} photos.
        </p>
      )}

      <input
        ref={camera}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          onAdd(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={gallery}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          onAdd(e.target.files);
          e.target.value = "";
        }}
      />
    </section>
  );
}
