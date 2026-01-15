export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { interceptor } from '@/lib/interceptor'

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await request.json()
  const { action, response } = body as { action: 'release' | 'cancel', response?: { statusCode: number; headers: Record<string, string>; body: any } }

  try {
    if (action === 'release' && response) {
      interceptor.release(id, response)
    } else if (action === 'cancel') {
      interceptor.cancel(id)
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
    }
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message ?? 'Error' }, { status: 400 })
  }
}

