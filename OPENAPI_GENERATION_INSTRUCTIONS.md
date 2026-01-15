# OpenAPI Specification Generation Instructions

## Purpose
This document provides instructions for AI agents to generate valid OpenAPI 3.0.3 specifications from user-provided API documentation, sample requests, and sample responses.

## Input Format
Users will provide API documentation that typically includes:
1. **Sample Request** - Headers, body, HTTP method
2. **Sample Response** - Multiple scenarios (success, errors) with status codes and response bodies
3. **Endpoint information** - Path, parameters, description
4. **Request types** - REST or gRPC
5. **Authentication details** - Bearer tokens, API keys, custom headers

## Output Requirements
Generate a complete, valid OpenAPI 3.0.3 YAML specification that can be directly imported into the mock API system.

## Generation Rules

### 1. Basic Structure
Always start with:
```yaml
openapi: 3.0.3
info:
  title: [Derive from context or use descriptive name]
  version: 1.0.0
  description: [Optional - add if context is clear]
servers:
  - url: [Extract from sample or use /api]
paths:
  [endpoints here]
components:
  schemas:
    [reusable schemas here]
  securitySchemes:
    [auth schemes here]
```

### 2. Path Extraction Rules
- Extract the endpoint path from the sample request
- Convert path parameters to OpenAPI format:
  - `{campaignId}` → `{campaignId}` (keep curly braces)
  - `/campaigns/{id}` → use `{id}` in path, define in parameters
- Group related endpoints under the same resource path
- Use proper HTTP methods: GET, POST, PUT, PATCH, DELETE

### 3. Parameter Handling

#### Path Parameters
```yaml
parameters:
  - in: path
    name: [paramName]
    required: true
    schema:
      type: string
    example: [extract from sample request]
```

#### Query Parameters
```yaml
parameters:
  - in: query
    name: [paramName]
    required: [true/false]
    schema:
      type: [string|integer|boolean]
      minimum: [if applicable]
      maximum: [if applicable]
      default: [if mentioned]
    example: [extract from sample]
```

#### Header Parameters
Extract from sample request headers. Common patterns:
- `Authorization` → Bearer token (use securitySchemes)
- `Accept-Language` → Custom header
- `x-request-id`, `x-user-id`, etc. → Custom headers

```yaml
parameters:
  - in: header
    name: Accept-Language
    schema:
      type: string
      example: "TH"
```

### 4. Request Body Handling
For POST, PUT, PATCH requests:

```yaml
requestBody:
  required: true
  content:
    application/json:
      schema:
        type: object
        properties:
          [derive from sample request body]
        required:
          - [list required fields]
      example:
        [paste exact sample request body]
```

**Rules:**
- Infer types from sample values: "CP12345678" → string, 123 → integer, true → boolean
- Arrays: Look for `[]` brackets
- Nested objects: Preserve structure
- Mark fields as required if they appear in all samples

### 5. Response Handling

#### Multiple Response Scenarios
For each scenario in the sample responses, create a response entry:

```yaml
responses:
  '200':
    description: Success
    headers:
      [extract from sample if present]
    content:
      application/json:
        schema:
          $ref: '#/components/schemas/[SchemaName]'
        example:
          [paste exact sample response]
  '400':
    description: Bad Request
    content:
      application/json:
        schema:
          $ref: '#/components/schemas/ErrorResponse'
        examples:
          notFound:
            summary: Not found data
            value:
              [paste sample]
          invalidRequest:
            summary: Validate request data
            value:
              [paste sample]
  '500':
    description: Internal Server Error
    content:
      application/json:
        schema:
          $ref: '#/components/schemas/ErrorResponse'
        example:
          [paste sample]
```

**Status Code Mapping:**
- `200 OK` → Success responses
- `201 Created` → Resource creation
- `400 Bad Request` → Validation errors, invalid input
- `401 Unauthorized` → Authentication failures
- `403 Forbidden` → Authorization failures
- `404 Not Found` → Resource not found
- `500 Internal Server Error` → Server errors, database errors

### 6. Schema Generation (components/schemas)

#### Success Response Schema
Extract the response structure and create a reusable schema:

```yaml
components:
  schemas:
    [ResourceName]Response:
      type: object
      properties:
        status:
          type: integer
          example: 1000
        data:
          $ref: '#/components/schemas/[ResourceName]'
    
    [ResourceName]:
      type: object
      required:
        - [list required fields]
      properties:
        [field1]:
          type: [string|integer|boolean|array|object]
          format: [date-time|email|uuid if applicable]
          example: [from sample]
        [nestedObject]:
          type: object
          properties:
            [nested fields]
        [arrayField]:
          type: array
          items:
            type: [object|string|etc]
            properties:
              [if object array]
```

