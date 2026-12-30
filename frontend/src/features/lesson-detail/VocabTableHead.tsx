import { PHONE_HIDDEN } from "./vocabTable";

const HEAD = "border-b-[1.5px] border-rule px-2.5 py-2 text-left text-[0.78rem] font-extrabold text-ink-soft";

interface Column {
  label: string;
  width?: string; // a Tailwind class
  hidden?: boolean; // the label is only read out
}

export function VocabTableHead({ columns }: { columns: Column[] }) {
  return (
    <thead className={PHONE_HIDDEN}>
      <tr>
        {columns.map(({ label, width = "", hidden }) => (
          <th key={label} scope="col" className={`${width} ${HEAD}`}>
            {hidden ? <span className="sr-only">{label}</span> : label}
          </th>
        ))}
      </tr>
    </thead>
  );
}
