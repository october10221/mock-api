export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { interceptor } from '@/lib/interceptor'

export async function GET(request: NextRequest) {
  const search = request.nextUrl.searchParams
  const endpointId = search.get('endpointId') || undefined

  // Return both pendings and enabled status
  const pendings = interceptor.list(endpointId)
  const enabled = endpointId ? interceptor.isEnabled(endpointId) : null

  return NextResponse.json({ pendings, enabled })
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  const { endpointId, enabled } = body as { endpointId: string; enabled: boolean }
  console.log('[API /api/intercept POST]', { endpointId, enabled })
  interceptor.setEnabled(endpointId, enabled)
  console.log('[API /api/intercept POST] isEnabled now:', interceptor.isEnabled(endpointId))
  return NextResponse.json({ success: true })
}
