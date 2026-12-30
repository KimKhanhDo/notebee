import { Icon } from "../../components/Icon";

export function FailureNote({ title, text }: { title: string; text: string }) {
  return (
    // The sign sits level with the first line of the message.
    <div
      className="mt-0 mb-4.5 flex items-start gap-3.5 rounded-sm bg-red-tint px-4.5 py-3.5 text-[0.92rem] text-ink [&_svg]:size-[22px] [&_svg]:flex-none [&_svg]:text-red-pen"
      role="alert"
    >
      <Icon name="warning" />
      <p className="m-0 leading-5.5">
        <strong className="block font-extrabold text-red-pen">{title}</strong> {text}
      </p>
    </div>
  );
}
