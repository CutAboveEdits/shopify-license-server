import { type NextRequest, NextResponse } from "next/server"
import { getDb, initDb } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const { license_key } = await request.json()

    if (!license_key) {
      return NextResponse.json({ success: false, message: "Missing license key" }, { status: 400 })
    }

    await initDb()
    const db = getDb()

    // Get settings
    const settingsResult = await db.query("SELECT key, value FROM settings")
    const settings = settingsResult.rows.reduce(
      (acc, row) => {
        acc[row.key] = row.value
        return acc
      },
      {} as Record<string, string>,
    )

    const maxResets = Number.parseInt(settings.max_resets || "3")

    const result = await db.query("SELECT * FROM licenses WHERE license_key = $1", [license_key])

    if (result.rows.length === 0) {
      return NextResponse.json({ success: false, message: "License not found" })
    }

    const license = result.rows[0]

    if (license.status === "revoked") {
      return NextResponse.json({ success: false, message: "License revoked" })
    }

    if (license.reset_count >= maxResets) {
      return NextResponse.json({ success: false, message: "Maximum resets exceeded" })
    }

    await db.query(
      "UPDATE licenses SET domain = NULL, status = $1, reset_count = reset_count + 1 WHERE license_key = $2",
      ["inactive", license_key],
    )

    return NextResponse.json({
      success: true,
      message: "License reset successfully",
    })
  } catch (error) {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 })
  }
}
