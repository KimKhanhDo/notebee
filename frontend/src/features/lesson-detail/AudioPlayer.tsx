// S3's own audio player (screens.md, S3 "Layout"): play / pause, a bar to drag, the time. One
// <audio> element plays; the slim jump bar shows a second play / pause button for the same audio.
import { formatTime } from "./audio";
import { PlayButton } from "./PlayButton";
import type { AudioControl } from "./useAudio";

const TIME = "text-[0.9rem] font-bold whitespace-nowrap text-blue-ink tabular-nums";

export function AudioPlayer({ audio, src, title }: { audio: AudioControl; src: string; title: string }) {
  const known = Number.isFinite(audio.duration) && audio.duration > 0;
  const progress = known ? Math.min(100, (audio.time / audio.duration) * 100) : 0;
  return (
    <div className="flex items-center gap-4 max-sm:gap-2.5">
      {/* No captions file exists: the lesson's transcript is shown on the page instead. */}
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={audio.ref} src={src} preload="metadata" aria-label={`Audio: ${title}`} {...audio.events} />
      {audio.failed ? (
        <p className="m-0 text-[0.84rem] font-bold text-blue-ink">
          Could not load the audio.{" "}
          <a href={src} target="_blank" rel="noreferrer">
            Open the audio file
          </a>
        </p>
      ) : (
        <>
          <PlayButton audio={audio} title="audio" />
          {/* On a phone the time so far shows once, after the bar. */}
          <span className={`${TIME} max-sm:hidden`}>{formatTime(audio.time)}</span>
          <input
            type="range"
            className="m-0 audio-bar h-6 min-w-0 flex-1 cursor-pointer appearance-none bg-transparent focus-visible:shadow-none! disabled:cursor-default"
            aria-label="Position in the audio"
            aria-valuetext={`${formatTime(audio.time)} of ${formatTime(audio.duration)}`}
            min={0}
            max={known ? audio.duration : 0}
            step="any"
            value={known ? audio.time : 0}
            disabled={!known}
            style={{ "--progress": `${progress}%` }}
            onChange={(e) => audio.seek(Number(e.target.value))}
          />
          <span className={TIME}>{formatTime(audio.duration)}</span>
        </>
      )}
    </div>
  );
}
