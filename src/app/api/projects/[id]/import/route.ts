export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getPrisma } from '@/lib/db'
import type { ExportedResource } from '@/types/export'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const prisma = await getPrisma()
    const { id: projectId } = await params
    const body = await request.json()

    const { data: importData, mode = 'create' } = body

    if (!importData || typeof importData !== 'object') {
      return NextResponse.json({ error: 'Invalid import data' }, { status: 400 })
    }

    const stats = {
      resourcesCreated: 0,
      resourcesUpdated: 0,
      endpointsCreated: 0,
      responsesCreated: 0,
    }

    await prisma.$transaction(async (tx: any) => {
      // Check if resource exists (for merge mode)
      let resource = null
      if (mode === 'merge') {
        resource = await tx.resource.findFirst({
          where: {
            projectId,
            path: importData.path,
          },
        })
      }

      if (resource && mode === 'merge') {
        // Update existing
        resource = await tx.resource.update({
          where: { id: resource.id },
          data: {
            name: importData.name,
            description: importData.description,
          },
        })
        stats.resourcesUpdated++

        // Delete old endpoints (will cascade to responses)
        await tx.endpoint.deleteMany({
          where: { resourceId: resource.id },
        })
      } else {
        // Create new
        resource = await tx.resource.create({
          data: {
            projectId,
            name: importData.name,
            path: importData.path,
            description: importData.description,
          },
        })
        stats.resourcesCreated++
      }

      // Create endpoints
      for (const endpoint of importData.endpoints) {
        const createdEndpoint = await tx.endpoint.create({
          data: {
            resourceId: resource.id,
            method: endpoint.method,
            path: endpoint.path,
            description: endpoint.description,
            enabled: endpoint.enabled ?? true,
          },
        })
        stats.endpointsCreated++

        // Create responses
        for (const response of endpoint.responses) {
          await tx.response.create({
            data: {
              endpointId: createdEndpoint.id,
              name: response.name,
              statusCode: response.statusCode,
              headers: JSON.stringify(response.headers || {}),
              body: JSON.stringify(response.body ?? {}),
              delay: response.delay,
              isDefault: response.isDefault,
            },
          })
          stats.responsesCreated++
        }
      }
    })

    return NextResponse.json({
      ok: true,
      message: 'Resource imported successfully',
      stats,
    })
  } catch (error: any) {
    console.error('Import error:', error)
    return NextResponse.json({
      error: 'Import failed',
      details: error?.message
    }, { status: 500 })
  }
}

