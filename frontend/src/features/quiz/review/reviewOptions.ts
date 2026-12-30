import books from "../../../assets/books.png";
import bullseye from "../../../assets/bullseye.png";
import cardDividers from "../../../assets/card-index-dividers.png";
import calendar from "../../../assets/spiral-calendar.png";
import type { ReviewChoice } from "../../../types";

export const CHOICES: { value: ReviewChoice; label: string; text: string; picture: string }[] = [
  { value: "MY_MISTAKES", label: "My mistakes", text: "Words you keep getting wrong", picture: bullseye },
  {
    value: "EVERYTHING_STUDIED",
    label: "Everything I've studied",
    text: "Every word you have answered",
    picture: books,
  },
  { value: "THIS_WEEK", label: "This week's lessons", text: "Lessons from the last 7 days", picture: calendar },
  { value: "PICKED_LESSONS", label: "Pick lessons", text: "Choose the lessons yourself", picture: cardDividers },
];

export const choiceLabel = (choice: ReviewChoice) => CHOICES.find((c) => c.value === choice)?.label ?? "";
