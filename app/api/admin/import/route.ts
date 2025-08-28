import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"
import { getDb, initDb } from "@/lib/db"

async function checkAuth() {
  const cookieStore = await cookies()
  return cookieStore.get("admin_session")?.value === "authenticated"
}

export async function POST(request: NextRequest) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { csvData } = await request.json()
    await initDb()
    const db = getDb()

    const lines = csvData.trim().split("\n")
    const headers = lines[0].split(",").map((h: string) => h.trim().toLowerCase())
    const licenseKeyIndex = headers.indexOf("license_key")

    if (licenseKeyIndex === -1) {
      return NextResponse.json({ error: "CSV must contain license_key column" }, { status: 400 })
    }

    let imported = 0
    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(",")
      const licenseKey = values[licenseKeyIndex]?.trim()

      if (licenseKey) {
        try {
          await db.query("INSERT INTO licenses (license_key) VALUES ($1)", [licenseKey])
          imported++
        } catch (error) {
          // Skip duplicates
        }
      }
    }

    return NextResponse.json({ imported })
  } catch (error) {
    return NextResponse.json({ error: "Import error" }, { status: 500 })
  }
}
