import express from "express"
import multer from "multer"
import { parse } from "csv-parse"
import { adminLogin, ensureAdmin } from "../middleware/auth.js"
import { query } from "../db/index.js"
import { v4 as uuidv4 } from "uuid"

const router = express.Router()
const upload = multer()

// Login
router.get("/login", (req, res) => res.render("login", { error: null }))
router.post("/login", express.urlencoded({ extended: true }), (req, res) => {
  const { email, password } = req.body
  if (adminLogin(email, password)) {
    req.session.admin = true
    return res.redirect("/admin")
  }
  return res.render("login", { error: "Invalid credentials" })
})

// Dashboard
router.get("/", ensureAdmin, async (req, res) => {
  const { rows: settings } = await query("select * from settings limit 1")
  const { rows: stats } = await query(`
    select
      (select count(*) from licenses) as total,
      (select count(*) from licenses where status='active') as active,
      (select count(*) from licenses where status='unused') as unused,
      (select count(*) from licenses where status='revoked') as revoked
  `)
  res.render("dashboard", { settings: settings[0], stats: stats[0] })
})

// Licenses list
router.get("/licenses", ensureAdmin, async (req, res) => {
  const { rows } = await query("select * from licenses order by created_at desc limit 200")
  res.render("licenses", { licenses: rows })
})

// New license (manual)
router.get("/licenses/new", ensureAdmin, (req, res) => {
  res.render("license_edit", { lic: null, error: null })
})

router.post("/licenses/new", ensureAdmin, express.urlencoded({ extended: true }), async (req, res) => {
  const { license_key } = req.body
  if (!license_key) return res.render("license_edit", { lic: null, error: "License key required" })
  try {
    await query(`insert into licenses (id, license_key) values ($1, $2)`, [uuidv4(), license_key.trim()])
    res.redirect("/admin/licenses")
  } catch (e) {
    res.render("license_edit", { lic: null, error: "Duplicate or DB error" })
  }
})

// Edit single license
router.get("/licenses/:id", ensureAdmin, async (req, res) => {
  const { rows } = await query("select * from licenses where id=$1", [req.params.id])
  if (!rows.length) return res.redirect("/admin/licenses")
  res.render("license_edit", { lic: rows[0], error: null })
})

router.post("/licenses/:id", ensureAdmin, express.urlencoded({ extended: true }), async (req, res) => {
  const { status, assigned_domain } = req.body
  await query(`update licenses set status=$1, assigned_domain=$2, updated_at=now() where id=$3`, [
    status,
    assigned_domain || null,
    req.params.id,
  ])
  res.redirect("/admin/licenses")
})

// Revoke / Reset quick actions
router.post("/licenses/:id/revoke", ensureAdmin, async (req, res) => {
  await query(`update licenses set status='revoked', updated_at=now() where id=$1`, [req.params.id])
  res.redirect("/admin/licenses")
})
router.post("/licenses/:id/reset", ensureAdmin, async (req, res) => {
  const { rows: setRows } = await query("select * from settings limit 1")
  const { max_resets } = setRows[0]
  const { rows } = await query("select resets_used from licenses where id=$1", [req.params.id])
  if (rows[0].resets_used >= max_resets) return res.redirect("/admin/licenses")
  await query(
    `update licenses set status='unused', assigned_domain=null, resets_used=resets_used+1, updated_at=now() where id=$1`,
    [req.params.id],
  )
  res.redirect("/admin/licenses")
})

// CSV import
router.get("/import", ensureAdmin, (req, res) => res.render("upload", { error: null }))
router.post("/import", ensureAdmin, upload.single("file"), async (req, res) => {
  if (!req.file) return res.render("upload", { error: "CSV file required" })

  const buf = req.file.buffer.toString("utf8")
  let imported = 0,
    skipped = 0

  await new Promise((resolve) => {
    parse(buf, { columns: true, skip_empty_lines: true })
      .on("data", async (row) => {
        const raw = (row.license || row.key || row.license_key || "").trim()
        if (!raw) {
          skipped++
          return
        }
        try {
          await query(`insert into licenses (id, license_key) values ($1, $2)`, [uuidv4(), raw])
          imported++
        } catch {
          skipped++
        }
      })
      .on("end", resolve)
  })

  res.render("upload", { error: `Imported ${imported}, skipped ${skipped}` })
})

// Settings
router.get("/settings", ensureAdmin, async (req, res) => {
  const { rows } = await query("select * from settings limit 1")
  res.render("settings", { settings: rows[0], error: null })
})
router.post("/settings", ensureAdmin, express.urlencoded({ extended: true }), async (req, res) => {
  const { grace_days, max_resets, atc_block, watermark_text } = req.body
  await query(
    `update settings set grace_days=$1, max_resets=$2, atc_block=$3, watermark_text=$4, updated_at=now() where id=(select id from settings limit 1)`,
    [Number(grace_days || 7), Number(max_resets || 1), atc_block === "on", watermark_text || "Unlicensed Theme"],
  )
  res.redirect("/admin/settings")
})

// Logout
router.post("/logout", ensureAdmin, (req, res) => {
  req.session.destroy(() => res.redirect("/admin/login"))
})

export default router