#### Error Response Schema
Create a reusable error schema:

```yaml
ErrorResponse:
  type: object
  properties:
    status:
      type: integer
      example: 4000
    error:
      type: object
      properties:
        code:
          type: integer
          example: 500002
        message:
          type: string
          example: "Not found"
```

### 7. Authentication Handling

#### Bearer Token (JWT)
If `Authorization: Bearer [token]` is present:

```yaml
components:
  securitySchemes:
    BearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT

# At operation level or globally:
security:
  - BearerAuth: []
```

#### Custom Headers (x-user-id, x-request-id, etc.)
Add as operation-level parameters:

```yaml
parameters:
  - in: header
    name: x-user-id
    required: true
    schema:
      type: string
      format: uuid
    example: "fbf9cf1c-4f96-443b-8f8a-0df029ac10fa"
```

### 8. Type Inference Rules

From sample values, infer types:
- `"CP12345678"` → `type: string`
- `123` → `type: integer`
- `12.50` → `type: number`
- `true/false` → `type: boolean`
- `"2024-06-30T23:59:59Z"` → `type: string, format: date-time`
- `"email@example.com"` → `type: string, format: email`
- `"01904fc1-8b0b-7947-bcbd-cefe34a9986d"` → `type: string, format: uuid`
- `[]` → `type: array`
- `{}` → `type: object`

### 9. Handling Complex Nested Structures

For deeply nested objects (like `campaignDetails`, `campaignImages`), create separate schemas:

```yaml
components:
  schemas:
    Campaign:
      type: object
      properties:
        campaignId:
          type: string
        campaignDetails:
          $ref: '#/components/schemas/CampaignDetails'
        campaignImages:
          type: array
          items:
            $ref: '#/components/schemas/CampaignImage'
    
    CampaignDetails:
      type: object
      properties:
        merchantId:
          type: string
        brandId:
          type: string
        # ... more fields
    
    CampaignImage:
      type: object
      properties:
        id:
          type: string
          format: uuid
        s3Key:
          type: string
        fullUrl:
          type: string
          format: uri
        type:
          type: string
          enum: [COVER, OTHER, ADDITIONAL]
        orderSeq:
          type: integer
```

### 10. Handling Multiple Examples

When multiple scenarios are provided (e.g., different error cases), use `examples` (plural):

```yaml
responses:
  '400':
    description: Bad Request
    content:
      application/json:
        schema:
          $ref: '#/components/schemas/ErrorResponse'
        examples:
          notFound:
            summary: Not found data
            value:
              status: 4000
              error:
                code: 500002
                message: "Not found"
          invalidRequest:
            summary: Invalid Request
            value:
              status: 4000
              error:
                code: 500003
                message: "Invalid Request"
```

### 11. Enum Detection

When you see repeated values or limited options, define enums:

```yaml
type:
  type: string
  enum: [COVER, OTHER, ADDITIONAL]
  example: COVER

status:
  type: string
  enum: [DRAFT, PENDING, APPROVED, REJECTED]
  example: DRAFT

day:
  type: string
  enum: [MONDAY, TUESDAY, WEDNESDAY, THURSDAY, FRIDAY, SATURDAY, SUNDAY]
```

### 12. REST vs gRPC Handling

#### REST Endpoints
Use standard HTTP methods and JSON content type:
```yaml
paths:
  /campaigns/{campaignId}:
    get:
      # standard REST handling
```

#### gRPC Endpoints
For gRPC services provided in documentation:
- Convert to REST-style paths
- Use POST method for RPC calls
- Extract message types from request/response
- Use custom headers (x-request-id, x-user-id) as parameters

Example:
```yaml
paths:
  /campaigns/get:
    post:
      summary: Get Campaign (gRPC)
      parameters:
        - in: header
          name: x-request-id
          schema:
            type: string
            format: uuid
        - in: header
          name: x-user-id
          schema:
            type: string
            format: uuid
      requestBody:
        # gRPC request message
      responses:
        # gRPC response message
```

## Step-by-Step Generation Process

### Step 1: Analyze Input
1. Identify the endpoint(s) being documented
2. Extract HTTP method(s)
3. Note authentication requirements
4. Identify all scenarios (success + error cases)

### Step 2: Create Info Section
```yaml
openapi: 3.0.3
info:
  title: [Descriptive name from context]
  version: 1.0.0
```

### Step 3: Define Paths
For each endpoint:
1. Create path entry
2. Add HTTP method (get, post, put, delete)
3. Add summary and description
4. Extract and add parameters (path, query, header)

