// The other ways to add a lesson (S2-AC7), shared by their cards and the panel with the chosen way's box.
import type { ReactNode } from "react";
import type { OtherWay } from "./create";
import { FileIcon, ListIcon, TextIcon } from "./icons";

export const WAYS: { value: OtherWay; label: string; about: string; icon: ReactNode }[] = [
  { value: "PASTE", label: "Transcript", about: "Paste the text", icon: <TextIcon /> },
  { value: "PDF", label: "Upload PDF", about: "A PDF of the lesson", icon: <FileIcon /> },
  { value: "NONE", label: "Word list", about: "One word or phrase per line", icon: <ListIcon /> },
];

export const tabId = (id: string, way: OtherWay) => `${id}-way-${way}`;
export const panelId = (id: string) => `${id}-way-panel`;
