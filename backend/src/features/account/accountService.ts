import { createHash, randomBytes } from "node:crypto";
import type { DataSource } from "typeorm";
import { addSession, deleteSession, findSession, moveSessionEnd, saveUser } from "./accountRepository.ts";
import { readGoogleAccount } from "./google.ts";
import type { GoogleClient } from "./google.ts";
import { SESSION_SECONDS } from "./session.ts";
import type { User } from "./user.ts";

// Only the hash is stored, so that reading the database does not sign anyone in.
const hashOf = (token: string) => createHash("sha256").update(token).digest("hex");

const sessionEnd = (now: Date) => new Date(now.getTime() + SESSION_SECONDS * 1000);

export async function signIn(
  database: DataSource,
  google: GoogleClient,
  code: string,
): Promise<{ user: User; token: string } | null> {
  const account = await readGoogleAccount(google, code);
  if (!account) return null;

  const user = await saveUser(database, account);
  const token = randomBytes(32).toString("base64url");
  await addSession(database, { tokenHash: hashOf(token), userId: user.id, expiresAt: sessionEnd(new Date()) });
  return { user, token };
}

/** The user of a session that has not ended, which then lasts the full time again. */
export async function useSession(database: DataSource, token: string): Promise<User | null> {
  const now = new Date();
  const tokenHash = hashOf(token);
  const session = await findSession(database, tokenHash, now);
  if (!session) return null;

  await moveSessionEnd(database, tokenHash, sessionEnd(now));
  return session.user;
}

export async function signOut(database: DataSource, token: string): Promise<void> {
  await deleteSession(database, hashOf(token));
}
