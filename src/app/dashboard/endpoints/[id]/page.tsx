"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, Save, Trash2, Plus, Copy, Download } from "lucide-react"

// Types that match API shape
interface EndpointDetail {
  id: string
  method: string
  path: string
  description: string | null
  enabled: boolean
  resource: { id: string; name: string; path: string; project: { id: string; name: string; baseUrl: string | null } }
  responses: Array<{
    id: string
    name: string
    statusCode: number
    headers: string
    body: string
    delay: number | null
    isDefault: boolean
    createdAt: string
  }>
}

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"] as const

function useEndpoint(id: string | undefined) {
  const [data, setData] = useState<EndpointDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = async () => {
    if (!id) return
    try {
      setLoading(true)
      setError(null)
      const res = await fetch(`/api/endpoints/${id}`)
      if (!res.ok) throw new Error("Failed to fetch endpoint")
      const json = await res.json()
      setData(json)
    } catch (e: any) {
      setError(e?.message ?? "Unknown error")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refresh()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  return { data, setData, loading, error, refresh }
}

export default function EndpointPage() {
  const params = useParams()
  const endpointId = params.id as string | undefined

  const { data: endpoint, setData: setEndpoint, loading, error, refresh } = useEndpoint(endpointId)

  const [saving, setSaving] = useState(false)
  const [creatingResponse, setCreatingResponse] = useState(false)
  const [newResponse, setNewResponse] = useState({
    name: "",
    statusCode: 200,
    headers: "{}",
    body: "{}",
    delay: "",
    isDefault: false,
  })
  const [editingResponseId, setEditingResponseId] = useState<string | null>(null)
  const [editingResponseDraft, setEditingResponseDraft] = useState<{ id: string; name: string; statusCode: number; delay: string; headers: string; body: string; isDefault: boolean } | null>(null)

  const [interceptEnabled, setInterceptEnabled] = useState(false)
  const [pending, setPending] = useState<any[]>([])
  const [logs, setLogs] = useState<any[]>([])
  const [expandedLogId, setExpandedLogId] = useState<number | null>(null)
  const sseRef = useRef<EventSource | null>(null)

  const beginEditResponse = (r: { id: string; name: string; statusCode: number; delay: number | null; headers: string; body: string; isDefault: boolean }) => {
    setEditingResponseId(r.id)
    setEditingResponseDraft({
      id: r.id,
      name: r.name,
      statusCode: r.statusCode,
      delay: r.delay != null ? String(r.delay) : "",
      headers: r.headers || "{}",
      body: r.body || "{}",
      isDefault: r.isDefault,
    })
  }

  const cancelEditResponse = () => {
    setEditingResponseId(null)
    setEditingResponseDraft(null)
  }

  const saveEditedResponse = async () => {
    if (!endpoint || !editingResponseDraft) return
    try {
      const headersObj = JSON.parse(editingResponseDraft.headers || "{}")
      const bodyObj = JSON.parse(editingResponseDraft.body || "{}")
      const delayNum = editingResponseDraft.delay ? parseInt(editingResponseDraft.delay, 10) : undefined

      const res = await fetch(`/api/responses/${editingResponseDraft.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpointId: endpoint.id,
          name: editingResponseDraft.name,
          statusCode: Number(editingResponseDraft.statusCode),
          headers: headersObj,
          body: bodyObj,
          delay: delayNum,
          isDefault: editingResponseDraft.isDefault,
        }),
      })
      if (!res.ok) throw new Error("Failed to save response")
      setEditingResponseId(null)
      setEditingResponseDraft(null)
      await refresh()
    } catch (e: any) {
      alert(e?.message ?? "Invalid JSON in headers/body")
    }
  }

  const baseUrl = endpoint?.resource.project.baseUrl || ""
  const previewUrl = useMemo(() => {
    if (!endpoint) return ""
    return `/api/mock${baseUrl}${endpoint.resource.path}${endpoint.path ?? ""}`
  }, [endpoint, baseUrl])

  const methodBadgeColor = (m: string) => {
    const map: Record<string, string> = {
      GET: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      POST: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
      PUT: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
      PATCH: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      DELETE: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    }
    return map[m] || "bg-gray-100 text-gray-800"
  }

  const copyUrl = async () => {
    if (!previewUrl) return
    await navigator.clipboard.writeText(`${window.location.origin}${previewUrl}`)
    alert("URL copied")
  }

  const saveEndpoint = async () => {
    if (!endpointId || !endpoint) return
    setSaving(true)
    try {
      const res = await fetch(`/api/endpoints/${endpointId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceId: endpoint.resource.id,
          method: endpoint.method,
          path: endpoint.path ?? "",
          description: endpoint.description ?? "",
          enabled: endpoint.enabled,
        }),
      })
      if (!res.ok) throw new Error("Failed to save endpoint")
      await refresh()
    } catch (e: any) {
      alert(e?.message ?? "Failed to save")
    } finally {
      setSaving(false)
    }
  }

  const removeResponse = async (id: string) => {
    if (!confirm("Delete this response?")) return
    await fetch(`/api/responses/${id}`, { method: "DELETE" })
    await refresh()
  }

  const setDefaultResponse = async (id: string) => {
    if (!endpoint) return
    const target = endpoint.responses.find((r) => r.id === id)
    if (!target) return
    await fetch(`/api/responses/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        endpointId: endpoint.id,
        name: target.name,
        statusCode: target.statusCode,
        headers: JSON.parse(target.headers || "{}"),
        body: JSON.parse(target.body || "{}"),
        delay: target.delay ?? undefined,
        isDefault: true,
      }),
    })
    // unset others
    await Promise.all(
      endpoint.responses
        .filter((r) => r.id !== id && r.isDefault)
        .map((r) =>
          fetch(`/api/responses/${r.id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              endpointId: endpoint.id,
              name: r.name,
              statusCode: r.statusCode,
              headers: JSON.parse(r.headers || "{}"),
              body: JSON.parse(r.body || "{}"),
              delay: r.delay ?? undefined,
              isDefault: false,
            }),
          })
        )
    )
    await refresh()
  }

  const createResponse = async () => {
    if (!endpoint) return
    try {
      const headersObj = JSON.parse(newResponse.headers || "{}")
      const bodyObj = JSON.parse(newResponse.body || "{}")
      const delayNum = newResponse.delay ? parseInt(newResponse.delay, 10) : undefined

      const res = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpointId: endpoint.id,
          name: newResponse.name || "Default",
          statusCode: Number(newResponse.statusCode),
          headers: headersObj,
          body: bodyObj,
          delay: delayNum,
          isDefault: newResponse.isDefault,
        }),
      })
      if (!res.ok) throw new Error("Failed to create response")
      setCreatingResponse(false)
      setNewResponse({ name: "", statusCode: 200, headers: "{}", body: "{}", delay: "", isDefault: false })
      await refresh()
    } catch (e: any) {
      alert(e?.message ?? "Invalid JSON in headers/body")
    }
  }

  useEffect(() => {
    if (!endpoint) return

    fetch(`/api/intercept?endpointId=${endpoint.id}`)
      .then(res => res.json())
      .then(data => {
        if (data.enabled !== null) {
          setInterceptEnabled(data.enabled)
        }
      })
      .catch(() => {})

    const es = new EventSource('/api/logs/stream')
    sseRef.current = es
    es.addEventListener('log', (e: any) => {
      try {
        const data = JSON.parse(e.data)
        if (data.endpointId === endpoint.id) {
          setLogs((prev) => [{
            method: data.method,
            path: data.path,
            status: data.status,
            at: data.at,
            intercepted: !!data.intercepted,
            logId: data.logId,
            query: data.query,
            headers: data.headers,
            body: data.body,
          }, ...prev].slice(0, 200))
        }
      } catch {}
    })
    es.addEventListener('intercept-pending', (e: any) => {
      try { const data = JSON.parse(e.data); if (data.endpointId === endpoint.id) setPending((prev) => [data, ...prev]) } catch {}
    })
    es.addEventListener('intercept-released', (e: any) => {
      try { const data = JSON.parse(e.data); setPending((prev) => prev.filter(p => p.id !== data.id)) } catch {}
    })
    es.addEventListener('intercept-cancelled', (e: any) => {
      try { const data = JSON.parse(e.data); setPending((prev) => prev.filter(p => p.id !== data.id)) } catch {}
    })

    return () => { es.close(); sseRef.current = null }
  }, [endpoint?.id])

  const toggleIntercept = async () => {
    if (!endpoint) return
    const next = !interceptEnabled
    console.log('[Intercept Toggle]', { endpointId: endpoint.id, from: interceptEnabled, to: next })
    setInterceptEnabled(next)
    const res = await fetch('/api/intercept', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ endpointId: endpoint.id, enabled: next })
    })
    const data = await res.json()
    console.log('[Intercept Toggle Response]', data)
  }

  const releasePending = async (p: any, draft: { statusCode: number; headers: string; body: string }) => {
    try {
      const hdrs = JSON.parse(draft.headers || '{}')
      const body = JSON.parse(draft.body || '{}')
      // Remove from pending list immediately
      setPending((prev) => prev.filter(item => item.id !== p.id))
      await fetch(`/api/intercept/${p.id}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'release', response: { statusCode: draft.statusCode, headers: hdrs, body } })
      })
    } catch (e: any) {
      alert(e?.message ?? 'Invalid JSON')
    }
  }

  const cancelPending = async (p: any) => {
    // Remove from pending list immediately
    setPending((prev) => prev.filter(item => item.id !== p.id))
    await fetch(`/api/intercept/${p.id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'cancel' }) })
  }

  const exportEndpoint = async () => {
    if (!endpoint) return
    try {
      const res = await fetch(`/api/endpoints/${endpoint.id}/export`)
      const data = await res.json()

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${endpoint.method}-${endpoint.path.replace(/\//g, '-') || 'root'}-export.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Export failed:', error)
      alert('Export failed')
    }
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  if (error || !endpoint) return <div className="min-h-screen flex items-center justify-center">Endpoint not found</div>

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 border-b">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16 gap-3">
            <Link href={`/dashboard/projects/${endpoint.resource.project.id}`}>
              <Button variant="ghost" size="icon">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            </Link>
            <h1 className="font-semibold">
              {endpoint.resource.project.name} / {endpoint.resource.name}
            </h1>
            <div className="ml-auto flex gap-2">
              <Button variant="outline" size="sm" onClick={exportEndpoint}>
                <Download className="w-4 h-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left: endpoint editor */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-3">
                  <Badge className={methodBadgeColor(endpoint.method)}>{endpoint.method}</Badge>
                  <code className="font-mono">{endpoint.resource.project.baseUrl}{endpoint.resource.path}{endpoint.path}</code>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Method</label>
                    <select
                      className="w-full h-10 rounded-md border border-input bg-background px-3 py-2"
                      value={endpoint.method}
                      onChange={(e) => setEndpoint((prev) => prev ? { ...prev, method: e.target.value } as EndpointDetail : prev)}
                    >
                      {METHODS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Path</label>
                    <Input
                      value={endpoint.path ?? ""}
                      onChange={(e) => setEndpoint((prev) => prev ? { ...prev, path: e.target.value } as EndpointDetail : prev)}
                      placeholder="/:id or empty"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium mb-2">Description</label>
                    <Textarea
                      value={endpoint.description ?? ""}
                      onChange={(e) => setEndpoint((prev) => prev ? { ...prev, description: e.target.value } as EndpointDetail : prev)}
                      placeholder="Optional description"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      id="enabled"
                      type="checkbox"
                      checked={endpoint.enabled}
                      onChange={(e) => setEndpoint((prev) => prev ? { ...prev, enabled: e.target.checked } as EndpointDetail : prev)}
                    />
                    <label htmlFor="enabled">Enabled</label>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={saveEndpoint} disabled={saving}>
                    <Save className="w-4 h-4 mr-2" /> Save
                  </Button>
                  <Button variant="outline" onClick={copyUrl}>
                    <Copy className="w-4 h-4 mr-2" /> Copy Mock URL
                  </Button>
                  <Link href="/dashboard/logs">
                    <Button variant="outline">View Logs</Button>
                  </Link>
                  <a href={previewUrl} target="_blank" rel="noreferrer">
                    <Button variant="ghost">Open in new tab</Button>
                  </a>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Responses</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <div className="text-sm text-gray-500">Configure one or more responses; mark one as default.</div>
                  <Button onClick={() => setCreatingResponse((v) => !v)}>
                    <Plus className="w-4 h-4 mr-2" /> New Response
                  </Button>
                </div>

                {creatingResponse && (
                  <Card className="bg-gray-50 dark:bg-gray-800">
                    <CardContent className="pt-6 space-y-3">
                      <div className="grid md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm font-medium mb-1">Name</label>
                          <Input value={newResponse.name} onChange={(e) => setNewResponse({ ...newResponse, name: e.target.value })} />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1">Status Code</label>
                          <Input type="number" value={newResponse.statusCode} onChange={(e) => setNewResponse({ ...newResponse, statusCode: Number(e.target.value) })} />
                        </div>
                        <div>
                          <label className="block text-sm font-medium mb-1">Delay (ms)</label>
                          <Input type="number" value={newResponse.delay} onChange={(e) => setNewResponse({ ...newResponse, delay: e.target.value })} />
                        </div>
                        <div className="flex items-center gap-2 mt-6">
                          <input id="def" type="checkbox" checked={newResponse.isDefault} onChange={(e) => setNewResponse({ ...newResponse, isDefault: e.target.checked })} />
                          <label htmlFor="def">Default</label>
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Headers (JSON)</label>
                        <Textarea rows={4} value={newResponse.headers} onChange={(e) => setNewResponse({ ...newResponse, headers: e.target.value })} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1">Body (JSON)</label>
                        <Textarea rows={8} value={newResponse.body} onChange={(e) => setNewResponse({ ...newResponse, body: e.target.value })} />
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={createResponse}>Create</Button>
                        <Button variant="outline" onClick={() => setCreatingResponse(false)}>Cancel</Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <div className="space-y-2">
                  {endpoint.responses.length === 0 && (
                    <div className="text-sm text-gray-500">No responses yet.</div>
                  )}
                  {endpoint.responses.map((r) => {
                    let headersObj: any = {}
                    let bodyObj: any = {}
                    try { headersObj = JSON.parse(r.headers || "{}") } catch {}
                    try { bodyObj = JSON.parse(r.body || "{}") } catch {}

                    const isEditing = editingResponseId === r.id

                    return (
                      <div key={r.id} className="border rounded-lg p-3 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {isEditing ? (
                              <Input
                                className="w-40"
                                value={editingResponseDraft?.name ?? ""}
                                onChange={(e) => setEditingResponseDraft((prev) => prev ? { ...prev, name: e.target.value } : prev)}
                              />
                            ) : (
                              <span className="font-medium">{r.name}</span>
                            )}
                            {r.isDefault && <Badge variant="outline">Default</Badge>}
                            {isEditing ? (
                              <Input
                                type="number"
                                className="w-24"
                                value={editingResponseDraft?.statusCode ?? r.statusCode}
                                onChange={(e) => setEditingResponseDraft((prev) => prev ? { ...prev, statusCode: Number(e.target.value) } : prev)}
                              />
                            ) : (
                              <Badge className="bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-100">{r.statusCode}</Badge>
                            )}
                          </div>
                          <div className="flex gap-2">
                            {!r.isDefault && !isEditing && (
                              <Button size="sm" variant="outline" onClick={() => setDefaultResponse(r.id)}>Set Default</Button>
                            )}
                            {!isEditing && (
                              <Button size="sm" variant="outline" onClick={() => beginEditResponse(r)}>Edit</Button>
                            )}
                            {isEditing && (
                              <>
                                <Button size="sm" onClick={saveEditedResponse}>Save</Button>
                                <Button size="sm" variant="outline" onClick={cancelEditResponse}>Cancel</Button>
                              </>
                            )}
                            <Button size="icon" variant="ghost" onClick={() => removeResponse(r.id)}>
                              <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                          </div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-2 text-xs text-gray-500">
                          <div>
                            <div className="font-medium mb-1">Headers</div>
                            {isEditing ? (
                              <Textarea
                                rows={4}
                                value={editingResponseDraft?.headers ?? JSON.stringify(headersObj, null, 2)}
                                onChange={(e) => setEditingResponseDraft((prev) => prev ? { ...prev, headers: e.target.value } : prev)}
                              />
                            ) : (
                              <pre className="bg-gray-50 dark:bg-gray-900 p-2 rounded overflow-x-auto">{JSON.stringify(headersObj, null, 2)}</pre>
                            )}
                          </div>
                          <div>
                            <div className="font-medium mb-1">Body</div>
                            {isEditing ? (
                              <Textarea
                                rows={8}
                                value={editingResponseDraft?.body ?? JSON.stringify(bodyObj, null, 2)}
                                onChange={(e) => setEditingResponseDraft((prev) => prev ? { ...prev, body: e.target.value } : prev)}
                              />
                            ) : (
                              <pre className="bg-gray-50 dark:bg-gray-900 p-2 rounded overflow-x-auto">{JSON.stringify(bodyObj, null, 2)}</pre>
                            )}
                          </div>
                          <div className="md:col-span-2 flex items-center gap-3">
                            <label className="text-xs font-medium">Delay (ms)</label>
                            {isEditing ? (
                              <Input
                                type="number"
                                className="w-32"
                                value={editingResponseDraft?.delay ?? (r.delay != null ? String(r.delay) : "")}
                                onChange={(e) => setEditingResponseDraft((prev) => prev ? { ...prev, delay: e.target.value } : prev)}
                              />
                            ) : (
                              <span>{r.delay != null ? r.delay : '-'}</span>
                            )}
                            {isEditing && (
                              <div className="flex items-center gap-2 ml-4">
                                <input
                                  id={`def-${r.id}`}
                                  type="checkbox"
                                  checked={editingResponseDraft?.isDefault ?? r.isDefault}
                                  onChange={(e) => setEditingResponseDraft((prev) => prev ? { ...prev, isDefault: e.target.checked } : prev)}
                                />
                                <label htmlFor={`def-${r.id}`}>Default</label>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right: realtime logs + intercept control */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Realtime Logs</span>
                  <div className="flex gap-2">
                    <Link href="/dashboard/logs">
                      <Button size="sm" variant="outline">View All</Button>
                    </Link>
                    <Button size="sm" variant="outline" onClick={() => setLogs([])}>Clear</Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-[400px] overflow-auto space-y-2">
                  {logs.length === 0 && <div className="text-sm text-gray-500">No logs yet.</div>}
                  {logs.map((l, idx) => {
                    const isExpanded = expandedLogId === idx
                    return (
                      <div key={idx} className="text-xs border rounded">
                        <div
                          className="p-2 flex items-center gap-2 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                          onClick={() => setExpandedLogId(isExpanded ? null : idx)}
                        >
                          <Badge className={methodBadgeColor(l.method)}>{l.method}</Badge>
                          <code className="font-mono flex-1">{l.path}</code>
                          {l.intercepted && <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">Intercepted</Badge>}
                          <Badge variant="outline">{l.status}</Badge>
                          <span className="text-gray-500">{new Date(l.at).toLocaleTimeString()}</span>
                          <span className="text-gray-400">{isExpanded ? '▼' : '▶'}</span>
                        </div>
                        {isExpanded && (
                          <div className="p-3 border-t bg-gray-50 dark:bg-gray-900 space-y-2">
                            <div>
                              <div className="font-medium mb-1">Request Details</div>
                              <div className="text-gray-600 dark:text-gray-400">Path: {l.path}</div>
                              <div className="text-gray-600 dark:text-gray-400">Method: {l.method}</div>
                              <div className="text-gray-600 dark:text-gray-400">Status: {l.status}</div>
                              <div className="text-gray-600 dark:text-gray-400">Time: {new Date(l.at).toLocaleString()}</div>
                            </div>
                            <Link href={`/dashboard/logs/${l.logId || idx}`}>
                              <Button size="sm" variant="outline">View Full Details</Button>
                            </Link>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Intercept Requests</span>
                  <div className="flex items-center gap-2">
                    <input id="toggle-intercept" type="checkbox" checked={interceptEnabled} onChange={toggleIntercept} />
                    <label htmlFor="toggle-intercept">Enable for this endpoint</label>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {pending.length === 0 ? (
                  <div className="text-sm text-gray-500">No pending requests.</div>
                ) : (
                  <div className="space-y-3">
                    {pending.map((p) => (
                      <InterceptItem key={p.id} p={p} onRelease={releasePending} onCancel={cancelPending} endpoint={endpoint} />
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  )
}

function InterceptItem({ p, onRelease, onCancel, endpoint }: { p: any, onRelease: (p: any, draft: { statusCode: number; headers: string; body: string }) => void, onCancel: (p: any) => void, endpoint: EndpointDetail }) {
  const [draft, setDraft] = useState(() => {
    // Prefill with default response or first response
    let defaultResp = endpoint.responses.find(r => r.isDefault)
    if (!defaultResp && endpoint.responses.length > 0) {
      defaultResp = endpoint.responses[0]
    }
    if (defaultResp) {
      return {
        statusCode: defaultResp.statusCode,
        headers: defaultResp.headers || '{}',
        body: defaultResp.body || '{}',
      }
    }
    return { statusCode: 200, headers: '{}', body: '{}' }
  })

  useEffect(() => {
    // Reset to default response when new pending arrives
    let defaultResp = endpoint.responses.find(r => r.isDefault)
    if (!defaultResp && endpoint.responses.length > 0) {
      defaultResp = endpoint.responses[0]
    }
    if (defaultResp) {
      setDraft({
        statusCode: defaultResp.statusCode,
        headers: defaultResp.headers || '{}',
        body: defaultResp.body || '{}',
      })
    } else {
      setDraft({ statusCode: 200, headers: '{}', body: '{}' })
    }
  }, [p?.id, endpoint.responses])

  return (
    <div className="border rounded p-3">
      <div className="text-xs text-gray-500 mb-2">{p.method} {p.path}</div>
      <div className="grid md:grid-cols-2 gap-2">
        <div>
          <label className="block text-xs font-medium mb-1">Headers (JSON)</label>
          <Textarea rows={4} value={draft.headers} onChange={(e) => setDraft({ ...draft, headers: e.target.value })} />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1">Body (JSON)</label>
          <Textarea rows={4} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
        </div>
      </div>
      <div className="flex items-center gap-2 mt-2">
        <label className="text-xs">Status</label>
        <Input type="number" className="w-24" value={draft.statusCode} onChange={(e) => setDraft({ ...draft, statusCode: Number(e.target.value) })} />
        <div className="ml-auto flex gap-2">
          <Button size="sm" onClick={() => onRelease(p, draft)}>Release</Button>
          <Button size="sm" variant="outline" onClick={() => onCancel(p)}>Cancel</Button>
        </div>
      </div>
    </div>
  )
}
