export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { buildPreviewFromDoc, parseSpec } from '@/lib/openapi'

export async function POST(request: NextRequest) {
  try {
    const { spec } = await request.json()
    if (!spec || typeof spec !== 'string') {
      return NextResponse.json({ error: '`spec` is required' }, { status: 400 })
    }
    const doc = parseSpec(spec)
    const preview = buildPreviewFromDoc(doc)
    return NextResponse.json({ ok: true, preview })
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || 'Invalid spec' }, { status: 400 })
  }
}

