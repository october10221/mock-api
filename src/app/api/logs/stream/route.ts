export const runtime = 'nodejs'

import { NextRequest } from 'next/server'
import { broadcast } from '@/lib/interceptor'

export async function GET(request: NextRequest) {
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: any) => {
        try {
          controller.enqueue(encoder.encode(`event: ${event}\n`))
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
        } catch {}
      }

      send('hello', { ok: true })

      const onLog = (data: any) => send('log', data)
      const onPending = (data: any) => send('intercept-pending', data)
      const onReleased = (data: any) => send('intercept-released', data)
      const onCancelled = (data: any) => send('intercept-cancelled', data)

      broadcast.on('log', onLog)
      broadcast.on('intercept-pending', onPending)
      broadcast.on('intercept-released', onReleased)
      broadcast.on('intercept-cancelled', onCancelled)

      const heartbeat = setInterval(() => send('heartbeat', { t: Date.now() }), 15000)

      request.signal.addEventListener('abort', () => {
        broadcast.off('log', onLog)
        broadcast.off('intercept-pending', onPending)
        broadcast.off('intercept-released', onReleased)
        broadcast.off('intercept-cancelled', onCancelled)
        clearInterval(heartbeat)
        try { controller.close() } catch {}
      })
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
