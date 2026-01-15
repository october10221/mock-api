'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { ArrowLeft, Plus, Trash2, Edit2, Globe, Copy, Download, Upload } from 'lucide-react'
import Link from 'next/link'

type Project = {
  id: string
  name: string
  baseUrl: string | null
  resources: Resource[]
}

type Resource = {
  id: string
  name: string
  path: string
  endpoints: Endpoint[]
}

type Endpoint = {
  id: string
  method: string
  path: string
  enabled: boolean
  responses: Response[]
}

type Response = {
  id: string
  name: string
  statusCode: number
  isDefault: boolean
}

export default function ProjectDetailPage() {
  const params = useParams()
  const projectId = params.id as string

  const [project, setProject] = useState<Project | null>(null)
  const [loading, setLoading] = useState(true)
  const [showNewResource, setShowNewResource] = useState(false)
  const [showNewEndpoint, setShowNewEndpoint] = useState<string | null>(null)
  const [editingProject, setEditingProject] = useState(false)
  const [editingResource, setEditingResource] = useState<string | null>(null)
  const [newResource, setNewResource] = useState({ name: '', path: '/', description: '' })
  const [newEndpoint, setNewEndpoint] = useState({ method: 'GET', path: '', description: '' })
  const [projectEdit, setProjectEdit] = useState({ name: '', description: '', baseUrl: '' })
  const [resourceEdit, setResourceEdit] = useState({ name: '', path: '', description: '' })

  useEffect(() => {
    if (projectId) {
      fetchProject()
    }
  }, [projectId])

  const fetchProject = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}`)
      const data = await res.json()
      setProject(data)
    } catch (error) {
      console.error('Failed to fetch project:', error)
    } finally {
      setLoading(false)
    }
  }

  const createResource = async () => {
    try {
      const res = await fetch('/api/resources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newResource, projectId }),
      })
      if (res.ok) {
        setNewResource({ name: '', path: '/', description: '' })
        setShowNewResource(false)
        fetchProject()
      }
    } catch (error) {
      console.error('Failed to create resource:', error)
    }
  }

  const createEndpoint = async (resourceId: string) => {
    try {
      const res = await fetch('/api/endpoints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newEndpoint, resourceId }),
      })
      if (res.ok) {
        setNewEndpoint({ method: 'GET', path: '', description: '' })
        setShowNewEndpoint(null)
        fetchProject()
      }
    } catch (error) {
      console.error('Failed to create endpoint:', error)
    }
  }

  const deleteResource = async (id: string) => {
    if (!confirm('Delete this resource?')) return
    try {
      await fetch(`/api/resources/${id}`, { method: 'DELETE' })
      fetchProject()
    } catch (error) {
      console.error('Failed to delete resource:', error)
    }
  }

  const deleteEndpoint = async (id: string) => {
    if (!confirm('Delete this endpoint?')) return
    try {
      await fetch(`/api/endpoints/${id}`, { method: 'DELETE' })
      fetchProject()
    } catch (error) {
      console.error('Failed to delete endpoint:', error)
    }
  }

  const startEditProject = () => {
    if (project) {
      setProjectEdit({
        name: project.name,
        description: '',
        baseUrl: project.baseUrl || '',
      })
      setEditingProject(true)
    }
  }

  const updateProject = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(projectEdit),
      })
      if (res.ok) {
        setEditingProject(false)
        fetchProject()
      }
    } catch (error) {
      console.error('Failed to update project:', error)
    }
  }

  const startEditResource = (resource: Resource) => {
    setResourceEdit({
      name: resource.name,
      path: resource.path,
      description: '',
    })
    setEditingResource(resource.id)
  }

  const updateResource = async (resourceId: string) => {
    try {
      const res = await fetch(`/api/resources/${resourceId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...resourceEdit, projectId }),
      })
      if (res.ok) {
        setEditingResource(null)
        fetchProject()
      }
    } catch (error) {
      console.error('Failed to update resource:', error)
    }
  }

  const copyEndpointUrl = (resource: Resource, endpoint: Endpoint) => {
    const baseUrl = project?.baseUrl || ''
    const fullUrl = `http://localhost:3000/api/mock${baseUrl}${resource.path}${endpoint.path}`
    navigator.clipboard.writeText(fullUrl)
    alert('URL copied to clipboard!')
  }

  const exportProject = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/export`)
      const data = await res.json()

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${project?.name || 'project'}-export.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Export failed:', error)
      alert('Export failed')
    }
  }

  const exportResource = async (resourceId: string, resourceName: string) => {
    try {
      const res = await fetch(`/api/resources/${resourceId}/export`)
      const data = await res.json()

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${resourceName}-export.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Export failed:', error)
      alert('Export failed')
    }
  }

  const importToProject = async () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json'
    input.onchange = async (e: any) => {
      const file = e.target.files[0]
      if (!file) return

      try {
        const text = await file.text()
        const data = JSON.parse(text)

        const res = await fetch(`/api/projects/${projectId}/import`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data, mode: 'create' }),
        })

        const result = await res.json()
        if (result.ok) {
          alert(`Import successful!\nResources: ${result.stats.resourcesCreated} created\nEndpoints: ${result.stats.endpointsCreated} created\nResponses: ${result.stats.responsesCreated} created`)
          fetchProject()
        } else {
          alert(`Import failed: ${result.error}`)
        }
      } catch (error) {
        console.error('Import failed:', error)
        alert('Import failed')
      }
    }
    input.click()
  }

  const importToResource = async (resourceId: string) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'application/json'
    input.onchange = async (e: any) => {
      const file = e.target.files[0]
      if (!file) return

      try {
        const text = await file.text()
        const data = JSON.parse(text)

        // Ask for import mode
        const useMerge = window.confirm(
          'Import Mode:\n\n' +
          'OK = Merge/Update (update existing endpoint if found)\n' +
          'Cancel = Create New (always create new endpoint)\n\n' +
          'Recommendation: Use Merge to prevent duplicates'
        )
        const mode = useMerge ? 'merge' : 'create'

        const res = await fetch(`/api/resources/${resourceId}/import`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data, mode }),
        })

        const result = await res.json()
        if (result.ok) {
          const stats = result.stats
          alert(
            `Import successful!\n\n` +
            `Endpoints created: ${stats.endpointsCreated}\n` +
            `Endpoints updated: ${stats.endpointsUpdated}\n` +
            `Responses created: ${stats.responsesCreated}`
          )
          fetchProject()
        } else {
          alert(`Import failed: ${result.error}\n${result.details || ''}`)
        }
      } catch (error) {
        console.error('Import failed:', error)
        alert('Import failed: ' + (error as Error).message)
      }
    }
    input.click()
  }

  const getMethodColor = (method: string) => {
    const colors: Record<string, string> = {
      GET: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      POST: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
      PUT: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
      PATCH: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
      DELETE: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
    }
    return colors[method] || 'bg-gray-100 text-gray-800'
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  if (!project) {
    return <div className="min-h-screen flex items-center justify-center">Project not found</div>
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-4">
              <Link href="/dashboard">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="w-5 h-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-bold">{project.name}</h1>
                {project.baseUrl && (
                  <p className="text-sm text-gray-500">{project.baseUrl}</p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={exportProject}>
                <Download className="w-4 h-4 mr-2" />
                Export Project
              </Button>
              <Button variant="outline" size="sm" onClick={importToProject}>
                <Upload className="w-4 h-4 mr-2" />
                Import Resource
              </Button>
              <Link href={`/dashboard/projects/${project.id}/import`}>
                <Button variant="secondary" size="sm">
                  Import from OpenAPI
                </Button>
              </Link>
              <Button variant="outline" size="sm" onClick={startEditProject}>
                <Edit2 className="w-4 h-4 mr-2" />
                Edit Project
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {editingProject && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Edit Project</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Project Name *</label>
                <Input
                  value={projectEdit.name}
                  onChange={(e) => setProjectEdit({ ...projectEdit, name: e.target.value })}
                  placeholder="e.g., My API Project"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Base URL</label>
                <Input
                  value={projectEdit.baseUrl}
                  onChange={(e) => setProjectEdit({ ...projectEdit, baseUrl: e.target.value })}
                  placeholder="e.g., /api/v1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <Textarea
                  value={projectEdit.description}
                  onChange={(e) => setProjectEdit({ ...projectEdit, description: e.target.value })}
                  placeholder="Project description..."
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={updateProject} disabled={!projectEdit.name}>
                  Save Changes
                </Button>
                <Button variant="outline" onClick={() => setEditingProject(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-2xl font-bold">Resources</h2>
          <div className="flex gap-2">
            <Link href={`/dashboard/projects/${project.id}/import`}>
              <Button variant="secondary">
                Import from OpenAPI
              </Button>
            </Link>
            <Button onClick={() => setShowNewResource(true)}>
              <Plus className="w-4 h-4 mr-2" />
              New Resource
            </Button>
          </div>
        </div>

        {showNewResource && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Create New Resource</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Resource Name *</label>
                <Input
                  value={newResource.name}
                  onChange={(e) => setNewResource({ ...newResource, name: e.target.value })}
                  placeholder="e.g., Users"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Path *</label>
                <Input
                  value={newResource.path}
                  onChange={(e) => setNewResource({ ...newResource, path: e.target.value })}
                  placeholder="e.g., /users"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Description</label>
                <Textarea
                  value={newResource.description}
                  onChange={(e) => setNewResource({ ...newResource, description: e.target.value })}
                  placeholder="Resource description..."
                />
              </div>
              <div className="flex gap-2">
                <Button onClick={createResource} disabled={!newResource.name || !newResource.path}>
                  Create
                </Button>
                <Button variant="outline" onClick={() => setShowNewResource(false)}>
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-6">
          {project.resources?.map((resource) => (
            <Card key={resource.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {resource.name}
                      <Badge variant="outline">{resource.path}</Badge>
                    </CardTitle>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => exportResource(resource.id, resource.name)}
                    >
                      <Download className="w-4 h-4 mr-1" />
                      Export
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => importToResource(resource.id)}
                    >
                      <Upload className="w-4 h-4 mr-1" />
                      Import Endpoint
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => startEditResource(resource)}
                    >
                      <Edit2 className="w-4 h-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => setShowNewEndpoint(resource.id)}
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Add Endpoint
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => deleteResource(resource.id)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {editingResource === resource.id && (
                  <Card className="mb-4 bg-gray-50 dark:bg-gray-800">
                    <CardContent className="pt-6 space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">Resource Name *</label>
                        <Input
                          value={resourceEdit.name}
                          onChange={(e) => setResourceEdit({ ...resourceEdit, name: e.target.value })}
                          placeholder="e.g., Users"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Path *</label>
                        <Input
                          value={resourceEdit.path}
                          onChange={(e) => setResourceEdit({ ...resourceEdit, path: e.target.value })}
                          placeholder="e.g., /users"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Description</label>
                        <Textarea
                          value={resourceEdit.description}
                          onChange={(e) => setResourceEdit({ ...resourceEdit, description: e.target.value })}
                          placeholder="Resource description..."
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => updateResource(resource.id)}
                          disabled={!resourceEdit.name || !resourceEdit.path}
                        >
                          Save Changes
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEditingResource(null)}>
                          Cancel
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}
                {showNewEndpoint === resource.id && (
                  <Card className="mb-4 bg-gray-50 dark:bg-gray-800">
                    <CardContent className="pt-6 space-y-4">
                      <div>
                        <label className="block text-sm font-medium mb-2">Method</label>
                        <select
                          className="w-full h-10 rounded-md border border-input bg-background px-3 py-2"
                          value={newEndpoint.method}
                          onChange={(e) => setNewEndpoint({ ...newEndpoint, method: e.target.value })}
                        >
                          <option value="GET">GET</option>
                          <option value="POST">POST</option>
                          <option value="PUT">PUT</option>
                          <option value="PATCH">PATCH</option>
                          <option value="DELETE">DELETE</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-2">Path</label>
                        <Input
                          value={newEndpoint.path}
                          onChange={(e) => setNewEndpoint({ ...newEndpoint, path: e.target.value })}
                          placeholder="e.g., /:id or leave empty"
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => createEndpoint(resource.id)}>
                          Create
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setShowNewEndpoint(null)}>
                          Cancel
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {resource.endpoints?.length === 0 ? (
                  <p className="text-gray-500 text-sm">No endpoints yet</p>
                ) : (
                  <div className="space-y-2">
                    {resource.endpoints?.map((endpoint) => (
                      <div
                        key={endpoint.id}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800"
                      >
                        <div className="flex items-center gap-3">
                          <Badge className={getMethodColor(endpoint.method)}>
                            {endpoint.method}
                          </Badge>
                          <code className="text-sm font-mono">
                            {project.baseUrl}{resource.path}{endpoint.path}
                          </code>
                          {!endpoint.enabled && (
                            <Badge variant="outline">Disabled</Badge>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => copyEndpointUrl(resource, endpoint)}
                          >
                            <Copy className="w-4 h-4" />
                          </Button>
                          <Link href={`/dashboard/endpoints/${endpoint.id}`}>
                            <Button size="icon" variant="ghost">
                              <Edit2 className="w-4 h-4" />
                            </Button>
                          </Link>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => deleteEndpoint(endpoint.id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-500" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {project.resources?.length === 0 && (
          <Card>
            <CardContent className="py-16 text-center">
              <Globe className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <h3 className="text-xl font-semibold mb-2">No Resources Yet</h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Create a resource to start defining endpoints
              </p>
              <Button onClick={() => setShowNewResource(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create First Resource
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
