import { z } from 'zod'

export const projectSchema = z.object({
  name: z.string().min(1, 'Project name is required'),
  description: z.string().optional(),
  baseUrl: z.string().optional(),
})

export const resourceSchema = z.object({
  projectId: z.string().uuid(),
  name: z.string().min(1, 'Resource name is required'),
  path: z.string().regex(/^\//, 'Path must start with /'),
  description: z.string().optional(),
})

export const endpointSchema = z.object({
  resourceId: z.string().uuid(),
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD']),
  path: z.string(),
  description: z.string().optional(),
  enabled: z.boolean().default(true),
})

export const responseSchema = z.object({
  endpointId: z.string().uuid(),
  name: z.string().min(1, 'Response name is required'),
  statusCode: z.number().min(100).max(599),
  headers: z.record(z.string(), z.string()).optional().default({}),
  body: z.any().optional().default({}),
  delay: z.number().min(0).optional(),
  isDefault: z.boolean().default(false),
})

export type ProjectInput = z.infer<typeof projectSchema>
export type ResourceInput = z.infer<typeof resourceSchema>
export type EndpointInput = z.infer<typeof endpointSchema>
export type ResponseInput = z.infer<typeof responseSchema>
