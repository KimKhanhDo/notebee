import { Column, CreateDateColumn, Entity, PrimaryColumn } from "typeorm";

@Entity("users")
export class User {
  @PrimaryColumn({ type: "uuid", default: () => "gen_random_uuid()" })
  id!: string;

  @Column({ name: "google_id", type: "text", unique: true })
  googleId!: string;

  @Column({ type: "text" })
  name!: string;

  @Column({ name: "first_name", type: "text" })
  firstName!: string;

  @Column({ type: "text" })
  email!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
