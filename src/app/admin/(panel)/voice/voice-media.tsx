/** Every private file of a voice / photo order: the recording and up to 3 photos. */
export function orderFilePaths(v: { audio_path: string | null; photo_paths: string[] | null }): string[] {
  return [...(v.audio_path ? [v.audio_path] : []), ...(v.photo_paths ?? [])];
}

/** The customer's photos (tap to open full size) and voice message, from short-lived signed links. */
export function VoiceOrderMedia({
  audioPath,
  photoPaths,
  urlFor,
  className,
}: {
  audioPath: string | null;
  photoPaths: string[];
  urlFor: (path: string) => string | undefined;
  className?: string;
}) {
  const audio = audioPath ? urlFor(audioPath) : undefined;
  return (
    <div className={className}>
      {photoPaths.length > 0 && (
        <ul className="mb-3 grid grid-cols-3 gap-2 sm:max-w-md">
          {photoPaths.map((path, i) => {
            const src = urlFor(path);
            return (
              <li key={path}>
                {src ? (
                  <a href={src} target="_blank" rel="noopener noreferrer" title="Open full size">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Customer photo ${i + 1}`}
                      loading="lazy"
                      className="aspect-square w-full rounded-lg border bg-muted object-cover"
                    />
                  </a>
                ) : (
                  <span className="flex aspect-square items-center justify-center rounded-lg bg-muted p-2 text-center text-xs text-destructive">
                    Photo not found
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {audioPath &&
        (audio ? (
          <audio controls preload="none" src={audio} className="w-full" />
        ) : (
          <p className="text-sm text-destructive">Audio file not found.</p>
        ))}
    </div>
  );
}
