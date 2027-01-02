// @vitest-environment jsdom
import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createDb, FRIEND, type MockDb } from "../../../mocks/db";
import { renderRoutes } from "../../../test/render";
import { ReviewPage } from "./ReviewPage";

const KIND_LABELS = { MIXED: "Mixed", MULTIPLE_CHOICE: "Multiple choice", FILL_IN: "Fill-in" } as const;
const kindRadio = (kind: keyof typeof KIND_LABELS) =>
  within(screen.getByRole("group", { name: "Kind of questions" })).getByRole<HTMLInputElement>("radio", {
    name: KIND_LABELS[kind],
  });

const routes = [
  { path: "/", element: <p>Dashboard</p> },
  { path: "/review", element: <ReviewPage /> },
];

const choice = (name: RegExp) => screen.getByRole<HTMLInputElement>("radio", { name });
const startButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Start" });
const cards = () => screen.queryAllByRole("article");
const progress = () => screen.getByText(/answered$/).textContent;
const questionOf = (db: MockDb, card: HTMLElement) => db.questions.find((q) => `question-${q.id}` === card.id)!;
const lessonOf = (db: MockDb, card: HTMLElement) => {
  const vocabId = questionOf(db, card).vocabId;
  return db.lessons.find((l) => l.vocab.some((v) => v.id === vocabId))!;
};

async function open(options: { db?: MockDb; as?: string } = {}) {
  const r = renderRoutes(routes, { url: "/review", ...options });
  await screen.findByRole("group", { name: "What to review" });
  return r;
}

