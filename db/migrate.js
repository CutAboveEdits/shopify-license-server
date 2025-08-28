import { readFile } from "fs/promises"
import { query } from "./index.js"

const run = async () => {
  const sql = await readFile(new URL("../migrations/001_init.sql", import.meta.url), "utf8")
  await query(sql)
  console.log("✅ Migration applied")
  process.exit(0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
