// The state of S3's one <audio> element, shared by the card's player and the slim bar's button.
import { useCallback, useRef, useState, type AudioHTMLAttributes, type RefObject, type SyntheticEvent } from "react";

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
