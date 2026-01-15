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
    const log = await prisma.requestLog.findUnique({
      where: { id },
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
    })

    if (!log) {
      return NextResponse.json(
        { error: 'Log not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(log)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch log' },
      { status: 500 }
    )
  }
}

