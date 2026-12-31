import { AccountCard } from "./AccountCard";
import { AiKeyCard } from "./AiKeyCard";
import { ThemeCard } from "./ThemeCard";

export function SettingsPage() {
  return (
    <section>
      <h1 className="mb-5 text-xl font-extrabold text-blue-ink">Settings</h1>
      <div className="flex flex-col gap-(--gap)">
        <AiKeyCard />
        <ThemeCard />
        <AccountCard />
      </div>
    </section>
  );
}
