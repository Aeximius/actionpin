import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import * as schema from "@workspace/db/schema"

export function createPgPool(databaseUrl: string): Pool {
  return new Pool({
    connectionString: databaseUrl,
    max: 10,
  })
}

export function createDb(databaseUrl: string) {
  const pool = createPgPool(databaseUrl)
  return {
    pool,
    db: drizzle(pool, { schema }),
  }
}

export * from "@workspace/db/schema"
export { and, asc, desc, eq, inArray, not, or, sql } from "drizzle-orm"
