import { readFile } from "fs/promises"
import { parse } from "csv-parse/sync"
import { v4 as uuidv4 } from "uuid"
import { query } from "../db/index.js"

const path = process.argv[2]
if (!path) {
  console.error("Usage: npm run import:csv ./keys.csv")
  process.exit(1)
}

const run = async () => {
  const csv = await readFile(path, "utf8")
  const rows = parse(csv, { columns: true, skip_empty_lines: true })
  let imported = 0,
    skipped = 0
  for (const row of rows) {
    const raw = (row.license || row.key || row.license_key || "").trim()
    if (!raw) {
      skipped++
      continue
    }
    try {
      await query(`insert into licenses (id, license_key) values ($1, $2)`, [uuidv4(), raw])
      imported++
    } catch {
      skipped++
    }
  }
  console.log(`Imported ${imported}, skipped ${skipped}`)
  process.exit(0)
}

run().catch((e) => {
  console.error(e)
  process.exit(1)
})
