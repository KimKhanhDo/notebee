import { Button } from "./Button";

interface Props {
  message: string;
  onRetry: () => unknown;
  action?: string; // the button's words
  look?: "card" | "plain";
}

export function LoadError({ message, onRetry, action = "Try again", look = "card" }: Props) {
  const card = look === "card";
  return (
    <div role="alert" className={card ? "rounded-(--radius) bg-paper p-(--pad) shadow-paper" : undefined}>
      <p className="my-4">{message}</p>
      <Button size={card ? "medium" : "normal"} className={card ? undefined : "mt-3"} onClick={onRetry}>
        {action}
      </Button>
    </div>
  );
}
