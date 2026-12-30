import { youtubeEmbedUrl } from "../../../lib/youtube";
import type { Media } from "../../../types";

export type PlayerSource =
  { kind: "youtube"; src: string } | { kind: "audio"; src: string } | { kind: "link"; href: string };

export function playerSource(media: Media): PlayerSource {
  if (media.type === "AUDIO") return { kind: "audio", src: media.url };
  const src = youtubeEmbedUrl(media.url);
  return src ? { kind: "youtube", src } : { kind: "link", href: media.url };
}
