import { MoreThan } from "typeorm";
import type { DataSource } from "typeorm";
import type { GoogleAccount } from "./google.ts";
import { Session } from "./session.ts";
import { User } from "./user.ts";

/** An account that is already there takes only the new email, so that its names are never overwritten. */
export async function saveUser(database: DataSource, account: GoogleAccount): Promise<User> {
  const users = database.getRepository(User);
  await users.createQueryBuilder().insert().values(account).orUpdate(["email"], ["google_id"]).execute();

  const user = await users.findOneBy({ googleId: account.googleId });
  if (!user) throw new Error("The account was not found after saving it.");
  return user;
}

export async function addSession(
  database: DataSource,
  session: Pick<Session, "tokenHash" | "userId" | "expiresAt">,
): Promise<void> {
  await database.getRepository(Session).insert(session);
}

export function findSession(database: DataSource, tokenHash: string, now: Date): Promise<Session | null> {
  return database.getRepository(Session).findOne({
    where: { tokenHash, expiresAt: MoreThan(now) },
    relations: { user: true },
  });
}

export async function moveSessionEnd(database: DataSource, tokenHash: string, expiresAt: Date): Promise<void> {
  await database.getRepository(Session).update({ tokenHash }, { expiresAt });
}

export async function deleteSession(database: DataSource, tokenHash: string): Promise<void> {
  await database.getRepository(Session).delete({ tokenHash });
}
