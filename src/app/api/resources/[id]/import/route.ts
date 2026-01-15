export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getPrisma } from '@/lib/db'
import type { ExportedEndpoint } from '@/types/export'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const prisma = await getPrisma()
    const { id: resourceId } = await params
    const body = await request.json()

    const { data: importData, mode = 'create' } = body

    if (!importData || typeof importData !== 'object') {
      return NextResponse.json({ error: 'Invalid import data' }, { status: 400 })
    }

    const stats = {
      endpointsCreated: 0,
      endpointsUpdated: 0,
      responsesCreated: 0,
    }

    await prisma.$transaction(async (tx: any) => {
      // Check if endpoint exists (for merge mode)
      let endpoint = null
      if (mode === 'merge') {
        endpoint = await tx.endpoint.findFirst({
          where: {
            resourceId,
            method: importData.method,
            path: importData.path,
          },
        })
      }

      if (endpoint && mode === 'merge') {
        // Update existing
        endpoint = await tx.endpoint.update({
          where: { id: endpoint.id },
          data: {
            description: importData.description,
            enabled: importData.enabled ?? true,
          },
        })
        stats.endpointsUpdated++

        // Delete old responses
        await tx.response.deleteMany({
          where: { endpointId: endpoint.id },
        })
      } else {
        // Create new
        endpoint = await tx.endpoint.create({
          data: {
            resourceId,
            method: importData.method,
            path: importData.path,
            description: importData.description,
            enabled: importData.enabled ?? true,
          },
        })
        stats.endpointsCreated++
      }

      // Create responses
      for (const response of importData.responses) {
        await tx.response.create({
          data: {
            endpointId: endpoint.id,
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
    })

    return NextResponse.json({
      ok: true,
      message: 'Endpoint imported successfully',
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

