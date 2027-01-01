export type AiProvider = "ANTHROPIC";

export interface SavedAiKey {
  provider: AiProvider;
  maskedKey: string;
  works: boolean; // false when Anthropic refused it the last time it was used
}

export interface AiUsage {
  aiKey?: SavedAiKey;
  freeLessonsPerDay: number;
  freeLessonsLeft: number;
  remakesPerDay: number;
  remakesLeft: number;
  monthlyBudgetUsedUp: boolean;
}

export interface SaveAiKeyRequest {
  key: string;
}