describe("S6 Review", () => {
  it("shows the choices without word counts; a choice with none is faded and cannot be started", async () => {
    await open();
    // Kim's fixture run: 10 words answered, 3 wrong, over a week ago.
    expect(choice(/^My mistakes$/).disabled).toBe(false);
    expect(choice(/^Everything I've studied$/).disabled).toBe(false);
    expect(choice(/^This week's lessons$/).disabled).toBe(true);
    expect(choice(/^Pick lessons$/).disabled).toBe(false);
    expect(screen.queryByText(/\d+ words?\b/)).toBeNull();
  });

  it("opens with My mistakes chosen, Mixed, and starts a review run on those words", async () => {
    const db = createDb();
    const { user } = await open({ db });
    expect(choice(/^My mistakes/).checked).toBe(true);
    expect(kindRadio("MIXED").checked).toBe(true);

    await user.click(startButton());
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const session = db.sessions.at(-1)!;
    expect(session.lessonId).toBeUndefined();
    expect(session.mode).toBe("MIXED");
    const mistakes = new Set(["voc_001_02", "voc_001_03", "voc_001_04"]);
    expect(session.questionIds.every((id) => mistakes.has(db.questions.find((q) => q.id === id)!.vocabId))).toBe(true);
    expect(screen.getByRole("button", { name: "Change what to review" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Back to dashboard" })).toBeNull();
    // 3 mistake words: a "My mistakes" run stops at 10 questions, not 30.
    expect(cards()).toHaveLength(10);
    expect(screen.getByText("My mistakes · 10 questions")).toBeTruthy();
  });

  it("opens with Everything I've studied when the mistake list is empty; with nothing studied, Start is faded", async () => {
    await open({ as: FRIEND });
    expect(choice(/^My mistakes/).disabled).toBe(true);
    expect(choice(/^Everything I've studied/).checked).toBe(true);
    expect(startButton().disabled).toBe(true);
    expect(screen.getByText("Answer a few questions in a lesson first. Your words will show up here.")).toBeTruthy();
  });

  it("does not show the line for new learners to someone who has answered", async () => {
    await open();
    expect(screen.queryByText(/Answer a few questions in a lesson first/)).toBeNull();
  });

  it("Pick lessons lists the READY lessons, and starts a run on the ticked lessons' words", async () => {
    const db = createDb();
    const { user } = await open({ db });
    await user.click(choice(/^Pick lessons/));
    const lessons = screen.getByRole("group", { name: "Tick the lessons to review" });
    const boxes = within(lessons).getAllByRole<HTMLInputElement>("checkbox");
    expect(boxes.map((b) => b.labels?.[0].textContent)).toEqual(
      expect.arrayContaining([expect.stringMatching(/^Everyday phrasal verbs/i)]),
    );
    expect(boxes).toHaveLength(2); // the FAILED lesson is not listed
    expect(startButton().disabled).toBe(true);

    const les3 = db.lessons.find((l) => l.id === "les_003")!;
    await user.click(within(lessons).getByRole("checkbox", { name: new RegExp(`^${les3.title}`) }));
    expect(choice(/^Pick lessons/).checked).toBe(true);
    expect(startButton().disabled).toBe(false);
    expect(within(lessons).getByText("1 ticked")).toBeTruthy();
    await user.click(startButton());
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const ids = new Set(les3.vocab.map((v) => v.id));
    expect(db.sessions.at(-1)!.questionIds.every((id) => ids.has(db.questions.find((q) => q.id === id)!.vocabId))).toBe(
      true,
    );
  });

  it("Pick lessons lists the lessons past the first 8 too (S6-AC7)", async () => {
    const db = createDb();
    const base = db.lessons.find((l) => l.id === "les_001")!;
    // Older than the fixtures, so these would be on the second page of S1.
    for (let i = 1; i <= 8; i++)
      db.lessons.push({
        ...base,
        id: `les_x${i}`,
        title: `Extra lesson ${i}`,
        createdAt: `2026-10-0${i}T09:00:00+11:00`,
      });
    const { user } = await open({ db });
    await user.click(choice(/^Pick lessons/));
    const lessons = screen.getByRole("group", { name: "Tick the lessons to review" });
    expect(within(lessons).getAllByRole("checkbox")).toHaveLength(10); // 2 READY fixtures and the 8
    expect(within(lessons).getByRole("checkbox", { name: /^Extra lesson 1/ })).toBeTruthy();
  });

  it("Restart in a review starts the next run", async () => {
    const db = createDb();
    const { user } = await open({ db });
    await user.click(startButton());
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const first = db.sessions.at(-1)!.id;
    const total = cards().length;

    await user.click(screen.getByRole("button", { name: "Restart" }));
    await waitFor(() => expect(db.sessions.at(-1)!.id).not.toBe(first));
    expect(db.sessions.at(-1)!.lessonId).toBeUndefined();
    await waitFor(() => expect(progress()).toBe(`0 of ${total} answered`));
  });

  it("changing the kind of questions starts a new run in that kind", async () => {
    const db = createDb();
    const { user } = await open({ db });
    await user.click(startButton());
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    await user.click(kindRadio("FILL_IN"));
    await waitFor(() => expect(db.sessions.at(-1)!.mode).toBe("FILL_IN"));
    await waitFor(() => expect(progress()).toBe("0 of 6 answered")); // 3 words x 2 typing types
  });

  it("Change what to review goes back to the choices, as they were", async () => {
    const { user } = await open();
    await user.click(choice(/^Pick lessons/));
    await user.click(screen.getByRole("checkbox", { name: /^Everyday phrasal verbs/i }));
    await user.click(kindRadio("FILL_IN"));
    await user.click(startButton());
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    await user.click(screen.getByRole("button", { name: "Change what to review" }));
    await screen.findByRole("group", { name: "What to review" });
    expect(choice(/^Pick lessons/).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("checkbox", { name: /^Everyday phrasal verbs/i }).checked).toBe(true);
    expect(kindRadio("FILL_IN").checked).toBe(true);
  });

  it("shows the lesson of each question's word", async () => {
    const db = createDb();
    const { user } = await open({ db });
    await user.click(startButton());
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    for (const card of cards()) {
      const lesson = lessonOf(db, card);
      expect(within(card).getByText(lesson.title)).toBeTruthy();
    }
  });

  it("ends with Restart as the main button, Back to dashboard, and each word to study again with its lesson", async () => {
    const db = createDb();
    const { user } = await open({ db });
    await user.click(kindRadio("MULTIPLE_CHOICE"));
    await user.click(startButton());
    await waitFor(() => expect(cards().length).toBeGreaterThan(0));
    const [first, ...rest] = cards();
    const firstQuestion = questionOf(db, first);
    await user.click(
      within(first).getByRole("button", { name: firstQuestion.options!.find((o) => o !== firstQuestion.answer)! }),
    );
    for (const card of rest) await user.click(within(card).getByRole("button", { name: questionOf(db, card).answer }));
    await screen.findByRole("heading", { name: "Quiz finished" });

    expect(screen.queryByRole("button", { name: "Review" })).toBeNull();
    expect(screen.getByRole("button", { name: "Restart" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to dashboard" }).getAttribute("href")).toBe("/");
    const word = db.lessons.flatMap((l) => l.vocab).find((v) => v.id === firstQuestion.vocabId)!;
    const row = within(screen.getByRole("list", { name: "Words to study again" }))
      .getByText(word.term)
      .closest("li")!;
    expect(within(row).getByText(lessonOf(db, first).title)).toBeTruthy();
  });
});
