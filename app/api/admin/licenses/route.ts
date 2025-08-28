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
    const result = await db.query("SELECT * FROM licenses ORDER BY created_at DESC")
    return NextResponse.json(result.rows)
  } catch (error) {
    return NextResponse.json({ error: "Database error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { license_key } = await request.json()
    await initDb()
    const db = getDb()

    const result = await db.query("INSERT INTO licenses (license_key) VALUES ($1) RETURNING *", [license_key])

    return NextResponse.json(result.rows[0])
  } catch (error) {
    return NextResponse.json({ error: "Database error" }, { status: 500 })
  }
}
