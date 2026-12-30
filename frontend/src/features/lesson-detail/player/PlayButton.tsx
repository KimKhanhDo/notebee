import { Icon } from "../../../components/Icon";
import type { AudioControl } from "./useAudio";

const BUTTON =
  "grid flex-none cursor-pointer place-items-center rounded-[50%] bg-blue text-on-blue transition-[background-color,scale] hover:not-disabled:bg-blue-hover active:scale-95 disabled:cursor-not-allowed disabled:opacity-50";
const SMALL = "size-[38px] [&_svg]:size-3.5";
const LARGE = "size-[48px] max-sm:size-[42px] [&_svg]:size-[18px]";

export function PlayButton({ audio, title, small = false }: { audio: AudioControl; title: string; small?: boolean }) {
  return (
    <button
      type="button"
      className={`${BUTTON} ${small ? SMALL : LARGE}`}
      aria-label={audio.playing ? `Pause ${title}` : `Play ${title}`}
      onClick={audio.toggle}
      disabled={audio.failed}
    >
      <Icon name={audio.playing ? "pause" : "play"} />
    </button>
  );
}
