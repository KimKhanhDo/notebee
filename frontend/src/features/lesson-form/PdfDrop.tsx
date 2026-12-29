// Upload PDF: a dashed area that takes a dropped file or a click; then the chosen file in a blue strip.
import { useRef, useState } from "react";
import { Button } from "../../components/Button";
import { FieldError } from "../../components/TextFields";
import { FileIcon } from "./icons";

interface Props {
  file?: File;
  onChange: (file?: File) => void;
}

export function PdfDrop({ file, onChange }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [notPdf, setNotPdf] = useState(false); // a dropped file that is not a PDF

  return (
    <>
      {/* "[&[hidden]]:hidden": "flex" alone would show it while hidden. */}
      <label
        className="relative flex min-h-44 flex-col items-center justify-center gap-1.5 rounded-sm border-2 border-dashed border-blue-light bg-paper p-5 text-center transition-[border-color,background-color] hover:border-blue hover:bg-blue-tint has-focus-visible:border-blue has-focus-visible:bg-blue-tint has-focus-visible:[box-shadow:var(--focus)] [&_svg]:size-[30px] [&_svg]:text-blue [&[hidden]]:hidden"
        hidden={!!file}
      >
        <input
          ref={fileInput}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          type="file"
          accept="application/pdf"
          aria-label="PDF file"
          onChange={(e) => {
            // accept= only filters the file picker: a dropped file can be anything.
            const chosen = e.target.files?.[0];
            const pdf = !chosen || chosen.type === "application/pdf" || chosen.name.toLowerCase().endsWith(".pdf");
            setNotPdf(!pdf);
            if (!pdf) e.target.value = "";
            onChange(pdf ? chosen : undefined);
          }}
        />
        <FileIcon />
        <strong className="font-extrabold">Drop a PDF here</strong>
        <span className="text-[0.85rem] text-ink-soft">
          or <u className="font-bold text-blue-ink">choose a file</u>
        </span>
      </label>
      {notPdf && <FieldError alert>Only a PDF can be used here.</FieldError>}
      {file && (
        <div className="flex items-center gap-3 rounded-sm bg-blue-tint py-2.5 pr-2.5 pl-3.5 font-bold text-blue-ink [&_svg]:size-[22px] [&_svg]:flex-none">
          <FileIcon />
          <span className="min-w-0 wrap-anywhere">
            <span>{file.name}</span>
            <span className="ml-1.5 font-semibold text-ink-soft">{fileSize(file.size)}</span>
          </span>
          <Button
            variant="quiet"
            size="small"
            className="ml-auto"
            onClick={() => {
              if (fileInput.current) fileInput.current.value = "";
              onChange(undefined);
              requestAnimationFrame(() => fileInput.current?.focus()); // the strip goes; the picker comes back
            }}
          >
            Remove
          </Button>
        </div>
      )}
    </>
  );
}

function fileSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
