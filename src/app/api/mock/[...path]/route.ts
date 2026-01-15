export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getPrisma } from '@/lib/db'
import { interceptor, broadcast } from '@/lib/interceptor'

function matchPath(pattern: string, path: string): Record<string, string> | null {
  const params: Record<string, string> = {}

  // Convert pattern like "/users/:id" to regex
  const regexPattern = pattern
    .replace(/:[^/]+/g, '([^/]+)')
    .replace(/\//g, '\\/')

  const regex = new RegExp(`^${regexPattern}$`)
  const match = path.match(regex)

  if (!match) return null

  // Extract param names
  const paramNames = [...pattern.matchAll(/:([^/]+)/g)].map(m => m[1])

  // Map values to param names
  paramNames.forEach((name, index) => {
    params[name] = match[index + 1]
  })

  return params
}

async function findMatchingEndpoint(method: string, fullPath: string) {
  const prisma = await getPrisma()

  // Get all enabled endpoints with their relations
  const endpoints = await prisma.endpoint.findMany({
    where: { enabled: true },
    include: {
      resource: {
        include: {
          project: true,
        },
      },
      responses: true,
    },
  })

  // Separate static and dynamic endpoints for prioritized matching
  const staticMatches: Array<{ endpoint: any; params: Record<string, string> }> = []
  const dynamicMatches: Array<{ endpoint: any; params: Record<string, string> }> = []

  for (const endpoint of endpoints) {
    const project = endpoint.resource.project
    const resource = endpoint.resource

    // Build full path: baseUrl + resourcePath + endpointPath
    const baseUrl = project.baseUrl || ''
    const resourcePath = resource.path
    const endpointPath = endpoint.path || ''
    const fullEndpointPath = `${baseUrl}${resourcePath}${endpointPath}`

    // Check if method matches
    if (endpoint.method !== method) continue

    // Check if path matches (with params)
    const params = matchPath(fullEndpointPath, fullPath)
    if (params !== null) {
      // Determine if this is a static or dynamic match
      const isDynamic = fullEndpointPath.includes(':')

      if (isDynamic) {
        dynamicMatches.push({ endpoint, params })
      } else {
        staticMatches.push({ endpoint, params })
      }
    }
  }

  // Prioritize exact static matches over dynamic matches
  if (staticMatches.length > 0) {
    return staticMatches[0]
  }

  if (dynamicMatches.length > 0) {
    return dynamicMatches[0]
  }

  return null
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return handleMockRequest(request, 'GET', params)
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return handleMockRequest(request, 'POST', params)
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return handleMockRequest(request, 'PUT', params)
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return handleMockRequest(request, 'PATCH', params)
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  return handleMockRequest(request, 'DELETE', params)
}

async function handleMockRequest(
  request: NextRequest,
  method: string,
  params: Promise<{ path: string[] }>
) {
  try {
    const prisma = await getPrisma()
    const { path } = await params
    const fullPath = '/' + path.join('/')

    // Parse request data
    const query = Object.fromEntries(request.nextUrl.searchParams)
    const headers = Object.fromEntries(request.headers)
    let body = null

    try {
      if (request.body && ['POST', 'PUT', 'PATCH'].includes(method)) {
        body = await request.json()
      }
    } catch {
      // Body might not be JSON or might be empty
    }

    // Find matching endpoint
    const match = await findMatchingEndpoint(method, fullPath)

    if (!match) {
      // Log the request even if no endpoint found
      await prisma.requestLog.create({
        data: {
          method,
          path: fullPath,
          query: JSON.stringify(query),
          headers: JSON.stringify(headers),
          body: body ? JSON.stringify(body) : null,
          responseStatus: 404,
          responseBody: JSON.stringify({ error: 'Endpoint not found' }),
        },
      })

      return NextResponse.json(
        { error: 'Mock endpoint not found', path: fullPath, method },
        { status: 404 }
      )
    }

    const { endpoint, params: pathParams } = match

    const isIntercepting = interceptor.isEnabled(endpoint.id)
    console.log('[Mock Handler]', { endpointId: endpoint.id, isIntercepting, method, path: fullPath })

    if (isIntercepting) {
      // Create pending and wait for manual release
      const { pending, wait } = interceptor.createPending({
        endpointId: endpoint.id,
        method,
        path: fullPath,
        query,
        headers,
        body,
      })
      broadcast.emit('intercept-pending', pending)
      const released = await wait()

      // Replace path params in released response body
      let releasedBody = released.body
      if (pathParams && Object.keys(pathParams).length > 0) {
        let bodyStr = JSON.stringify(releasedBody)
        Object.entries(pathParams).forEach(([key, value]) => {
          bodyStr = bodyStr.replace(new RegExp(`{{${key}}}`, 'g'), value)
        })
        releasedBody = JSON.parse(bodyStr)
      }

      const log = await prisma.requestLog.create({
        data: {
          endpointId: endpoint.id,
          method,
          path: fullPath,
          query: JSON.stringify(query),
          headers: JSON.stringify(headers),
          body: body ? JSON.stringify(body) : null,
          responseStatus: released.statusCode,
          responseBody: JSON.stringify(releasedBody),
          intercepted: true,
        },
      })

      // Notify UI the pending is released and emit a single consolidated log with id
      broadcast.emit('intercept-released', { id: pending.id })
      broadcast.emit('log', {
        endpointId: endpoint.id,
        method,
        path: fullPath,
        status: released.statusCode,
        at: Date.now(),
        intercepted: true,
        logId: log.id,
        query,
        headers,
        body,
        responseBody: releasedBody,
      })

      return NextResponse.json(releasedBody, {
        status: released.statusCode,
        headers: released.headers,
      })
    }

    // Get default response or first response
    let response = endpoint.responses.find((r: any) => r.isDefault)
    if (!response && endpoint.responses.length > 0) {
      response = endpoint.responses[0]
    }

    if (!response) {
      return NextResponse.json(
        { error: 'No response configured for this endpoint' },
        { status: 500 }
      )
    }

    // Parse response data
    const responseHeaders = JSON.parse(response.headers)
    let responseBody = JSON.parse(response.body)

    // Replace path params in response body (simple implementation)
    if (pathParams && Object.keys(pathParams).length > 0) {
      let bodyStr = JSON.stringify(responseBody)
      Object.entries(pathParams).forEach(([key, value]) => {
        bodyStr = bodyStr.replace(new RegExp(`{{${key}}}`, 'g'), value)
      })
      responseBody = JSON.parse(bodyStr)
    }

    // Apply delay if specified
    if (response.delay && response.delay > 0) {
      await new Promise(resolve => setTimeout(resolve, response.delay!))
    }

    // Persist once, then emit a single log event with id
    const log = await prisma.requestLog.create({
      data: {
        endpointId: endpoint.id,
        method,
        path: fullPath,
        query: JSON.stringify(query),
        headers: JSON.stringify(headers),
        body: body ? JSON.stringify(body) : null,
        responseStatus: response.statusCode,
        responseBody: JSON.stringify(responseBody),
        intercepted: false,
      },
    })

    broadcast.emit('log', {
      endpointId: endpoint.id,
      method,
      path: fullPath,
      status: response.statusCode,
      at: Date.now(),
      intercepted: false,
      logId: log.id,
      query,
      headers,
      body,
      responseBody: responseBody,
    })

    return NextResponse.json(responseBody, {
      status: response.statusCode,
      headers: responseHeaders,
    })

  } catch (error) {
    console.error('Mock API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
