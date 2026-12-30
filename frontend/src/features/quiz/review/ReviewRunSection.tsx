import { useQuery } from "@tanstack/react-query";
import { reviewRunQuery } from "../../../api/queries";
import { Button } from "../../../components/Button";
import { Icon } from "../../../components/Icon";
import { LoadError } from "../../../components/LoadError";
import { PAGE_PATHS } from "../../../constants/pagePaths";
import { counted } from "../../../lib/format";
import type { StartReviewRequest } from "../../../types";
import { QuizRunView } from "../run/QuizRunView";
import { QuizTitle } from "../QuizTitle";
import { choiceLabel } from "./reviewOptions";
import { ASK_ONCE } from "../runQuery";

interface Props {
  request: StartReviewRequest;
  onChange: (request: StartReviewRequest | null) => void;
}

export function ReviewRunSection({ request, onChange }: Props) {
  const run = useQuery({ ...reviewRunQuery(request), ...ASK_ONCE });
  const total = run.data?.questions.length;
  const heading = (
    <QuizTitle title="Review">
      {choiceLabel(request.choice)}
      {total !== undefined && ` · ${counted(total, "question")}`}
    </QuizTitle>
  );
  const change = (
    <Button variant="quiet" onClick={() => onChange(null)}>
      <Icon name="swap" />
      Change what to review
    </Button>
  );

  return (
    <>
      {!run.data && heading}
      {run.isError && (
        <>
          <div className="my-4">
            <LoadError message={`Could not start the review: ${run.error.message}`} onRetry={() => run.refetch()} />
          </div>
          {change}
        </>
      )}
      {run.isPending && !run.isError && (
        <>
          <p className="my-4">Loading questions...</p>
          {change}
        </>
      )}
      {run.data && (
        <QuizRunView
          key={run.data.sessionId} // a new run starts with fresh answers
          heading={heading}
          vocab={run.data.vocab}
          back={{ to: PAGE_PATHS.dashboard, label: "Back to dashboard" }}
          panelAction={change}
          showReview={false}
          run={run.data}
          kind={request.mode}
          onKindChange={(mode) => onChange({ ...request, mode })}
          onRestart={() => run.refetch()}
          restarting={run.isFetching}
        />
      )}
    </>
  );
}
