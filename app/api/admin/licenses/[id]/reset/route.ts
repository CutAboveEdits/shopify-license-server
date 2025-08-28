import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { getDb, initDb } from "@/lib/db"

async function checkAuth() {
  const cookieStore = await cookies()
  return cookieStore.get("admin_session")?.value === "authenticated"
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { id } = await params
    await initDb()
    const db = getDb()

    await db.query("UPDATE licenses SET domain = NULL, status = $1, reset_count = reset_count + 1 WHERE id = $2", [
      "inactive",
      id,
    ])
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: "Database error" }, { status: 500 })
  }
}
