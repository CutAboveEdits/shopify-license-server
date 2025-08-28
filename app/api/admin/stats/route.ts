import { NextResponse } from "next/server"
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

    const result = await db.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
        COUNT(CASE WHEN status = 'inactive' THEN 1 END) as inactive,
        COUNT(CASE WHEN status = 'revoked' THEN 1 END) as revoked
      FROM licenses
    `)

    return NextResponse.json({
      total: Number.parseInt(result.rows[0].total),
      active: Number.parseInt(result.rows[0].active),
      inactive: Number.parseInt(result.rows[0].inactive),
      revoked: Number.parseInt(result.rows[0].revoked),
    })
  } catch (error) {
    return NextResponse.json({ error: "Database error" }, { status: 500 })
  }
}
