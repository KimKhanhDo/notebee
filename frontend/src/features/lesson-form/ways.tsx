import type { ReactNode } from "react";
import type { OtherWay } from "./create";
import { Icon } from "../../components/Icon";

export const WAYS: { value: OtherWay; label: string; about: string; icon: ReactNode }[] = [
  { value: "PASTE", label: "Transcript", about: "Paste the text", icon: <Icon name="text" /> },
  { value: "PDF", label: "Upload PDF", about: "A PDF of the lesson", icon: <Icon name="file" /> },
  { value: "NONE", label: "Word list", about: "One word or phrase per line", icon: <Icon name="list" /> },
];

export const tabId = (id: string, way: OtherWay) => `${id}-way-${way}`;
export const panelId = (id: string) => `${id}-way-panel`;
