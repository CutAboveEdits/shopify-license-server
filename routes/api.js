import express from "express"
import { query } from "../db/index.js"

const router = express.Router()

// Health
router.get("/health", (req, res) => res.json({ ok: true }))

// Check license (GET) ?key=&domain=
router.get("/check", async (req, res) => {
  const { key, domain } = req.query
  if (!key || !domain) return res.status(400).json({ ok: false, reason: "missing_params" })

  const { rows } = await query("select * from licenses where license_key=$1", [key])
  if (!rows.length) return res.json({ ok: false, reason: "not_found" })

  const lic = rows[0]
  if (lic.status === "revoked") return res.json({ ok: false, reason: "revoked" })

  if (lic.status === "unused") {
    return res.json({ ok: true, status: "unused", assignable: true })
  }

  if (lic.status === "active" && lic.assigned_domain === domain) {
    return res.json({ ok: true, status: "active", domain })
  }

  return res.json({ ok: false, reason: "assigned_to_other_domain", assigned_domain: lic.assigned_domain })
})

// Activate license (POST) { key, domain }
router.post("/activate", express.json(), async (req, res) => {
  const { key, domain } = req.body
  if (!key || !domain) return res.status(400).json({ ok: false, reason: "missing_params" })

  const { rows } = await query("select * from licenses where license_key=$1", [key])
  if (!rows.length) return res.status(404).json({ ok: false, reason: "not_found" })

  const lic = rows[0]
  if (lic.status === "revoked") return res.status(403).json({ ok: false, reason: "revoked" })

  if (lic.status === "unused") {
    await query(
      `update licenses set status='active', assigned_domain=$1, activated_at=now(), updated_at=now() where license_key=$2`,
      [domain, key],
    )
    return res.json({ ok: true, status: "active", domain })
  }

  if (lic.status === "active" && lic.assigned_domain === domain) {
    return res.json({ ok: true, status: "active", domain })
  }

  return res.status(409).json({ ok: false, reason: "assigned_to_other_domain", assigned_domain: lic.assigned_domain })
})

// Reset domain (admin-approved flow) { key }
router.post("/reset", express.json(), async (req, res) => {
  const { key } = req.body
  if (!key) return res.status(400).json({ ok: false, reason: "missing_key" })

  const settings = await query("select * from settings limit 1")
  const { max_resets } = settings.rows[0]

  const { rows } = await query("select * from licenses where license_key=$1", [key])
  if (!rows.length) return res.status(404).json({ ok: false, reason: "not_found" })

  const lic = rows[0]
  if (lic.status === "revoked") return res.status(403).json({ ok: false, reason: "revoked" })
  if (lic.resets_used >= max_resets) return res.status(429).json({ ok: false, reason: "reset_limit_reached" })

  await query(
    `update licenses set assigned_domain=null, status='unused', resets_used=resets_used+1, updated_at=now() where license_key=$1`,
    [key],
  )
  return res.json({ ok: true, status: "unused" })
})

// Revoke (admin UI normally) { key }
router.post("/revoke", express.json(), async (req, res) => {
  const { key } = req.body
  if (!key) return res.status(400).json({ ok: false, reason: "missing_key" })

  const { rowCount } = await query(`update licenses set status='revoked', updated_at=now() where license_key=$1`, [key])
  return res.json({ ok: rowCount > 0 })
})

export default router
