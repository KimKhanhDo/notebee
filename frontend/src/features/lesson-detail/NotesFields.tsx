// S3 edit mode boxes for the summary, grammar points and study tips (S3-4), on the Notes tab;
// "Done" saves them with the lesson info.
import { Icon } from "../../components/Icon";
import type { GrammarPoint } from "../../types";
import { emptyGrammarPoint, type NotesDraft } from "./notes";
import { Button } from "../../components/Button";

interface Props {
  draft: NotesDraft;
  onChange: (draft: NotesDraft) => void;
}

export function SummaryField({ draft, onChange }: Props) {
  return (
    <label className="notes-field">
      <span className="notes-field__label">Summary</span>
      <textarea
        className="lined"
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
    <fieldset className="grammar-fields">
      <legend className="notes-field__label">Grammar</legend>
      {draft.grammar.map((g, i) => (
        <fieldset key={i} className="grammar-fields__point">
          <legend>Grammar point {i + 1}</legend>
          <Button
            variant="dangerQuiet"
            size="small"
            className="grammar-fields__delete"
            aria-label={`Delete grammar point ${i + 1}`}
            onClick={() => setPoints(draft.grammar.filter((_, j) => j !== i))}
          >
            <Icon name="trash" />
            Delete
          </Button>
          <div className="grammar-fields__grid">
            <label>
              Structure
              <input value={g.structure} onChange={(e) => setPoint(i, { structure: e.target.value })} />
            </label>
            <label>
              Example
              <input value={g.example} onChange={(e) => setPoint(i, { example: e.target.value })} />
            </label>
            <label className="grammar-fields__usage">
              Usage
              <textarea rows={2} lang="vi" value={g.usage} onChange={(e) => setPoint(i, { usage: e.target.value })} />
            </label>
          </div>
        </fieldset>
      ))}
      <button type="button" className="add-line" onClick={() => setPoints([...draft.grammar, emptyGrammarPoint()])}>
        <Icon name="add" />
        Add grammar point
      </button>
    </fieldset>
  );
}

export function TipsField({ draft, onChange }: Props) {
  return (
    <label className="notes-field">
      <span className="notes-field__label">
        Study tips<span className="notes-field__hint">, one per line</span>
      </span>
      <textarea
        className="lined"
        rows={5}
        lang="vi"
        value={draft.tips}
        onChange={(e) => onChange({ ...draft, tips: e.target.value })}
      />
    </label>
  );
}
