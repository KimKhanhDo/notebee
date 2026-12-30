import { Button } from "./Button";

interface Props {
  message: string;
  onRetry: () => unknown;
  look?: "card" | "plain";
}

export function LoadError({ message, onRetry, look = "card" }: Props) {
  const card = look === "card";
  return (
    <div role="alert" className={card ? "rounded-(--radius) bg-paper p-(--pad) shadow-paper" : undefined}>
      <p>{message}</p>
      <Button size={card ? "medium" : "normal"} className={card ? undefined : "mt-3"} onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
