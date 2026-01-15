export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getPrisma } from '@/lib/db'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const prisma = await getPrisma()
    const { id } = await params

    const endpoint = await prisma.endpoint.findUnique({
      where: { id },
      include: {
        resource: true,
        responses: true,
      },
    })

    if (!endpoint) {
      return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 })
    }

    const exported = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      type: 'endpoint',
      data: {
        resourceName: endpoint.resource.name,
      },
      method: endpoint.method,
      path: endpoint.path,
      description: endpoint.description,
      enabled: endpoint.enabled,
      responses: endpoint.responses.map((response) => ({
        name: response.name,
        statusCode: response.statusCode,
        headers: JSON.parse(response.headers),
        body: JSON.parse(response.body),
        delay: response.delay,
        isDefault: response.isDefault,
      })),
    }

    return NextResponse.json(exported)
  } catch (error) {
    console.error('Export error:', error)
    return NextResponse.json({ error: 'Failed to export endpoint' }, { status: 500 })
  }
}

