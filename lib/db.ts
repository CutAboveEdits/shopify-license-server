import { Pool } from "pg"

let pool: Pool | null = null

export function getDb() {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
    })
  }
  return pool
}

export async function initDb() {
  const db = getDb()

  await db.query(`
    CREATE TABLE IF NOT EXISTS licenses (
      id SERIAL PRIMARY KEY,
      license_key VARCHAR(255) UNIQUE NOT NULL,
      domain VARCHAR(255),
      status VARCHAR(20) DEFAULT 'inactive',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      activated_at TIMESTAMP,
      reset_count INTEGER DEFAULT 0
    )
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS settings (
      id SERIAL PRIMARY KEY,
      key VARCHAR(255) UNIQUE NOT NULL,
      value TEXT NOT NULL
    )
  `)

  // Insert default settings
  await db.query(`
    INSERT INTO settings (key, value) VALUES 
    ('grace_period', '7'),
    ('max_resets', '3'),
    ('watermark_text', 'Licensed to: ')
    ON CONFLICT (key) DO NOTHING
  `)
}
