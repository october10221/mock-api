"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft } from "lucide-react"

type LogDetail = {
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
    method: string
    path: string
    resource: { id: string; name: string; path: string; project: { id: string; name: string } }
  } | null
}

export default function LogDetailPage() {
  const params = useParams()
  const logId = params.id as string | undefined

  const [log, setLog] = useState<LogDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!logId) return
    fetch(`/api/logs/${logId}`)
      .then(res => res.json())
      .then(data => setLog(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [logId])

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

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  if (!log) return <div className="min-h-screen flex items-center justify-center">Log not found</div>

  let q: any = {}
  let h: any = {}
  let b: any = null
  let rb: any = null
  try { q = JSON.parse(log.query || "{}") } catch {}
  try { h = JSON.parse(log.headers || "{}") } catch {}
  try { b = log.body ? JSON.parse(log.body) : null } catch {}
  try { rb = log.responseBody ? JSON.parse(log.responseBody) : null } catch {}

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 border-b">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16 gap-3">
            <Link href="/dashboard/logs">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <h1 className="font-semibold">Request Log Detail</h1>
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <Badge className={methodColor(log.method)}>{log.method}</Badge>
              <code className="font-mono">{log.path}</code>
              {log.intercepted && <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">Intercepted</Badge>}
              <Badge variant="outline">{log.responseStatus}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="text-sm font-medium text-gray-500 mb-1">Timestamp</div>
              <div>{new Date(log.timestamp).toLocaleString()}</div>
            </div>
            {log.endpoint && (
              <div>
                <div className="text-sm font-medium text-gray-500 mb-1">Endpoint</div>
                <div className="flex items-center gap-2">
                  <span>{log.endpoint.resource.project.name} / {log.endpoint.resource.name}</span>
                  <Link href={`/dashboard/endpoints/${log.endpoint.id}`}>
                    <Button size="sm" variant="outline">View Endpoint</Button>
                  </Link>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Request Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="text-sm font-medium mb-2">Query Parameters</div>
              <pre className="bg-gray-50 dark:bg-gray-900 p-3 rounded overflow-x-auto text-sm">{JSON.stringify(q, null, 2)}</pre>
            </div>
            <div>
              <div className="text-sm font-medium mb-2">Headers</div>
              <pre className="bg-gray-50 dark:bg-gray-900 p-3 rounded overflow-x-auto text-sm">{JSON.stringify(h, null, 2)}</pre>
            </div>
            <div>
              <div className="text-sm font-medium mb-2">Body</div>
              <pre className="bg-gray-50 dark:bg-gray-900 p-3 rounded overflow-x-auto text-sm">{b ? JSON.stringify(b, null, 2) : "No body"}</pre>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Response Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="text-sm font-medium mb-2">Status Code</div>
              <Badge variant="outline" className="text-base">{log.responseStatus}</Badge>
            </div>
            <div>
              <div className="text-sm font-medium mb-2">Response Body</div>
              <pre className="bg-gray-50 dark:bg-gray-900 p-3 rounded overflow-x-auto text-sm">{rb ? JSON.stringify(rb, null, 2) : "No response body"}</pre>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

