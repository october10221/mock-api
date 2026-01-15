// Export/Import data structures

export type ExportedProject = {
  version: '1.0'
  exportDate: string
  type: 'project'
  data: {
    name: string
    description?: string | null
    baseUrl?: string | null
    resources: ExportedResource[]
  }
}

export type ExportedResource = {
  version: '1.0'
  exportDate?: string
  type?: 'resource'
  data?: {
    projectName?: string
  }
  name: string
  path: string
  description?: string | null
  endpoints: ExportedEndpoint[]
}

export type ExportedEndpoint = {
  version: '1.0'
  exportDate?: string
  type?: 'endpoint'
  data?: {
    resourceName?: string
  }
  method: string
  path: string
  description?: string | null
  enabled?: boolean
  responses: ExportedResponse[]
}

export type ExportedResponse = {
  name: string
  statusCode: number
  headers: Record<string, string>
  body: any
  delay?: number | null
  isDefault: boolean
}

export type ExportData = ExportedProject | ExportedResource | ExportedEndpoint

