# Mock API Server

A powerful, full-featured mock API server built with Next.js, Prisma, and SQLite. Perfect for frontend development, testing, and API prototyping with advanced features like request interception, real-time logging, and dynamic response management.

## Features

- 🚀 **Dynamic Mock Endpoints** - Create and manage mock API endpoints with custom responses
- 📥 **OpenAPI Import** - Import from OpenAPI/Swagger specs with automatic multiple response generation
- 🎯 **Request Interception** - Pause requests in real-time and manually craft responses (Wireshark-style)
- 📊 **Real-time Logging** - Monitor all API requests with live updates via Server-Sent Events
- 🔄 **Multiple Responses** - Support unlimited response examples per endpoint (from OpenAPI examples)
- ⏱️ **Response Delays** - Simulate network latency with configurable delays
- 📝 **Request/Response Editing** - Edit responses inline with JSON validation
- 🎨 **Modern UI** - Clean, responsive dashboard built with Tailwind CSS
- 💾 **SQLite Database** - Persistent storage with automatic migrations
- 🔍 **Advanced Logging** - Track intercepted requests, view full request/response details
- 🌐 **Path Parameters** - Support for dynamic URL parameters (e.g., `/users/:id`)
- 🤖 **AI-Friendly** - Includes instructions for AI agents to generate OpenAPI specs from documentation

## Prerequisites

- Node.js 18+ 
- npm or yarn or pnpm

## Installation

### 1. Clone the repository (or create new project)

```bash
git clone <your-repo-url>
cd mock-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env` file in the root directory:

```bash
DATABASE_URL="file:./dev.db"
```

### 4. Initialize the database

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev
```

### 5. Start the development server

```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## Quick Start Guide

### 1. Create a Project

1. Navigate to `http://localhost:3000/dashboard`
2. Click **"New Project"**
3. Fill in:
   - **Name**: e.g., "My API"
   - **Description**: Optional description
   - **Base URL**: e.g., `/api/v1` (path prefix for all endpoints)
4. Click **"Create"**

### 2. Add a Resource

1. Open your project from the dashboard
2. Click **"New Resource"**
3. Fill in:
   - **Name**: e.g., "Users"
   - **Path**: e.g., `/users` (resource path)
   - **Description**: Optional
4. Click **"Create"**

### 3. Create an Endpoint

1. Click on a resource
2. Click **"New Endpoint"**
3. Configure:
   - **Method**: GET, POST, PUT, PATCH, DELETE
   - **Path**: Optional sub-path (e.g., `/:id` for `/users/:id`)
   - **Description**: Optional
   - **Enabled**: Toggle to enable/disable
4. Click **"Create"**

### 4. Add a Response

1. Open an endpoint
2. Click **"New Response"**
3. Configure:
   - **Name**: e.g., "Success Response"
   - **Status Code**: e.g., 200
   - **Delay (ms)**: Optional delay (e.g., 1000 for 1 second)
   - **Headers**: JSON object (e.g., `{"Content-Type": "application/json"}`)
   - **Body**: JSON response body
   - **Default**: Mark as default response
4. Click **"Create"**

### 5. Test Your Mock Endpoint

The endpoint will be available at:
```
http://localhost:3000/api/mock{baseUrl}{resourcePath}{endpointPath}
```

Example:
- Base URL: `/api/v1`
- Resource Path: `/users`
- Endpoint Path: `/:id`
- Full URL: `http://localhost:3000/api/mock/api/v1/users/123`

```bash
# Test with curl
curl http://localhost:3000/api/mock/api/v1/users/123
```

## Advanced Features

### Request Interception

Intercept and manually control request/response flow (like Wireshark):

1. Navigate to an endpoint page
2. In the right panel, toggle **"Enable for this endpoint"** under **Intercept Requests**
3. Send a request to your mock endpoint - it will pause
4. The request appears in the **Intercept Requests** panel
5. Edit the response (status code, headers, body)
6. Click **"Release"** to send the response or **"Cancel"** to abort

**Use Cases:**
- Test timeout handling
- Simulate different error responses
- Debug client behavior with various status codes
- Test edge cases without changing your mock configuration

### Real-time Logs

Monitor requests in real-time on the endpoint page:

