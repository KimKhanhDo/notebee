import { Icon } from "../../../components/Icon";
import { BOX_LABEL, TextArea, TextInput } from "../../../components/TextFields";
import { MAX_DETAIL, MAX_GRAMMAR_POINTS, MAX_SUMMARY } from "../../../constants/limits";
import type { GrammarPoint } from "../../../types";
import { AddLine } from "./AddLine";
import { emptyGrammarPoint, type NotesDraft } from "./notes";
import { Button } from "../../../components/Button";

interface Props {
  draft: NotesDraft;
  onChange: (draft: NotesDraft) => void;
}

const HEADING = "text-base font-black";
const DIVIDED = "border-t border-rule pt-[22px]";

export function SummaryField({ draft, onChange }: Props) {
  return (
    <label className={BOX_LABEL}>
      <span className={HEADING}>Summary</span>
      <TextArea
        lined
        rows={5}
        value={draft.summary}
        maxLength={MAX_SUMMARY}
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
    <fieldset className={DIVIDED}>
      {/* Floated legends sit inside their boxes, under the line, not on it; what follows clears them. */}
      <legend className={`float-left mb-3 w-full ${HEADING}`}>Grammar</legend>
      {draft.grammar.map((g, i) => (
        <fieldset
          key={i}
          className="relative clear-both mt-3 rounded-[16px] px-4 pt-3.5 pb-4 shadow-[inset_0_0_0_1.5px_var(--rule)]"
        >
          <legend className="float-left mb-3 font-hand text-[1.15rem] text-blue">Grammar point {i + 1}</legend>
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
              <TextInput
                value={g.structure}
                maxLength={MAX_DETAIL}
                onChange={(e) => setPoint(i, { structure: e.target.value })}
              />
            </label>
            <label className={BOX_LABEL}>
              Example
              <TextInput
                value={g.example}
                maxLength={MAX_DETAIL}
                onChange={(e) => setPoint(i, { example: e.target.value })}
              />
            </label>
            <label className={`col-span-full ${BOX_LABEL}`}>
              Usage
              <TextArea
                rows={2}
                lang="vi"
                value={g.usage}
                maxLength={MAX_DETAIL}
                onChange={(e) => setPoint(i, { usage: e.target.value })}
              />
            </label>
          </div>
        </fieldset>
      ))}
      <AddLine
        className="clear-both mt-3"
        disabled={draft.grammar.length >= MAX_GRAMMAR_POINTS}
        onClick={() => setPoints([...draft.grammar, emptyGrammarPoint()])}
      >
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
