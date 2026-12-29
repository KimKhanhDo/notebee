// S3 edit mode boxes for the summary, grammar points and study tips (S3-4), on the Notes tab;
// "Done" saves them with the lesson info.
import { Icon } from "../../components/Icon";
import { BOX_LABEL, TextArea, TextInput } from "../../components/TextFields";
import type { GrammarPoint } from "../../types";
import { AddLine } from "./AddLine";
import { emptyGrammarPoint, type NotesDraft } from "./notes";
import { Button } from "../../components/Button";

interface Props {
  draft: NotesDraft;
  onChange: (draft: NotesDraft) => void;
}

const HEADING = "text-base font-black";
// The line between the Summary, the Grammar and the Study tips.
const DIVIDED = "border-t border-rule pt-[22px]";

export function SummaryField({ draft, onChange }: Props) {
  return (
    <label className={BOX_LABEL}>
      <span className={HEADING}>Summary</span>
      <TextArea
        lined
        rows={5}
        value={draft.summary}
        onChange={(e) => onChange({ ...draft, summary: e.target.value })}
      />
    </label>
  );
}

export function GrammarFields({ draft, onChange }: Props) {
  const setPoints = (grammar: GrammarPoint[]) => onChange({ ...draft, grammar });
  const setPoint = (i: number, changes: Partial<GrammarPoint>) =>
    setPoints(draft.grammar.map((g, j) => (j === i ? { ...g, ...changes } : g)));

  return (
    <fieldset className={`m-0 border-x-0 border-b-0 px-0 pb-0 ${DIVIDED}`}>
      {/* Floated legends sit inside their boxes, under the line, not on it; what follows clears them. */}
      <legend className={`float-left mx-0 mt-0 mb-3 w-full p-0 ${HEADING}`}>Grammar</legend>
      {draft.grammar.map((g, i) => (
        <fieldset
          key={i}
          className="relative clear-both mx-0 mt-3 mb-0 rounded-[16px] border-0 px-4 pt-3.5 pb-4 shadow-[inset_0_0_0_1.5px_var(--rule)]"
        >
          <legend className="float-left mb-3 p-0 font-hand text-[1.15rem] text-blue">Grammar point {i + 1}</legend>
          <Button
            variant="dangerQuiet"
            size="small"
            className="absolute top-2.5 right-3"
            aria-label={`Delete grammar point ${i + 1}`}
            onClick={() => setPoints(draft.grammar.filter((_, j) => j !== i))}
          >
            <Icon name="trash" />
            Delete
          </Button>
          <div className="clear-both grid grid-cols-[1fr_1fr] gap-x-3.5 gap-y-3 max-sm:grid-cols-[1fr]">
            <label className={BOX_LABEL}>
              Structure
              <TextInput value={g.structure} onChange={(e) => setPoint(i, { structure: e.target.value })} />
            </label>
            <label className={BOX_LABEL}>
              Example
              <TextInput value={g.example} onChange={(e) => setPoint(i, { example: e.target.value })} />
            </label>
            <label className={`col-span-full ${BOX_LABEL}`}>
              Usage
              <TextArea rows={2} lang="vi" value={g.usage} onChange={(e) => setPoint(i, { usage: e.target.value })} />
            </label>
          </div>
        </fieldset>
      ))}
      <AddLine className="clear-both mt-3" onClick={() => setPoints([...draft.grammar, emptyGrammarPoint()])}>
        Add grammar point
      </AddLine>
    </fieldset>
  );
}

export function TipsField({ draft, onChange }: Props) {
  return (
    <label className={`${BOX_LABEL} ${DIVIDED}`}>
      <span className={HEADING}>
        Study tips<span className="text-[0.85rem] font-semibold text-ink-soft">, one per line</span>
      </span>
      <TextArea
        lined
        rows={5}
        lang="vi"
        value={draft.tips}
        onChange={(e) => onChange({ ...draft, tips: e.target.value })}
      />
    </label>
  );
}
