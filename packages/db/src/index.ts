import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import * as schema from "./schema.js"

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

export * from "./schema.js"
