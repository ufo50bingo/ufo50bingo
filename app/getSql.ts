import { unstable_cache } from "next/cache";
import pg, { escapeLiteral, Pool, QueryResult } from "pg";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type SQLResult = Array<Record<string, any>>;

const { prepareValue } = (
  pg as unknown as { utils: { prepareValue: (value: unknown) => unknown } }
).utils;

let pool: null | Pool = null;

function getPool(): Pool {
  if (pool == null) {
    const dbUrl = process.env.SUPABASE_DATABASE_URL;
    if (dbUrl == null) {
      throw new Error("Could not find DB URL");
    }
    pool = new Pool({ connectionString: dbUrl });
    pool.on("error", (error) => console.error("Postgres pool error", error));
  }
  return pool;
}

function toLiteral(value: unknown): string {
  if (value == null) {
    return "NULL";
  }
  const prepared = prepareValue(value);
  if (typeof prepared !== "string") {
    throw new Error("Unsupported SQL value");
  }
  return escapeLiteral(prepared);
}

async function run(queries: ReadonlyArray<string>): Promise<Array<SQLResult>> {
  if (queries.length === 0) {
    return [];
  }
  const result: QueryResult | Array<QueryResult> = await getPool().query(
    queries.join("\n;\n"),
  );
  const results = Array.isArray(result) ? result : [result];
  if (results.length !== queries.length) {
    throw new Error("SQL result count mismatch");
  }
  return results.map((r) => r.rows);
}

// cached results cannot contain date objects
const runCached = unstable_cache(run, ["sql"]);

function execute(
  queries: ReadonlyArray<SQL>,
  isCached: boolean,
): Promise<Array<SQLResult>> {
  const built = queries.map((query) => query.build());
  return isCached ? runCached(built) : run(built);
}

export class SQL implements PromiseLike<SQLResult> {
  constructor(
    private readonly strings: ReadonlyArray<string>,
    private readonly values: ReadonlyArray<unknown>,
    private readonly isCached: boolean,
  ) {}

  build(): string {
    let text = this.strings[0];
    this.values.forEach((value, index) => {
      text += value instanceof SQL ? value.build() : toLiteral(value);
      text += this.strings[index + 1];
    });
    return text;
  }

  then<TResult1 = SQLResult, TResult2 = never>(
    onfulfilled?:
      ((value: SQLResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return execute([this], this.isCached)
      .then((results) => results[0])
      .then(onfulfilled, onrejected);
  }
}

export type SQLTemplate = {
  (strings: TemplateStringsArray, ...values: Array<unknown>): SQL;
  transaction: (queries: ReadonlyArray<SQL>) => Promise<Array<SQLResult>>;
};

export default function getSql(forceCache: boolean = true): SQLTemplate {
  const sql = (strings: TemplateStringsArray, ...values: Array<unknown>) =>
    new SQL(strings, values, forceCache);
  return Object.assign(sql, {
    transaction: (queries: ReadonlyArray<SQL>) => execute(queries, forceCache),
  });
}
