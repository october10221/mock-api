'use client'

import { useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'

export default function ImportFromOpenAPIPage() {
  const params = useParams()
  const router = useRouter()
  const projectId = params.id as string

  const [spec, setSpec] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<any | null>(null)
  const [importMode, setImportMode] = useState<'create' | 'merge'>('create')
  const [importStats, setImportStats] = useState<any | null>(null)

  const canPreview = useMemo(() => Boolean(spec.trim()), [spec])

  const doPreview = async () => {
    setError(null)
    setPreview(null)
    setLoading(true)
    try {
      const res = await fetch('/api/openapi/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spec }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'Invalid spec')
      setPreview(data.preview)
    } catch (e: any) {
      setError(e.message || 'Failed to preview spec')
    } finally {
      setLoading(false)
    }
  }

  const doImport = async () => {
    if (!preview) return
    setError(null)
    setImportStats(null)
    setLoading(true)
    try {
      const res = await fetch('/api/openapi/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spec, projectId, mode: importMode }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) throw new Error(data.error || 'Import failed')
      setImportStats(data.stats)
      // Show success message for 3 seconds before redirecting
      setTimeout(() => {
        router.push(`/dashboard/projects/${projectId}`)
      }, 3000)
    } catch (e: any) {
      setError(e.message || 'Failed to import spec')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Import from OpenAPI</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Paste your OpenAPI/Swagger spec</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea
            value={spec}
            onChange={(e) => setSpec(e.target.value)}
            rows={18}
            placeholder={
              'openapi: 3.0.3\ninfo:\n  title: Sample\npaths:\n  /users:\n    get:\n      summary: List users\n      responses:\n        "200":\n          description: ok\n          content:\n            application/json:\n              schema:\n                type: array\n                items:\n                  type: object\n                  properties:\n                    id:\n                      type: string\n'
            }
          />
          <div className="flex gap-2">
            <Button onClick={doPreview} disabled={!canPreview || loading}>
              {loading ? 'Validating…' : 'Validate & Preview'}
            </Button>
            <Button variant="outline" onClick={() => setSpec('')} disabled={loading}>Clear</Button>
          </div>
          {error && <p className="text-red-600 text-sm">Error: {error}</p>}
        </CardContent>
      </Card>

      {preview && (
        <Card>
          <CardHeader>
            <CardTitle>Preview</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Import Mode Selector */}
              <div className="border rounded-md p-4 bg-gray-50">
                <label className="block text-sm font-semibold mb-2">Import Mode</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      value="create"
                      checked={importMode === 'create'}
                      onChange={(e) => setImportMode('create')}
                      className="w-4 h-4"
                    />
                    <div>
                      <span className="font-medium">Create New</span>
                      <p className="text-xs text-gray-600">Always create new resources/endpoints (may create duplicates)</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="importMode"
                      value="merge"
                      checked={importMode === 'merge'}
                      onChange={(e) => setImportMode('merge')}
                      className="w-4 h-4"
                    />
                    <div>
                      <span className="font-medium">Merge/Update</span>
                      <p className="text-xs text-gray-600">Update existing resources/endpoints if found, create if not (recommended)</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Preview Content */}
              {preview.resources?.map((r: any) => (
                <div key={r.path} className="border rounded-md p-3">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-semibold">{r.name}</span>
                    <Badge variant="outline">{r.path}</Badge>
                  </div>
                  <div className="space-y-2">
                    {r.endpoints.map((e: any, idx: number) => (
                      <div key={idx} className="border-l-2 border-gray-300 pl-3 py-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge>{e.method}</Badge>
                          <code className="text-sm">{r.path}{e.path}</code>
                        </div>
                        {e.description && (
                          <p className="text-xs text-gray-500 mb-1">{e.description}</p>
                        )}
                        <div className="ml-4 space-y-1">
                          <p className="text-xs font-semibold text-gray-600">Responses ({e.responses?.length || 0}):</p>
                          {e.responses?.map((resp: any, ridx: number) => (
                            <div key={ridx} className="flex items-center gap-2 text-xs">
                              <Badge variant={resp.isDefault ? "default" : "outline"} className="text-xs">
                                {resp.statusCode}
                              </Badge>
                              <span className="text-gray-600">{resp.name}</span>
                              {resp.isDefault && <span className="text-xs text-blue-600">(default)</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Import Success Stats */}
              {importStats && (
                <div className="border rounded-md p-4 bg-green-50 border-green-200">
                  <h3 className="font-semibold text-green-800 mb-2">✓ Import Successful!</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-600">Resources created:</span> <span className="font-semibold">{importStats.resourcesCreated}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Resources updated:</span> <span className="font-semibold">{importStats.resourcesUpdated}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Endpoints created:</span> <span className="font-semibold">{importStats.endpointsCreated}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Endpoints updated:</span> <span className="font-semibold">{importStats.endpointsUpdated}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Responses created:</span> <span className="font-semibold">{importStats.responsesCreated}</span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-600 mt-2">Redirecting to project page...</p>
                </div>
              )}

              {/* Import Button */}
              {!importStats && (
                <div className="pt-2">
                  <Button onClick={doImport} disabled={loading}>
                    {loading ? 'Importing...' : `Import into Project (${importMode === 'merge' ? 'Merge' : 'Create New'})`}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

