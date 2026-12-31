import { useEffect, useRef, useState } from "react";
import { Button } from "../../../components/Button";
import { Icon } from "../../../components/Icon";
import { TextInput } from "../../../components/TextFields";

const COPIED_MS = 2000;

export function CopyLink({ link, disabled }: { link: string; disabled: boolean }) {
  const field = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<"copied" | "failed">();
  const copied = result === "copied";

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setResult(undefined), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setResult("copied");
    } catch {
      field.current?.focus(); // Safari shows no selection in a field without the focus
      field.current?.select();
      setResult("failed");
    }
  }

  return (
    <div className="pt-4">
      <div className="flex gap-2 max-md:flex-col">
        <TextInput
          ref={field}
          className="min-w-0 flex-1 bg-ground! font-bold!"
          readOnly
          value={link}
          aria-label="Share link"
        />
        <Button
          variant={copied ? "done" : "primary"}
          className="min-w-33 flex-none"
          onClick={() => void copy()}
          disabled={disabled}
        >
          <Icon name={copied ? "check" : "copy"} />
          {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
      <span className="sr-only" role="status">
        {copied && "Link copied"}
      </span>
      {result === "failed" && (
        <p className="mt-2 text-sm font-bold text-red-pen" role="alert">
          Could not copy the link. Copy it from the box.
        </p>
      )}
    </div>
  );
}
