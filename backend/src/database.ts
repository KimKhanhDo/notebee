import { DataSource } from "typeorm";
import { Session } from "./features/account/session.ts";
import { User } from "./features/account/user.ts";
import { CreateUsersAndSessions1798848000000 } from "./migrations/1798848000000-createUsersAndSessions.ts";

export function createDatabase(url: string): DataSource {
  return new DataSource({
    type: "postgres",
    url,
    synchronize: false,
    entities: [User, Session],
    migrations: [CreateUsersAndSessions1798848000000],
  });
}