- **Realtime Logs Panel**: Shows all requests as they happen
- **Intercepted Badge**: Orange badge for intercepted requests
- **Expand Details**: Click any log entry to see summary
- **View Full Details**: Link to detailed request/response view
- **Clear**: Remove all logs from the panel

### Full Logs Page

Access all historical logs at `/dashboard/logs`:

- Filter by method, path, limit
- View complete request/response data
- See which requests were intercepted
- Navigate to detailed log view
- Clear all logs

### Path Parameters

Use dynamic parameters in endpoint paths:

```
Endpoint path: /:id
Full URL: /api/mock/api/v1/users/123
```

Use parameters in response body with template syntax:
```json
{
  "userId": "{{id}}",
  "message": "User {{id}} found"
}
```

When called with `/users/123`, the response will be:
```json
{
  "userId": "123",
  "message": "User 123 found"
}
```

### OpenAPI Import (QA-Friendly)

**Import from OpenAPI/Swagger specifications with automatic endpoint and response generation:**

#### For QA Teams (No Dev Skills Required)

1. **Navigate to your project** → Click **"Import from OpenAPI"** button
2. **Paste your OpenAPI spec** (YAML or JSON format)
3. **Select import mode:**
   - **Create New**: Always creates new resources/endpoints (may create duplicates)
   - **Merge/Update**: Updates existing resources/endpoints if found (recommended for re-imports)
4. **Click "Validate & Preview"** to see what will be created:
   - Resources grouped by path
   - All endpoints with methods
   - All response examples with status codes
5. **Click "Import into Project"** to create/update everything automatically
6. **Review statistics** showing what was created vs updated

#### Example Files Provided

- `example-spec.yaml` - Simple users API example
- `test-multiple-responses.yaml` - Multiple response examples demo
- `campaign-detail-spec.yaml` - Complex real-world example

#### Multiple Response Examples

The import feature supports **unlimited response examples per endpoint**:

```yaml
responses:
  '200':
    content:
      application/json:
        examples:
          activeUser:
            summary: Active User
            value:
              id: "123"
              status: "active"
          inactiveUser:
            summary: Inactive User  
            value:
              id: "456"
              status: "inactive"
```

**Result:** Creates 2 separate response records:
- "Active User" (200, default)
- "Inactive User" (200)

#### AI-Assisted Generation

For QA teams without OpenAPI specs:

1. **Read the instructions**: `OPENAPI_GENERATION_INSTRUCTIONS.md`
2. **See example prompts**: `OPENAPI_PROMPT_EXAMPLES.md`
3. **Provide your API docs** to an AI assistant (ChatGPT, Claude, etc.)
4. **Paste the generated spec** into the Import page

**Example prompt:**
```
Generate OpenAPI spec for:

POST /api/campaigns/get-detail
Header: Authorization: Bearer {token}
Body: {"campaignId": "CP12345"}

Response 200 - Draft:
{"status": 1000, "data": {"campaignId": "CP12345", "status": "DRAFT"}}

Response 200 - Approved:
{"status": 1000, "data": {"campaignId": "CP12345", "status": "APPROVED"}}

Response 400:
{"status": 4000, "error": {"code": 500002, "message": "Not found"}}
```

The AI will generate a complete, valid OpenAPI spec with all response examples!

### Response Management

**Multiple Responses:**
- Create multiple responses per endpoint (manually or via OpenAPI import)
- Mark one as default
- Switch between responses easily
- Each response can have different status code, headers, body

**Inline Editing:**
- Edit responses directly on the endpoint page
- Real-time JSON validation
- Save/Cancel workflow

**Response Configuration:**
- Status code (200, 404, 500, etc.)
- Custom headers
- JSON body
- Delay in milliseconds
- Default flag

### Import/Export

**Backup and share your mock API configurations at any level:**

#### Export Options
- **Project Export** - Complete backup with all resources, endpoints, responses
- **Resource Export** - Share portable resource configurations
- **Endpoint Export** - Export single endpoint with all response variants

#### Import Options
- **Project Import** - Restore complete projects from backup
- **Resource Import** - Add resources to existing projects
- **Endpoint Import** - Import endpoints to existing resources (UI supported! ⭐)

