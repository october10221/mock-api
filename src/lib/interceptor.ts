import { EventEmitter } from 'events'

export type PendingRequest = {
  id: string
  endpointId: string
  method: string
  path: string
  query: Record<string, any>
  headers: Record<string, any>
  body: any
  createdAt: number
  resolve: (value: ReleasedResponse) => void
}

export type ReleasedResponse = {
  statusCode: number
  headers: Record<string, string>
  body: any
}

class InterceptorRegistry {
  private enabled = new Set<string>()
  private pendings = new Map<string, PendingRequest>()
  private emitter = new EventEmitter()

  isEnabled(endpointId: string) {
    return this.enabled.has(endpointId)
  }

  setEnabled(endpointId: string, enabled: boolean) {
    if (enabled) this.enabled.add(endpointId)
    else this.enabled.delete(endpointId)
  }

  createPending(req: Omit<PendingRequest, 'id' | 'resolve' | 'createdAt'>) {
    const id = crypto.randomUUID()
    let resolver!: (v: ReleasedResponse) => void
    const promise = new Promise<ReleasedResponse>((resolve) => {
      resolver = resolve
    })
    const pending: PendingRequest = {
      id,
      ...req,
      createdAt: Date.now(),
      resolve: resolver,
    }
    this.pendings.set(id, pending)
    this.emitter.emit('pending', pending)
    return { pending, wait: () => promise }
  }

  list(endpointId?: string) {
    const arr = Array.from(this.pendings.values())
    return endpointId ? arr.filter(p => p.endpointId === endpointId) : arr
  }

  release(id: string, response: ReleasedResponse) {
    const p = this.pendings.get(id)
    if (!p) throw new Error('Pending not found')
    this.pendings.delete(id)
    p.resolve(response)
    this.emitter.emit('released', { id, response })
  }

  cancel(id: string) {
    const p = this.pendings.get(id)
    if (!p) throw new Error('Pending not found')
    this.pendings.delete(id)
    // default 504 timeout-like response
    p.resolve({ statusCode: 504, headers: {}, body: { error: 'Cancelled' } })
    this.emitter.emit('cancelled', { id })
  }

  on(event: 'pending' | 'released' | 'cancelled', listener: (...args: any[]) => void) {
    this.emitter.on(event, listener)
  }
}

export const interceptor = new InterceptorRegistry()

// Simple SSE broadcaster for logs and intercept events
class Broadcast {
  private emitter = new EventEmitter()

  emit(event: string, data: any) { this.emitter.emit(event, data) }
  on(event: string, listener: (data: any) => void) { this.emitter.on(event, listener) }
  off(event: string, listener: (data: any) => void) { this.emitter.off(event, listener) }
}

export const broadcast = new Broadcast()
