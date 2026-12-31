import type { ERROR_CODES } from "../constants/errorCodes";

export type ErrorCode = (typeof ERROR_CODES)[number];

export interface ApiError {
  code: ErrorCode;
  message: string;
}
