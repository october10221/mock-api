'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Upload } from 'lucide-react'

export default function ImportPage() {
  const router = useRouter()
  const [jsonData, setJsonData] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<any | null>(null)

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const text = event.target?.result as string
      setJsonData(text)
      try {
        const parsed = JSON.parse(text)
        setPreview(parsed)
        setError(null)
      } catch (err) {
        setError('Invalid JSON format')
        setPreview(null)
      }
    }
    reader.readAsText(file)
  }

  const handlePaste = (text: string) => {
    setJsonData(text)
    try {
      const parsed = JSON.parse(text)
      setPreview(parsed)
      setError(null)
    } catch (err) {
      setError('Invalid JSON format')
      setPreview(null)
    }
  }

  const handleImport = async () => {
    if (!preview) return

    setLoading(true)
    setError(null)

    try {
      const type = preview.type || 'project'
      let url = ''
      let body: any = { data: preview, mode: 'create' }

      if (type === 'project') {
        url = '/api/import'
      } else {
        setError('Please specify projectId or resourceId for resource/endpoint imports')
        setLoading(false)
        return
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const result = await res.json()

      if (result.ok) {
        alert(`Import successful!\n\n${JSON.stringify(result.stats, null, 2)}`)
        router.push('/dashboard')
      } else {
        setError(result.error || 'Import failed')
      }
    } catch (err: any) {
      setError(err.message || 'Import failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Import Data</h1>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload or Paste JSON Export File</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Upload File</label>
            <input
              type="file"
              accept="application/json"
              onChange={handleFileUpload}
              className="block w-full text-sm text-gray-500
                file:mr-4 file:py-2 file:px-4
                file:rounded file:border-0
                file:text-sm file:font-semibold
                file:bg-blue-50 file:text-blue-700
                hover:file:bg-blue-100"
            />
          </div>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-2 text-gray-500">Or paste JSON</span>
            </div>
          </div>

          <Textarea
            value={jsonData}
            onChange={(e) => handlePaste(e.target.value)}
            rows={18}
            placeholder='Paste exported JSON here...'
            className="font-mono text-sm"
          />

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
              <div className="flex items-center gap-2">
                <Badge variant="outline">{preview.type || 'unknown'}</Badge>
                <Badge variant="outline">Version: {preview.version || 'unknown'}</Badge>
              </div>

              {preview.type === 'project' && (
                <div>
                  <h3 className="font-semibold text-lg">{preview.data.name}</h3>
                  {preview.data.description && (
                    <p className="text-sm text-gray-600">{preview.data.description}</p>
                  )}
                  {preview.data.baseUrl && (
                    <p className="text-sm text-gray-500">Base URL: {preview.data.baseUrl}</p>
                  )}
                  <div className="mt-4 space-y-2">
                    <p className="text-sm font-medium">
                      Contains:
                    </p>
                    <ul className="list-disc list-inside text-sm space-y-1">
                      <li>{preview.data.resources.length} resource(s)</li>
                      <li>
                        {preview.data.resources.reduce((sum: number, r: any) => sum + r.endpoints.length, 0)} endpoint(s)
                      </li>
                      <li>
                        {preview.data.resources.reduce(
                          (sum: number, r: any) =>
                            sum + r.endpoints.reduce((eSum: number, e: any) => eSum + e.responses.length, 0),
                          0
                        )} response(s)
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {preview.type === 'resource' && (
                <div>
                  <h3 className="font-semibold text-lg">{preview.name}</h3>
                  <p className="text-sm text-gray-500">Path: {preview.path}</p>
                  {preview.description && (
                    <p className="text-sm text-gray-600">{preview.description}</p>
                  )}
                  <div className="mt-4 space-y-2">
                    <p className="text-sm font-medium">Contains:</p>
                    <ul className="list-disc list-inside text-sm space-y-1">
                      <li>{preview.endpoints.length} endpoint(s)</li>
                      <li>
                        {preview.endpoints.reduce((sum: number, e: any) => sum + e.responses.length, 0)} response(s)
                      </li>
                    </ul>
                  </div>
                </div>
              )}

              {preview.type === 'endpoint' && (
                <div>
                  <div className="flex items-center gap-2">
                    <Badge>{preview.method}</Badge>
                    <code className="text-sm">{preview.path}</code>
                  </div>
                  {preview.description && (
                    <p className="text-sm text-gray-600 mt-2">{preview.description}</p>
                  )}
                  <div className="mt-4">
                    <p className="text-sm font-medium">Contains:</p>
                    <p className="text-sm">{preview.responses.length} response(s)</p>
                  </div>
                </div>
              )}

              <div className="pt-4">
                <Button onClick={handleImport} disabled={loading || !preview}>
                  <Upload className="w-4 h-4 mr-2" />
                  {loading ? 'Importing...' : 'Import'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

