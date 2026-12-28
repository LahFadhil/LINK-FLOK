import pg from 'pg'

// BIGINT dan COUNT dikembalikan sebagai angka.
pg.types.setTypeParser(20, Number)

const g = globalThis as unknown as { pool?: pg.Pool }
const url = process.env.DATABASE_URL || (process.env.VERCEL ? '' : 'postgres://floknet_link:floknet_link_dev@127.0.0.1:5435/floknet_link')

export const pool = (g.pool ??= new pg.Pool({ connectionString: url, max: 3 }))

export type Row = Record<string, any>

/** Kolom waktu diubah menjadi epoch milidetik sesuai kontrak frontend. */
export async function query<T = Row>(sql: string, args: unknown[] = []): Promise<T[]> {
  const { rows } = await pool.query(sql, args)
  for (const row of rows) for (const key in row) if (row[key] instanceof Date) row[key] = row[key].getTime()
  return rows as T[]
}
