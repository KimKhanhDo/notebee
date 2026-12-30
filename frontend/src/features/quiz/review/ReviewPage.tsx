import { useState } from "react";
import type { StartReviewRequest } from "../../../types";
import { ReviewChoices } from "./ReviewChoices";
import { ReviewRunSection } from "./ReviewRunSection";

export function ReviewPage() {
  const [request, setRequest] = useState<StartReviewRequest | null>(null);
  const [lastRequest, setLastRequest] = useState<StartReviewRequest>();
  const start = (next: StartReviewRequest) => {
    setLastRequest(next);
    setRequest(next);
  };

  return (
    <section data-medium-wide>
      {request ? (
        <ReviewRunSection request={request} onChange={(next) => (next ? start(next) : setRequest(null))} />
      ) : (
        <ReviewChoices initial={lastRequest} onStart={start} />
      )}
    </section>
  );
}
