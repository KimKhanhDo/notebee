import { describe, expect, it } from "vitest";
import type { Lesson } from "../types";
import { addTopic, draftFromLesson, emptyDraft, infoChanges, mediaFromLink, validateInfo } from "./lessonInfo";

const lesson = {
  title: "A garden for all ages",
  description: "Could mixing generations help?",
  level: "MEDIUM",
  topics: [
    { id: "t1", name: "Family" },
    { id: "t2", name: "Society" },
  ],
  series: "6 Minute English",
  source: "https://www.bbclearningenglish.com",
  media: { type: "YOUTUBE", url: "https://youtu.be/abc" },
} as Lesson;

describe("validateInfo", () => {
  it("needs a title, and keeps the description and topics within their limits", () => {
    const d = draftFromLesson(lesson);
    expect(validateInfo(d)).toEqual({});
    expect(validateInfo({ ...d, title: "  " })).toEqual({ title: "Title is required." });
    expect(validateInfo({ ...d, description: "x".repeat(151) })).toEqual({ description: "At most 150 characters." });
    expect(validateInfo({ ...d, description: "x".repeat(150) })).toEqual({});
    expect(validateInfo({ ...d, topicNames: ["a", "b", "c", "d", "e", "f"] })).toEqual({ topics: "At most 5 topics." });
  });

  it("needs a level chosen by the learner", () => {
    expect(validateInfo({ ...draftFromLesson(lesson), level: "" })).toEqual({ level: "Choose a level." });
  });
});

describe("emptyDraft", () => {
  it("starts the S2 form blank, with no level chosen", () => {
    expect(emptyDraft()).toEqual({
      title: "",
      description: "",
      level: "",
      topicNames: [],
      series: "",
      source: "",
      mediaUrl: "",
    });
  });
});

describe("addTopic", () => {
  it("ticks a new topic, but not an empty one, a duplicate or a sixth", () => {
    expect(addTopic(["Family"], " Travel ")).toEqual(["Family", "Travel"]);
    expect(addTopic(["Family"], "family")).toEqual(["Family"]);
    expect(addTopic(["Family"], "  ")).toEqual(["Family"]);
    expect(addTopic(["a", "b", "c", "d", "e"], "f")).toEqual(["a", "b", "c", "d", "e"]);
  });
});

describe("mediaFromLink", () => {
  it("plays YouTube links as video and other links as audio", () => {
    expect(mediaFromLink("https://www.youtube.com/watch?v=x1")).toEqual({
      type: "YOUTUBE",
      url: "https://www.youtube.com/watch?v=x1",
    });
    expect(mediaFromLink(" https://a.test/ep.mp3 ")).toEqual({ type: "AUDIO", url: "https://a.test/ep.mp3" });
    expect(mediaFromLink(" ")).toBeUndefined();
  });
});

describe("infoChanges", () => {
  it("is empty when nothing changed, ignoring spaces and topic order or case", () => {
    const d = draftFromLesson(lesson);
    expect(infoChanges(lesson, { ...d, title: ` ${d.title} `, topicNames: ["society", "Family"] })).toEqual({});
  });

  it("sends only the changed fields, trimmed", () => {
    const d = draftFromLesson(lesson);
    expect(infoChanges(lesson, { ...d, title: " New ", level: "HARD", topicNames: ["Family", "Health"] })).toEqual({
      title: "New",
      level: "HARD",
      topicNames: ["Family", "Health"],
    });
  });

  it("clears optional fields with empty values and removes the media with null", () => {
    const d = draftFromLesson(lesson);
    expect(infoChanges(lesson, { ...d, description: "", series: " ", source: "", mediaUrl: "" })).toEqual({
      description: "",
      series: "",
      source: "",
      media: null,
    });
  });

  it("sends a source name or link, and a new media link with its type", () => {
    const d = draftFromLesson(lesson);
    expect(infoChanges(lesson, { ...d, source: "BBC Learning English", mediaUrl: "https://a.test/ep.mp3" })).toEqual({
      source: "BBC Learning English",
      media: { type: "AUDIO", url: "https://a.test/ep.mp3" },
    });
  });
});
