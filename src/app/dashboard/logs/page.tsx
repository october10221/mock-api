"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Trash2 } from "lucide-react"

type Log = {
  id: string
  method: string
  path: string
  query: string
  headers: string
  body: string | null
  responseStatus: number
  responseBody: string | null
  intercepted: boolean
  timestamp: string
  endpoint?: {
    id: string
    resource: { id: string; name: string; path: string; project: { id: string; name: string } }
  } | null
}

export default function LogsPage() {
  const [logs, setLogs] = useState<Log[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({ method: "", path: "", limit: 100 })

  const fetchLogs = async () => {
    try {
      const params = new URLSearchParams()
      if (filter.limit) params.set("limit", String(filter.limit))
      const res = await fetch(`/api/logs?${params.toString()}`)
      const data = await res.json()
      setLogs(data)
    } catch (e) {
      // noop
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const clearLogs = async () => {
    if (!confirm("Clear all logs?")) return
    await fetch("/api/logs", { method: "DELETE" })
    fetchLogs()
  }

  const methodColor = (m: string) => {
    const map: Record<string, string> = {
      GET: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      POST: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      PUT: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      PATCH: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      DELETE: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    }
    return map[m] || "bg-gray-100 text-gray-800"
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 border-b">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16 gap-3">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <h1 className="font-semibold">Request Logs</h1>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Filters</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" onClick={fetchLogs}>Refresh</Button>
              <Button variant="ghost" onClick={clearLogs}>
                <Trash2 className="w-4 h-4 mr-2 text-red-500" /> Clear All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Method</label>
                <Input placeholder="GET/POST/..." value={filter.method} onChange={(e) => setFilter({ ...filter, method: e.target.value.toUpperCase() })} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Path contains</label>
                <Input placeholder="/api/mock" value={filter.path} onChange={(e) => setFilter({ ...filter, path: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Limit</label>
                <Input type="number" value={filter.limit} onChange={(e) => setFilter({ ...filter, limit: Number(e.target.value) })} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Requests</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {loading && <div>Loading...</div>}
            {!loading && logs
              .filter((l) => (filter.method ? l.method === filter.method : true))
              .filter((l) => (filter.path ? l.path.includes(filter.path) : true))
              .map((log) => {
                let q: any = {}
                let h: any = {}
                let b: any = null
                let rb: any = null
                try { q = JSON.parse(log.query || "{}") } catch {}
                try { h = JSON.parse(log.headers || "{}") } catch {}
                try { b = log.body ? JSON.parse(log.body) : null } catch {}
                try { rb = log.responseBody ? JSON.parse(log.responseBody) : null } catch {}
                return (
                  <div key={log.id} className="border rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <Badge className={methodColor(log.method)}>{log.method}</Badge>
                        <code className="font-mono text-sm">{log.path}</code>
                        {log.intercepted && <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">Intercepted</Badge>}
                        <Badge variant="outline">{log.responseStatus}</Badge>
                        <Link href={`/dashboard/logs/${log.id}`}>
                          <Button size="sm" variant="ghost">View Details</Button>
                        </Link>
                      </div>
                      <div className="text-xs text-gray-500">{new Date(log.timestamp).toLocaleString()}</div>
                    </div>
                    <div className="grid md:grid-cols-2 gap-2 text-xs text-gray-500">
                      <div>
                        <div className="font-medium mb-1">Query</div>
                        <pre className="bg-gray-50 dark:bg-gray-900 p-2 rounded overflow-x-auto">{JSON.stringify(q, null, 2)}</pre>
                      </div>
                      <div>
                        <div className="font-medium mb-1">Headers</div>
                        <pre className="bg-gray-50 dark:bg-gray-900 p-2 rounded overflow-x-auto">{JSON.stringify(h, null, 2)}</pre>
                      </div>
                      <div className="md:col-span-2">
                        <div className="font-medium mb-1">Body</div>
                        <pre className="bg-gray-50 dark:bg-gray-900 p-2 rounded overflow-x-auto">{b ? JSON.stringify(b, null, 2) : "-"}</pre>
                      </div>
                      <div className="md:col-span-2">
                        <div className="font-medium mb-1">Response Body</div>
                        <pre className="bg-gray-50 dark:bg-gray-900 p-2 rounded overflow-x-auto">{rb ? JSON.stringify(rb, null, 2) : "-"}</pre>
                      </div>
                    </div>
                  </div>
                )
              })}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

