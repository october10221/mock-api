export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getPrisma } from '@/lib/db'
import { endpointSchema } from '@/lib/validators'

export async function GET(request: NextRequest) {
  try {
    const prisma = await getPrisma()
    const searchParams = request.nextUrl.searchParams
    const resourceId = searchParams.get('resourceId')

    const endpoints = await prisma.endpoint.findMany({
      where: resourceId ? { resourceId } : undefined,
      include: {
        responses: true,
        resource: {
          include: {
            project: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json(endpoints)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch endpoints' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const prisma = await getPrisma()
    const body = await request.json()
    const validatedData = endpointSchema.parse(body)

    const endpoint = await prisma.endpoint.create({
      data: validatedData,
    })

    return NextResponse.json(endpoint, { status: 201 })
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to create endpoint' },
      { status: 500 }
    )
  }
}