#### How to Use
```bash
# Export
1. Navigate to project/resource/endpoint page
2. Click "Export" button
3. JSON file downloads automatically

# Import
1. Dashboard → "Import" (for projects)
   OR Project page → "Import Resource" (for resources)
   OR Resource card → "Import Endpoint" (for endpoints) ⭐ NEW!
2. Upload JSON or paste content
3. Choose import mode (Create/Merge)
4. Statistics show what was created/updated
```

#### Import Modes
- **Create Mode** - Always creates new (safe, may duplicate)
- **Merge Mode** - Updates existing, creates if not found (prevents duplicates)

## API Structure

```
Project (e.g., "My API")
└── Resource (e.g., "Users")
    └── Endpoint (e.g., "GET /users/:id")
        └── Response (e.g., "Success Response - 200")
```

## Database Schema

The application uses SQLite with Prisma ORM:

- **Project**: Top-level container with base URL
- **Resource**: Group of related endpoints
- **Endpoint**: HTTP method + path + enabled status
- **Response**: Status code + headers + body + delay
- **RequestLog**: Historical log of all requests with intercepted flag

## Scripts

```bash
# Development
npm run dev              # Start dev server with hot reload

# Production
npm run build            # Build for production
npm start                # Start production server

# Database
npx prisma migrate dev   # Create and apply migration
npx prisma generate      # Generate Prisma client
npx prisma studio        # Open Prisma Studio GUI

# Linting
npm run lint             # Run ESLint
```

## Project Structure

```
mock-api/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── migrations/            # Migration history
├── src/
│   ├── app/
│   │   ├── api/               # API routes
│   │   │   ├── endpoints/     # Endpoint CRUD
│   │   │   ├── intercept/     # Interception control
│   │   │   ├── logs/          # Request logs & SSE stream
│   │   │   ├── mock/          # Mock endpoint handler
│   │   │   ├── projects/      # Project CRUD
│   │   │   ├── resources/     # Resource CRUD
│   │   │   └── responses/     # Response CRUD
│   │   ├── dashboard/         # UI pages
│   │   └── globals.css        # Global styles
│   ├── components/
│   │   └── ui/                # Reusable UI components
│   ├── lib/
│   │   ├── db.ts              # Prisma client
│   │   ├── interceptor.ts     # Interception logic
│   │   ├── utils.ts           # Utilities
│   │   └── validators.ts      # Zod schemas
│   └── types/
│       └── index.ts           # TypeScript types
├── .env                       # Environment variables
├── package.json
└── README.md
```

## Technology Stack

- **Framework**: Next.js 16 with App Router
- **Database**: SQLite + Prisma ORM
- **Styling**: Tailwind CSS
- **Validation**: Zod
- **Real-time**: Server-Sent Events (SSE)
- **UI Components**: Custom components with shadcn/ui patterns

## Configuration

### Environment Variables

```bash
DATABASE_URL="file:./dev.db"   # SQLite database path
```

### Prisma Configuration

See `prisma.config.ts` for Prisma configuration including schema path, migrations path, and datasource URL.

## Troubleshooting

### Port Already in Use

If port 3000 is busy:
```bash
# Kill process on port 3000 (macOS/Linux)
lsof -ti :3000 | xargs kill

# Or specify a different port
PORT=3001 npm run dev
```

### Database Issues

```bash
# Reset database
rm dev.db
npx prisma migrate dev

# Regenerate client
npx prisma generate
```

### Build Errors

```bash
# Clean build cache
rm -rf .next
npm run build
```

### Prisma Engine Issues

If you see "client engine type" errors:
```bash
# The schema is configured to use binary engine
# Regenerate the client
npx prisma generate
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - feel free to use this project for personal or commercial purposes.

## Support

For issues, questions, or suggestions:
- Open an issue on GitHub
- Check existing issues for solutions
- Review the troubleshooting section above

## Roadmap

- [ ] Authentication & Authorization
- [ ] Response templates library
- [ ] Import/Export projects
- [ ] GraphQL support
- [ ] WebSocket mocking
- [ ] Response sequencing
- [ ] Conditional responses based on request data
- [ ] Rate limiting simulation
- [ ] OpenAPI/Swagger import

---

Built with ❤️ using Next.js and Prisma

