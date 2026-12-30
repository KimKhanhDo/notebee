import { Icon } from "../../components/Icon";

// Drawn before the word, but read after it.
const BUTTON =
  "relative -order-1 inline-grid size-5 flex-none cursor-pointer place-items-center rounded-[6px] border-0 bg-transparent text-blue transition-[background-color] after:absolute after:-inset-2 hover:bg-blue-tint active:bg-blue-tint [&_svg]:size-[15px]";

export function SpeakButton({ term }: { term: string }) {
  if (typeof speechSynthesis === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return null;
  function say() {
    const utterance = new SpeechSynthesisUtterance(term);
    utterance.lang = "en-GB";
    // Cancel only while speaking: some browsers drop a word spoken straight after cancel().
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  }
  return (
    <button type="button" className={BUTTON} aria-label={`Say ${term}`} onClick={say}>
      <Icon name="speaker" />
    </button>
  );
}
