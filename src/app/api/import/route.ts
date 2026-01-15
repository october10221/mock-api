export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getPrisma } from '@/lib/db'
import type { ExportedProject, ExportedResource, ExportedEndpoint } from '@/types/export'

export async function POST(request: NextRequest) {
  try {
    const prisma = await getPrisma()
    const body = await request.json()

    const { data: importData, mode = 'create' } = body

    if (!importData || typeof importData !== 'object') {
      return NextResponse.json({ error: 'Invalid import data' }, { status: 400 })
    }

    // Detect import type
    const type = importData.type || 'project'

    if (type === 'project') {
      return await importProject(prisma, importData as ExportedProject, mode)
    }

    return NextResponse.json({ error: 'Invalid import type' }, { status: 400 })
  } catch (error: any) {
    console.error('Import error:', error)
    return NextResponse.json({
      error: 'Import failed',
      details: error?.message
    }, { status: 500 })
  }
}

async function importProject(prisma: any, data: ExportedProject, mode: string) {
  const stats = {
    projectsCreated: 0,
    resourcesCreated: 0,
    endpointsCreated: 0,
    responsesCreated: 0,
  }

  await prisma.$transaction(async (tx: any) => {
    // Create project
    const project = await tx.project.create({
      data: {
        name: data.data.name,
        description: data.data.description,
        baseUrl: data.data.baseUrl,
      },
    })
    stats.projectsCreated++

    // Create resources
    for (const resource of data.data.resources) {
      const createdResource = await tx.resource.create({
        data: {
          projectId: project.id,
          name: resource.name,
          path: resource.path,
          description: resource.description,
        },
      })
      stats.resourcesCreated++

      // Create endpoints
      for (const endpoint of resource.endpoints) {
        const createdEndpoint = await tx.endpoint.create({
          data: {
            resourceId: createdResource.id,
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
    }
  })

  return NextResponse.json({
    ok: true,
    message: 'Project imported successfully',
    stats,
  })
}

