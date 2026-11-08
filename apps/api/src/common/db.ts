import { neon } from "@neondatabase/serverless";

/**
 * Accès à la base Postgres (Neon). Deux façons d'écrire une requête :
 *   sql`select … where id = ${id}`      (valeurs toujours passées en paramètres)
 *   sql.query("select … where id = $1", [id])
 */
export type Sql = {
  <T = Record<string, unknown>>(strings: TemplateStringsArray, ...values: unknown[]): Promise<T[]>;
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
};

export const SQL = Symbol("SQL");

/** DATABASE_URL en temps normal ; l'intégration Neon de Vercel peut ajouter un préfixe (…_DATABASE_URL). */
export function connectionString(env: NodeJS.ProcessEnv = process.env): string | undefined {
  if (env.DATABASE_URL) return env.DATABASE_URL;
  if (env.POSTGRES_URL) return env.POSTGRES_URL;
  const key = Object.keys(env).find((k) => k.endsWith("_DATABASE_URL")) ?? Object.keys(env).find((k) => k.endsWith("_POSTGRES_URL"));
  return key ? env[key] : undefined;
}

/** Postgres classique (tests et développement local), même interface que Neon. */
async function pgClient(url: string): Promise<Sql> {
  const pg = (await import("pg")).default;
  const pool = new pg.Pool({ connectionString: url, max: 4 });
  const query = async (text: string, params?: unknown[]) => (await pool.query(text, params as unknown[])).rows;
  const tagged = (strings: TemplateStringsArray, ...values: unknown[]) =>
    query(strings.reduce((acc, s, i) => acc + s + (i < values.length ? `$${i + 1}` : ""), ""), values);
  return Object.assign(tagged, { query }) as Sql;
}

export async function createSql(env: NodeJS.ProcessEnv = process.env): Promise<Sql> {
  if (env.LOCAL_DATABASE_URL) return pgClient(env.LOCAL_DATABASE_URL);
  const url = connectionString(env);
  if (!url) throw new Error("DATABASE_URL manquante");
  return neon(url) as unknown as Sql;
}
