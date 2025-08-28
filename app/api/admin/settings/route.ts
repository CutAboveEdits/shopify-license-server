import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { getDb, initDb } from "@/lib/db"

async function checkAuth() {
  const cookieStore = await cookies()
  return cookieStore.get("admin_session")?.value === "authenticated"
}

export async function GET() {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    await initDb()
    const db = getDb()
    const result = await db.query("SELECT key, value FROM settings")

    const settings = result.rows.reduce(
      (acc, row) => {
        acc[row.key] = row.value
        return acc
      },
      {} as Record<string, string>,
    )

    return NextResponse.json({
      gracePeriod: Number.parseInt(settings.grace_period || "7"),
      maxResets: Number.parseInt(settings.max_resets || "3"),
      watermarkText: settings.watermark_text || "Licensed to: ",
    })
  } catch (error) {
    return NextResponse.json({ error: "Database error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { gracePeriod, maxResets, watermarkText } = await request.json()
    await initDb()
    const db = getDb()

    await db.query("UPDATE settings SET value = $1 WHERE key = $2", [gracePeriod.toString(), "grace_period"])
    await db.query("UPDATE settings SET value = $1 WHERE key = $2", [maxResets.toString(), "max_resets"])
    await db.query("UPDATE settings SET value = $1 WHERE key = $2", [watermarkText, "watermark_text"])

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: "Database error" }, { status: 500 })
  }
}
