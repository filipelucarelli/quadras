import knex, { type Knex } from "knex";

const connection: Knex.MySql2ConnectionConfig | string = process.env.DATABASE_URL ?? {
  host: process.env.DB_HOST ?? "localhost",
  user: process.env.DB_USER ?? "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME ?? "quadras",
  port: Number(process.env.DB_PORT ?? "3306"),
};

/** Conexão principal, equivalente ao const conn = knex(...) da aula. */
export const conn = knex({ client: "mysql2", connection });

export async function ensureDefaultCourts() {
  const existing = await conn("courts").select("id").where("active", 1);
  if (existing.length > 0) return;
  await conn("courts").insert([
    { name: "Quadra 1", active: 1 },
    { name: "Quadra 2", active: 1 },
    { name: "Quadra 3", active: 1 },
    { name: "Quadra 4", active: 1 },
    { name: "Quadra 5", active: 1 },
  ]);
}
