// A YouTube video, or a link when the video cannot be embedded. Audio has its own player (AudioPlayer).
import { playerSource } from "../../lib/lesson";
import type { Media } from "../../types";

export function VideoPlayer({ media, title }: { media: Media; title: string }) {
  const source = playerSource(media);
  return (
    <div>
      {source.kind === "youtube" && (
        // A sandbox would stop the YouTube player, which needs its own scripts.
        // oxlint-disable-next-line react/iframe-missing-sandbox
        <iframe
          className="block aspect-[16/9] w-full rounded-[16px] border-0 bg-ink"
          src={source.src}
          title={`Video: ${title}`}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      )}
      {source.kind === "link" && (
        <a href={source.href} target="_blank" rel="noreferrer">
          Open the video
        </a>
      )}
    </div>
  );
}
