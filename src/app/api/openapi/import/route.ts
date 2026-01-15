export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { buildPreviewFromDoc, parseSpec } from '@/lib/openapi'
import { getPrisma } from '@/lib/db'

export async function POST(request: NextRequest) {
  try {
    const prisma = await getPrisma()
    const { spec, projectId, mode = 'create' } = await request.json()
    if (!spec || typeof spec !== 'string') {
      return NextResponse.json({ error: '`spec` is required' }, { status: 400 })
    }
    if (!projectId || typeof projectId !== 'string') {
      return NextResponse.json({ error: '`projectId` is required' }, { status: 400 })
    }

    const doc = parseSpec(spec)
    const preview = buildPreviewFromDoc(doc)

    const stats = {
      resourcesCreated: 0,
      resourcesUpdated: 0,
      endpointsCreated: 0,
      endpointsUpdated: 0,
      responsesCreated: 0,
      responsesUpdated: 0,
    }

    await prisma.$transaction(async (tx) => {
      for (const r of preview.resources) {
        // Upsert resource (find by projectId + path)
        let resource = await tx.resource.findFirst({
          where: {
            projectId,
            path: r.path,
          },
        })

        if (resource && mode === 'merge') {
          // Update existing resource
          resource = await tx.resource.update({
            where: { id: resource.id },
            data: {
              name: r.name,
              // Keep existing description if not provided
            },
          })
          stats.resourcesUpdated++
        } else if (!resource) {
          // Create new resource
          resource = await tx.resource.create({
            data: {
              projectId,
              name: r.name,
              path: r.path,
            },
          })
          stats.resourcesCreated++
        } else {
          // mode === 'create' and resource exists - create anyway with unique path
          resource = await tx.resource.create({
            data: {
              projectId,
              name: r.name,
              path: r.path,
            },
          })
          stats.resourcesCreated++
        }

        for (const e of r.endpoints) {
          // Upsert endpoint (find by resourceId + method + path)
          let endpoint = await tx.endpoint.findFirst({
            where: {
              resourceId: resource.id,
              method: e.method,
              path: e.path,
            },
            include: {
              responses: true,
            },
          })

          if (endpoint && mode === 'merge') {
            // Update existing endpoint
            endpoint = await tx.endpoint.update({
              where: { id: endpoint.id },
              data: {
                description: e.description || endpoint.description,
              },
              include: {
                responses: true,
              },
            })
            stats.endpointsUpdated++

            // Delete old responses if merging
            await tx.response.deleteMany({
              where: { endpointId: endpoint.id },
            })
          } else if (!endpoint) {
            // Create new endpoint
            endpoint = await tx.endpoint.create({
              data: {
                resourceId: resource.id,
                method: e.method as any,
                path: e.path,
                description: e.description || undefined,
              },
              include: {
                responses: true,
              },
            })
            stats.endpointsCreated++
          } else {
            // mode === 'create' and endpoint exists - skip to avoid duplicates
            stats.endpointsUpdated++
            continue
          }

          // Create all response examples
          for (const resp of e.responses) {
            await tx.response.create({
              data: {
                endpointId: endpoint.id,
                name: resp.name,
                statusCode: resp.statusCode,
                headers: JSON.stringify(resp.headers || {}),
                body: JSON.stringify(resp.body ?? {}),
                isDefault: resp.isDefault,
              },
            })
            stats.responsesCreated++
          }
        }
      }
    })

    return NextResponse.json({
      ok: true,
      preview,
      stats,
      mode
    })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || 'Import failed' }, { status: 400 })
  }
}

