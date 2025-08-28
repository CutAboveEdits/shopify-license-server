import { type NextRequest, NextResponse } from "next/server"
import { getDb, initDb } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const { license_key, domain } = await request.json()

    if (!license_key || !domain) {
      return NextResponse.json({ success: false, message: "Missing parameters" }, { status: 400 })
    }

    await initDb()
    const db = getDb()

    const result = await db.query("SELECT * FROM licenses WHERE license_key = $1", [license_key])

    if (result.rows.length === 0) {
      return NextResponse.json({ success: false, message: "License not found" })
    }

    const license = result.rows[0]

    if (license.status === "revoked") {
      return NextResponse.json({ success: false, message: "License revoked" })
    }

    if (license.domain && license.domain !== domain) {
      return NextResponse.json({ success: false, message: "License already bound to different domain" })
    }

    await db.query(
      "UPDATE licenses SET domain = $1, status = $2, activated_at = CURRENT_TIMESTAMP WHERE license_key = $3",
      [domain, "active", license_key],
    )

    return NextResponse.json({
      success: true,
      message: "License activated successfully",
    })
  } catch (error) {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 })
  }
}
