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

    const result = await db.query("SELECT * FROM licenses WHERE license_key = $1", [license_key])

    if (result.rows.length === 0) {
      return NextResponse.json({ success: false, message: "License not found" })
    }

    await db.query("UPDATE licenses SET status = $1 WHERE license_key = $2", ["revoked", license_key])

    return NextResponse.json({
      success: true,
      message: "License revoked successfully",
    })
  } catch (error) {
    return NextResponse.json({ success: false, message: "Server error" }, { status: 500 })
  }
}
