import YAML from 'yaml'

export type OpenAPIPreview = {
  resources: Array<{
    name: string
    path: string
    endpoints: Array<{
      method: string
      path: string
      description?: string
      responses: Array<{
        name: string
        statusCode: number
        headers: Record<string, string>
        body: any
        isDefault: boolean
      }>
    }>
  }>
}

export function parseSpec(input: string): any {
  const text = (input || '').trim()
  if (!text) throw new Error('Spec is empty')
  // Try YAML first, then JSON
  try {
    const doc = YAML.parse(text)
    if (doc && typeof doc === 'object') return doc
  } catch {}
  try {
    const doc = JSON.parse(text)
    if (doc && typeof doc === 'object') return doc
  } catch {}
  throw new Error('Spec must be valid YAML or JSON')
}

export function ensureOpenAPI(doc: any) {
  if (!doc || typeof doc !== 'object') throw new Error('Invalid spec content')
  if (!doc.openapi && !doc.swagger) throw new Error('Document is not OpenAPI/Swagger')
  if (!doc.paths || typeof doc.paths !== 'object') throw new Error('Spec has no paths')
}

function toTitleCase(str: string) {
  return str.replace(/[-_]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).trim()
}

function extractHeaders(oasResp: any): Record<string, string> {
  const out: Record<string, string> = {}
  const headers = oasResp?.headers
  if (headers && typeof headers === 'object') {
    for (const [name, h] of Object.entries<any>(headers)) {
      const v = h?.example ?? h?.schema?.example ?? h?.schema?.default
      if (v != null) out[name] = String(v)
    }
  }
  return out
}

function pickContent(oasResp: any): any {
  const content = oasResp?.content
  if (!content || typeof content !== 'object') return undefined
  const jsonMedia = content['application/json'] || Object.values(content)[0]
  if (!jsonMedia) return undefined
  if (jsonMedia.example !== undefined) return jsonMedia.example
  const ex = jsonMedia.examples && Object.values(jsonMedia.examples)[0] as any
  if (ex && typeof ex === 'object' && 'value' in ex) return ex.value
  if (jsonMedia.schema) {
    if (jsonMedia.schema.example !== undefined) return jsonMedia.schema.example
    if (jsonMedia.schema.default !== undefined) return jsonMedia.schema.default
  }
  return undefined
}

function extractAllExamples(oasResp: any): Array<{ name: string; body: any }> {
  const content = oasResp?.content
  if (!content || typeof content !== 'object') return []

  const jsonMedia = content['application/json'] || Object.values(content)[0]
  if (!jsonMedia) return []

  const results: Array<{ name: string; body: any }> = []

  // Check for multiple examples (OpenAPI 3.0 style)
  if (jsonMedia.examples && typeof jsonMedia.examples === 'object') {
    for (const [key, ex] of Object.entries<any>(jsonMedia.examples)) {
      if (ex && typeof ex === 'object' && 'value' in ex) {
        results.push({
          name: ex.summary || ex.description || toTitleCase(key),
          body: ex.value,
        })
      }
    }
  }

  // Fallback to single example
  if (results.length === 0) {
    const singleBody = pickContent(oasResp)
    if (singleBody !== undefined) {
      results.push({
        name: 'Default',
        body: singleBody,
      })
    }
  }

  return results
}

function convertTemplated(path: string): string {
  return path.replace(/\{([^}]+)\}/g, ':$1')
}

export function buildPreviewFromDoc(doc: any): OpenAPIPreview {
  ensureOpenAPI(doc)
  const resourcesMap = new Map<string, { name: string; path: string; endpoints: any[] }>()
  const METHODS = ['get', 'post', 'put', 'patch', 'delete', 'options', 'head']

  for (const [fullPath, def] of Object.entries<any>(doc.paths)) {
    if (!def || typeof def !== 'object') continue
    const safe = String(fullPath).startsWith('/') ? String(fullPath) : `/${String(fullPath)}`
    const norm = safe.replace(/\/$/, '') // drop trailing slash
    const segments = norm.split('/').filter(Boolean)
    const first = segments[0] ?? ''
    const resourcePath = `/${first}`
    const remaining = segments.slice(1)
    const endpointPathRaw = remaining.length ? `/${remaining.join('/')}` : ''
    const endpointPath = convertTemplated(endpointPathRaw)

    const resKey = resourcePath
    if (!resourcesMap.has(resKey)) {
      resourcesMap.set(resKey, {
        name: toTitleCase(first || 'Root'),
        path: resourcePath,
        endpoints: [],
      })
    }
    const bucket = resourcesMap.get(resKey)!

    for (const m of METHODS) {
      const op = def[m]
      if (!op) continue

      const allResponses: Array<{
        name: string
        statusCode: number
        headers: Record<string, string>
        body: any
        isDefault: boolean
      }> = []

      // Iterate through all response status codes
      if (op.responses && typeof op.responses === 'object') {
        const statusCodes = Object.keys(op.responses)
          .map((k) => (k.match(/^\d+$/) ? parseInt(k, 10) : Number.NaN))
          .filter((n) => !Number.isNaN(n))
          .sort((a, b) => a - b)

        let isFirst = true
        for (const statusCode of statusCodes) {
          const resp = op.responses[String(statusCode)]
          if (!resp) continue

          const headers = extractHeaders(resp)
          const examples = extractAllExamples(resp)

          if (examples.length > 0) {
            for (const ex of examples) {
              allResponses.push({
                name: ex.name,
                statusCode,
                headers,
                body: ex.body,
                isDefault: isFirst && statusCode >= 200 && statusCode < 300,
              })
              isFirst = false
            }
          } else {
            // No examples found, create empty response
            allResponses.push({
              name: `${statusCode} Response`,
              statusCode,
              headers,
              body: {},
              isDefault: isFirst && statusCode >= 200 && statusCode < 300,
            })
            isFirst = false
          }
        }
      }

      // Ensure at least one response exists
      if (allResponses.length === 0) {
        allResponses.push({
          name: 'Default',
          statusCode: 200,
          headers: {},
          body: {},
          isDefault: true,
        })
      }

      bucket.endpoints.push({
        method: m.toUpperCase(),
        path: endpointPath,
        description: op.summary || op.description,
        responses: allResponses,
      })
    }
  }

  return { resources: Array.from(resourcesMap.values()) }
}

