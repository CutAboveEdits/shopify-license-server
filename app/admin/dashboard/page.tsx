"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useRouter } from "next/navigation"

interface License {
  id: number
  license_key: string
  domain: string | null
  status: "active" | "inactive" | "revoked"
  created_at: string
  activated_at: string | null
  reset_count: number
}

interface Stats {
  total: number
  active: number
  inactive: number
  revoked: number
}

export default function AdminDashboard() {
  const [licenses, setLicenses] = useState<License[]>([])
  const [stats, setStats] = useState<Stats>({ total: 0, active: 0, inactive: 0, revoked: 0 })
  const [loading, setLoading] = useState(true)
  const [newLicenseKey, setNewLicenseKey] = useState("")
  const [csvData, setCsvData] = useState("")
  const [settings, setSettings] = useState({
    gracePeriod: 7,
    maxResets: 3,
    watermarkText: "Licensed to: ",
  })
  const router = useRouter()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [licensesRes, statsRes, settingsRes] = await Promise.all([
        fetch("/api/admin/licenses"),
        fetch("/api/admin/stats"),
        fetch("/api/admin/settings"),
      ])

      if (!licensesRes.ok || !statsRes.ok) {
        router.push("/admin")
        return
      }

      const licensesData = await licensesRes.json()
      const statsData = await statsRes.json()
      const settingsData = await settingsRes.json()

      setLicenses(licensesData)
      setStats(statsData)
      setSettings(settingsData)
    } catch (error) {
      console.error("Failed to fetch data:", error)
      router.push("/admin")
    } finally {
      setLoading(false)
    }
  }

  const createLicense = async () => {
    if (!newLicenseKey.trim()) return

    try {
      const response = await fetch("/api/admin/licenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ license_key: newLicenseKey }),
      })

      if (response.ok) {
        setNewLicenseKey("")
        fetchData()
      }
    } catch (error) {
      console.error("Failed to create license:", error)
    }
  }

  const importCsv = async () => {
    if (!csvData.trim()) return

    try {
      const response = await fetch("/api/admin/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvData }),
      })

      if (response.ok) {
        setCsvData("")
        fetchData()
      }
    } catch (error) {
      console.error("Failed to import CSV:", error)
    }
  }

  const updateSettings = async () => {
    try {
      await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      })
    } catch (error) {
      console.error("Failed to update settings:", error)
    }
  }

  const revokeLicense = async (id: number) => {
    try {
      await fetch(`/api/admin/licenses/${id}/revoke`, { method: "POST" })
      fetchData()
    } catch (error) {
      console.error("Failed to revoke license:", error)
    }
  }

  const resetLicense = async (id: number) => {
    try {
      await fetch(`/api/admin/licenses/${id}/reset`, { method: "POST" })
      fetchData()
    } catch (error) {
      console.error("Failed to reset license:", error)
    }
  }

  const logout = async () => {
    await fetch("/api/admin/logout", { method: "POST" })
    router.push("/admin")
  }

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">License Server Dashboard</h1>
        <Button onClick={logout} variant="outline">
          Logout
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Licenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.active}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Inactive</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{stats.inactive}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Revoked</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{stats.revoked}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="licenses" className="space-y-4">
        <TabsList>
          <TabsTrigger value="licenses">Licenses</TabsTrigger>
          <TabsTrigger value="create">Create License</TabsTrigger>
          <TabsTrigger value="import">Import CSV</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>

        <TabsContent value="licenses">
          <Card>
            <CardHeader>
              <CardTitle>License Management</CardTitle>
              <CardDescription>Manage all licenses in your system</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {licenses.map((license) => (
                  <div key={license.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="space-y-1">
                      <div className="font-mono text-sm">{license.license_key}</div>
                      <div className="text-sm text-gray-600">Domain: {license.domain || "Not activated"}</div>
                      <div className="text-xs text-gray-500">
                        Created: {new Date(license.created_at).toLocaleDateString()}
                        {license.activated_at && ` | Activated: ${new Date(license.activated_at).toLocaleDateString()}`}
                        | Resets: {license.reset_count}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          license.status === "active"
                            ? "default"
                            : license.status === "inactive"
                              ? "secondary"
                              : "destructive"
                        }
                      >
                        {license.status}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => resetLicense(license.id)}
                        disabled={license.status === "revoked"}
                      >
                        Reset
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => revokeLicense(license.id)}
                        disabled={license.status === "revoked"}
                      >
                        Revoke
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="create">
          <Card>
            <CardHeader>
              <CardTitle>Create New License</CardTitle>
              <CardDescription>Generate a new license key</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="license-key">License Key</Label>
                <Input
                  id="license-key"
                  value={newLicenseKey}
                  onChange={(e) => setNewLicenseKey(e.target.value)}
                  placeholder="Enter license key"
                />
              </div>
              <Button onClick={createLicense}>Create License</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="import">
          <Card>
            <CardHeader>
              <CardTitle>Import Licenses from CSV</CardTitle>
              <CardDescription>Bulk import licenses from CSV data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="csv-data">CSV Data</Label>
                <Textarea
                  id="csv-data"
                  value={csvData}
                  onChange={(e) => setCsvData(e.target.value)}
                  placeholder="Paste CSV data here (license_key column required)"
                  rows={10}
                />
              </div>
              <Button onClick={importCsv}>Import CSV</Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <Card>
            <CardHeader>
              <CardTitle>System Settings</CardTitle>
              <CardDescription>Configure license server settings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="grace-period">Grace Period (days)</Label>
                <Input
                  id="grace-period"
                  type="number"
                  value={settings.gracePeriod}
                  onChange={(e) => setSettings({ ...settings, gracePeriod: Number.parseInt(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="max-resets">Maximum Resets</Label>
                <Input
                  id="max-resets"
                  type="number"
                  value={settings.maxResets}
                  onChange={(e) => setSettings({ ...settings, maxResets: Number.parseInt(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="watermark">Watermark Text</Label>
                <Input
                  id="watermark"
                  value={settings.watermarkText}
                  onChange={(e) => setSettings({ ...settings, watermarkText: e.target.value })}
                />
              </div>
              <Button onClick={updateSettings}>Save Settings</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
