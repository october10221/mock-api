export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { getPrisma } from '@/lib/db'
import { responseSchema } from '@/lib/validators'

export async function GET(request: NextRequest) {
  try {
    const prisma = await getPrisma()
    const searchParams = request.nextUrl.searchParams
    const endpointId = searchParams.get('endpointId')

    const responses = await prisma.response.findMany({
      where: endpointId ? { endpointId } : undefined,
      include: {
        endpoint: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return NextResponse.json(responses)
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch responses' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const prisma = await getPrisma()
    const body = await request.json()
    const { headers, body: responseBody, ...rest } = body

    const validatedData = responseSchema.parse(rest)

    const response = await prisma.response.create({
      data: {
        ...validatedData,
        headers: JSON.stringify(headers || {}),
        body: JSON.stringify(responseBody || {}),
      },
    })

    return NextResponse.json(response, { status: 201 })
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: 'Failed to create response' },
      { status: 500 }
    )
  }
}
