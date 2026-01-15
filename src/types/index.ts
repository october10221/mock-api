export type Project = {
  id: string
  name: string
  description: string | null
  baseUrl: string | null
  createdAt: Date
  updatedAt: Date
}

export type Resource = {
  id: string
  projectId: string
  name: string
  path: string
  description: string | null
  createdAt: Date
  updatedAt: Date
}

export type Endpoint = {
  id: string
  resourceId: string
  method: string
  path: string
  description: string | null
  enabled: boolean
  createdAt: Date
  updatedAt: Date
}

export type Response = {
  id: string
  endpointId: string
  name: string
  statusCode: number
  headers: string
  body: string
  delay: number | null
  isDefault: boolean
  createdAt: Date
  updatedAt: Date
}

export type RequestLog = {
  id: string
  endpointId: string | null
  method: string
  path: string
  query: string
  headers: string
  body: string | null
  responseStatus: number
  responseBody: string | null
  timestamp: Date
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'OPTIONS' | 'HEAD'

