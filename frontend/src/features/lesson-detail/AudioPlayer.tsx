// S3's own audio player (screens.md, S3 "Layout"): play / pause, a bar to drag, the time. One
// <audio> element plays; the slim jump bar shows a second play / pause button for the same audio.
import {
  useCallback,
  useRef,
  useState,
  type AudioHTMLAttributes,
  type CSSProperties,
  type RefObject,
  type SyntheticEvent,
} from "react";
import { Icon } from "../../components/Icon";
import { formatTime } from "./audio";

export interface AudioControl {
  ref: RefObject<HTMLAudioElement | null>;
  playing: boolean;
  time: number;
  duration: number;
  failed: boolean;
  toggle: () => void;
  seek: (seconds: number) => void;
  events: Pick<
    AudioHTMLAttributes<HTMLAudioElement>,
    "onPlay" | "onPause" | "onEnded" | "onTimeUpdate" | "onLoadedMetadata" | "onDurationChange" | "onError"
  >;
}

// One audio file's state. A new file (the owner changed the media link) starts afresh.
export function useAudio(src: string | undefined): AudioControl {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(Number.NaN);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(src);
  if (loaded !== src) {
    // Adjusting state while rendering, as React's docs advise for a changed prop.
    setLoaded(src);
    setPlaying(false);
    setTime(0);
    setDuration(Number.NaN);
    setFailed(false);
  }

  const toggle = useCallback(() => {
    const audio = ref.current;
    if (!audio) return;
    if (audio.paused) audio.play()?.catch(() => setPlaying(false));
    else audio.pause();
  }, []);

  const seek = useCallback((seconds: number) => {
    const audio = ref.current;
    if (!audio) return;
    audio.currentTime = seconds;
    setTime(seconds);
  }, []);

  const readDuration = (e: SyntheticEvent<HTMLAudioElement>) => setDuration(e.currentTarget.duration);

  return {
    ref,
    playing,
    time,
    duration,
    failed,
    toggle,
    seek,
    events: {
      onPlay: () => setPlaying(true),
      onPause: () => setPlaying(false),
      onEnded: () => setPlaying(false),
      onTimeUpdate: (e) => setTime(e.currentTarget.currentTime),
      onLoadedMetadata: readDuration,
      onDurationChange: readDuration,
      onError: () => {
        setFailed(true);
        setPlaying(false);
      },
    },
  };
}

export function PlayButton({ audio, title, small = false }: { audio: AudioControl; title: string; small?: boolean }) {
  return (
    <button
      type="button"
      className={small ? "play-button play-button--small" : "play-button"}
      aria-label={audio.playing ? `Pause ${title}` : `Play ${title}`}
      onClick={audio.toggle}
      disabled={audio.failed}
    >
      <Icon name={audio.playing ? "pause" : "play"} />
    </button>
  );
}

export function AudioPlayer({ audio, src, title }: { audio: AudioControl; src: string; title: string }) {
  const known = Number.isFinite(audio.duration) && audio.duration > 0;
  const progress = known ? Math.min(100, (audio.time / audio.duration) * 100) : 0;
  return (
    <div className="audio-player">
      {/* No captions file exists: the lesson's transcript is shown on the page instead. */}
      {/* oxlint-disable-next-line jsx-a11y/media-has-caption */}
      <audio ref={audio.ref} src={src} preload="metadata" aria-label={`Audio: ${title}`} {...audio.events} />
      {audio.failed ? (
        <p className="audio-player__failed">
          Could not load the audio.{" "}
          <a href={src} target="_blank" rel="noreferrer">
            Open the audio file
          </a>
        </p>
      ) : (
        <>
          <PlayButton audio={audio} title="audio" />
          <span className="audio-player__time">{formatTime(audio.time)}</span>
          <input
            type="range"
            className="audio-player__bar"
            aria-label="Position in the audio"
            aria-valuetext={`${formatTime(audio.time)} of ${formatTime(audio.duration)}`}
            min={0}
            max={known ? audio.duration : 0}
            step="any"
            value={known ? audio.time : 0}
            disabled={!known}
            style={{ "--progress": `${progress}%` } as CSSProperties}
            onChange={(e) => audio.seek(Number(e.target.value))}
          />
          <span className="audio-player__time">{formatTime(audio.duration)}</span>
        </>
      )}
    </div>
  );
}
