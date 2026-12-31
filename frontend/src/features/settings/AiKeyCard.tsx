import { useRef, useState } from "react";
import { useAiUsage } from "../../api/queries";
import { LoadError } from "../../components/LoadError";
import { Loading } from "../../components/Loading";
import { AiKeyForm } from "./AiKeyForm";
import { SavedKey } from "./SavedKey";
import { SettingsCard } from "./SettingsCard";

export function AiKeyCard() {
  const usage = useAiUsage();
  const heading = useRef<HTMLHeadingElement>(null);
  const [removed, setRemoved] = useState(false);

  return (
    <SettingsCard title="AI key" headingRef={heading}>
      {usage.isPending && <Loading shape="lines" />}
      {/* Not `isError`: a later reload that fails keeps what is on screen. */}
      {usage.isLoadingError && (
        <LoadError
          look="plain"
          message={`Could not load your AI key: ${usage.error.message}`}
          onRetry={() => usage.refetch()}
        />
      )}
      {usage.data &&
        (usage.data.aiKey ? (
          <SavedKey
            maskedKey={usage.data.aiKey.maskedKey}
            freeLessonsPerDay={usage.data.freeLessonsPerDay}
            onRemoved={() => setRemoved(true)}
          />
        ) : (
          <AiKeyForm
            freeLessonsPerDay={usage.data.freeLessonsPerDay}
            focusField={removed}
            onSaved={() => heading.current?.focus()}
          />
        ))}
    </SettingsCard>
  );
}
