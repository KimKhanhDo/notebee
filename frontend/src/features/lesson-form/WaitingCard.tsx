// While AI call 1 makes the notes: the bee, the heading under a yellow highlighter, what the notes
// are made from, and a honey pot rolling along a track. No steps or percentage: the app cannot know
// how far the AI has got. Cancel goes back to the form; only while the notes are being made, as once
// the lesson exists it is opening. With less motion everything stands still: the heading highlighted
// (lesson-form.css) and some honey on the track.
import honeyPot from "../../assets/honey-pot.png";
import honeybee from "../../assets/honeybee.png";
import { Button } from "../../components/Button";
import "./lesson-form.css";

export function WaitingCard({ what, onCancel }: { what: string; onCancel?: () => void }) {
  return (
    <section
      className="mx-auto mt-12 mb-0 max-w-[39rem] rounded-(--radius) bg-paper p-(--pad) text-center shadow-paper"
      role="status"
    >
      <img
        className="mx-auto mt-0 mb-1.5 block size-30 animate-bee-bob motion-reduce:animate-none"
        src={honeybee}
        alt=""
        width={120}
        height={120}
      />
      <h1 className="mt-0 mb-1.5 text-xl">
        <span className="add-lesson-wait__swipe animate-highlighter-swipe box-decoration-clone px-[9px] motion-reduce:animate-none">
          Making your notes...
        </span>
      </h1>
      <p className="mx-auto mt-0 mb-5.5 max-w-[46ch] text-ink-soft">
        This can take up to a minute. The lesson opens when the notes are ready.
      </p>
      {what && (
        <span className="mt-0 mb-5.5 inline-block max-w-full truncate rounded-pill bg-blue-tint px-3.5 py-1.5 text-[0.88rem] font-bold text-blue-ink">
          {what}
        </span>
      )}
      <div className="relative mx-auto my-0 h-10 max-w-75" aria-hidden="true">
        <span className="absolute right-0 bottom-1.5 left-0 h-2 overflow-hidden rounded-pill bg-blue-tint">
          <span className="block h-full w-[12%] animate-honey-fill rounded-[inherit] bg-[linear-gradient(90deg,var(--highlighter),var(--color-honey))] motion-reduce:w-[45%] motion-reduce:animate-none" />
        </span>
        <img
          className="absolute bottom-0 left-0 size-8.5 animate-honey-pot motion-reduce:left-[calc(45%-20px)] motion-reduce:animate-none"
          src={honeyPot}
          alt=""
          width={34}
          height={34}
        />
      </div>
      {onCancel && (
        <Button variant="quiet" size="small" className="mt-6" onClick={onCancel}>
          Cancel
        </Button>
      )}
    </section>
  );
}
