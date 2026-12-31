import { useMe } from "../../api/queries";
import { SettingsCard } from "./SettingsCard";

export function AccountCard() {
  const me = useMe();
  return (
    <SettingsCard title="Account">
      <p className="text-ink-soft">
        Signed in as <b className="wrap-anywhere text-ink">{me.data?.email}</b> with Google.
      </p>
    </SettingsCard>
  );
}
