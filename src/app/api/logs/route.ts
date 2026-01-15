export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getPrisma } from '@/lib/db'

export async function GET(request: NextRequest) {
  try {
    const prisma = await getPrisma()
    const searchParams = request.nextUrl.searchParams
    const endpointId = searchParams.get('endpointId')
    const limit = searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 100

    const logs = await prisma.requestLog.findMany({
      where: endpointId ? { endpointId } : undefined,
      include: {
        endpoint: {
          include: {
            resource: {
              include: {
                project: true,
              },
            },
          },
        },
      },
      orderBy: {
        timestamp: 'desc',
      },
      take: limit,
    })

    return NextResponse.json(logs)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch logs' },
      { status: 500 }
    )
  }
}

export async function DELETE() {
  try {
    const prisma = await getPrisma()
    await prisma.requestLog.deleteMany({})
    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to clear logs' },
      { status: 500 }
    )
  }
}