### Step 4: Add Request Body
If POST/PUT/PATCH:
1. Create requestBody section
2. Define schema based on sample request
3. Add example from sample

### Step 5: Add Responses
For each status code in sample responses:
1. Create response entry
2. Define schema (inline or $ref)
3. Add example(s) from samples
4. Include headers if present

### Step 6: Create Reusable Schemas
1. Identify common structures
2. Extract to components/schemas
3. Use $ref to reference them
4. Create error schema if errors are present

### Step 7: Add Security
If authentication is present:
1. Define securitySchemes in components
2. Apply security at operation or global level

### Step 8: Validate
Ensure:
- Valid YAML syntax
- All examples match schema
- Required fields are marked
- Types are consistent
- No missing references

## Example Transformation

### Input (User Prompt):
```
Request:
POST /campaigns/get
Header: Authorization: Bearer [token], Accept-Language: TH
Body: {"campaignId": "CP12345678"}

Response:
200 OK: {"status": 1000, "data": {"campaignId": "CP12345678", "status": "DRAFT"}}
400 Bad Request: {"status": 4000, "error": {"code": 500002, "message": "Not found"}}
```

### Output (Generated OpenAPI):
```yaml
openapi: 3.0.3
info:
  title: Campaign API
  version: 1.0.0
servers:
  - url: /api
paths:
  /campaigns/get:
    post:
      summary: Get campaign details
      security:
        - BearerAuth: []
      parameters:
        - in: header
          name: Accept-Language
          schema:
            type: string
            example: "TH"
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              required:
                - campaignId
              properties:
                campaignId:
                  type: string
                  example: "CP12345678"
      responses:
        '200':
          description: Success
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/CampaignResponse'
              example:
                status: 1000
                data:
                  campaignId: "CP12345678"
                  status: "DRAFT"
        '400':
          description: Bad Request
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ErrorResponse'
              example:
                status: 4000
                error:
                  code: 500002
                  message: "Not found"
components:
  schemas:
    CampaignResponse:
      type: object
      properties:
        status:
          type: integer
        data:
          $ref: '#/components/schemas/Campaign'
    Campaign:
      type: object
      properties:
        campaignId:
          type: string
        status:
          type: string
          enum: [DRAFT, PENDING, APPROVED, REJECTED]
    ErrorResponse:
      type: object
      properties:
        status:
          type: integer
        error:
          type: object
          properties:
            code:
              type: integer
            message:
              type: string
  securitySchemes:
    BearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
```

## Best Practices

1. **Use $ref for reusability** - Don't repeat schemas
2. **Provide examples** - Use exact samples from user input
3. **Be descriptive** - Add summaries and descriptions
4. **Handle all scenarios** - Include all status codes from samples
5. **Validate structure** - Ensure nested objects are properly typed
6. **Infer enums** - When you see limited value sets
7. **Format detection** - Use `format: date-time`, `format: email`, `format: uuid`
8. **Keep examples realistic** - Use actual data from samples
9. **Array handling** - Always define `items` schema for arrays
10. **Error consistency** - Use consistent error schema across endpoints

## Common Patterns

### Pagination Response
```yaml
schema:
  type: object
  properties:
    data:
      type: array
      items:
        $ref: '#/components/schemas/Item'
    pagination:
      type: object
      properties:
        page:
          type: integer
        pageSize:
          type: integer
        total:
          type: integer
```

### Standard Success Response Wrapper
```yaml
schema:
  type: object
  properties:
    status:
      type: integer
      example: 1000
    data:
      [actual data schema]
```

### Standard Error Response
```yaml
schema:
  type: object
  properties:
    status:
      type: integer
    error:
      type: object
      properties:
        code:
          type: integer
        message:
          type: string
```

## Validation Checklist

Before outputting the specification, verify:
- [ ] Valid OpenAPI 3.0.3 structure
- [ ] All paths have at least one operation
- [ ] All operations have at least one response
- [ ] All $ref references exist in components
- [ ] Examples match their schemas
- [ ] Required fields are marked
- [ ] Types are consistent (no mixing string/number)
- [ ] Arrays have items defined
- [ ] Security is properly configured
- [ ] YAML syntax is correct (proper indentation)
- [ ] All sample scenarios are covered

## Output Format

Always output:
1. Complete, valid YAML
2. Properly indented (2 spaces)
3. No extra comments unless helpful
4. Ready to paste into the import page
5. Include all examples from user input

---

**Remember**: The goal is to generate a specification that QA can immediately import and use for mocking. Prioritize accuracy and completeness over brevity.

