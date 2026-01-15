# OpenAPI Generation Prompt Examples

This file contains example prompts that users can provide to AI agents to generate OpenAPI specifications.

---

## Example 1: Simple GET Endpoint

**User Prompt:**

```
Please generate an OpenAPI spec for this API:

Endpoint: GET /api/users/{id}

Sample Request:
Header:
{
  "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}

Sample Response:
200 OK - Success
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "name": "John Doe",
  "email": "john.doe@example.com",
  "createdAt": "2024-01-15T10:30:00Z"
}

404 Not Found
{
  "error": "User not found"
}
```

---

## Example 2: POST with Complex Request/Response

**User Prompt:**

```
Generate OpenAPI spec for creating a campaign:

Endpoint: POST /api/campaigns

Sample Request:
Header:
{
  "Authorization": "Bearer eyJhbGciOiJSUzI1NiIsInR5cCIgOiAiSldUIiwia2lkIiA6ICJTdnlGUDd3OVdsM25icTh2aFhfZ1d4bjlocF9rOTNSMFVEVHBqVGt6Qk1RIn0...",
  "Accept-Language": "TH"
}

Body:
{
  "campaignId": "CP12345678"
}

Sample Response:
200 OK - Success
{
  "status": 1000,
  "data": {
    "campaignId": "CP12345678",
    "refCampaignId": "CP12345678",
    "status": "DRAFT",
    "createdAt": "2024-06-30T23:59:59Z",
    "createdBy": "example@mail.co.th",
    "updatedAt": "2024-06-30T23:59:59Z",
    "updatedBy": "example@mail.co.th",
    "campaignDetails": {
      "merchantId": "MP1717657512811675",
      "brandId": "BR1717657512811675",
      "brandDisplayName": "คาเฟ่ อเมซอน",
      "campaignNameTh": "คูปองส่วนลดคาเฟ่ อเมซอน มูลค่า 280 บาท",
      "campaignNameEn": "Discount coupon for Cafe Amazon worth 280 baht"
    },
    "campaignImages": [
      {
        "id": "01904fc1-8b0b-7947-bcbd-cefe34a9986d",
        "s3Key": "campaigns/01907948-f085-735f-9607-e9cf60c9ed30/campaign-1.jpg",
        "fullUrl": "https://example.s3.amazonaws.com/campaign-1.jpg",
        "type": "COVER",
        "orderSeq": 1
      }
    ],
    "campaignPrice": {
      "faceAmount": "100.00",
      "merchantSubsidy": "10.00",
      "sellingPrice": "80.00",
      "totalCoupon": 500
    }
  }
}

400 Bad Request - Not found
{
  "status": 4000,
  "error": {
    "code": 500002,
    "message": "Not found"
  }
}

400 Bad Request - Invalid Request
{
  "status": 4000,
  "error": {
    "code": 500003,
    "message": "Invalid Request"
  }
}

500 Internal Server Error
{
  "status": 5000,
  "error": {
    "code": 509999,
    "message": "Internal server error"
  }
}
```

---

## Example 3: Multiple Endpoints (CRUD)

**User Prompt:**

```
Create OpenAPI spec for Product API with these endpoints:

1. GET /api/products - List all products
Query params: page (integer), pageSize (integer), search (string)

Response 200:
{
  "data": [
    {
      "id": "prod-001",
      "name": "Laptop",
      "price": 999.99,
      "stock": 50,
      "category": "Electronics"
    }
  ],
  "pagination": {
    "page": 1,
    "pageSize": 20,
    "total": 100
  }
}

2. GET /api/products/{id} - Get single product
Response 200:
{
  "id": "prod-001",
  "name": "Laptop",
  "price": 999.99,
  "stock": 50,
  "category": "Electronics",
  "description": "High performance laptop"
}

Response 404:
{
  "error": "Product not found"
}

3. POST /api/products - Create product
Request:
{
  "name": "Laptop",
  "price": 999.99,
  "stock": 50,
  "category": "Electronics"
}

Response 201:
{
  "id": "prod-001",
  "name": "Laptop",
  "price": 999.99,
  "stock": 50,
  "category": "Electronics"
}

4. DELETE /api/products/{id}
Response 204: No content

All endpoints require:
Header: Authorization: Bearer {token}
```

---

## Example 4: gRPC-style Endpoint

**User Prompt:**

```
Generate OpenAPI for this gRPC endpoint converted to REST:

Endpoint: POST /api/orders/create

Request Headers:
{
  "x-request-id": "6385e9cf-e588-4bd2-a514-82804b62dae3",
  "x-user-id": "fbf9cf1c-4f96-443b-8f8a-0df029ac10fa",
  "x-username": "user@example.com"
}

Request Body:
{
  "orderId": "ORD-2024-001",
  "customerId": "CUST-123",
  "items": [
    {
      "productId": "PROD-001",
      "quantity": 2,
      "price": 50.00
    }
  ],
  "totalAmount": 100.00,
  "paymentMethod": "CREDIT_CARD"
}

Response 200:
{
  "orderId": "ORD-2024-001",
  "status": "PENDING",
  "createdAt": "2024-01-15T10:30:00Z",
  "estimatedDelivery": "2024-01-20T10:30:00Z"
}

Response 400:
{
  "error": {
    "code": "INVALID_PAYMENT",
    "message": "Payment method not supported"
  }
}
```

---

## Example 5: File Upload Endpoint

**User Prompt:**

```
Create OpenAPI spec for file upload:

Endpoint: POST /api/uploads/image

Request:
Content-Type: multipart/form-data
- file: (binary)
- description: "Profile picture"
- category: "avatar"

Header:
{
  "Authorization": "Bearer {token}"
}

Response 200:
{
  "fileId": "file-12345",
  "url": "https://cdn.example.com/images/file-12345.jpg",
  "size": 1024000,
  "mimeType": "image/jpeg",
  "uploadedAt": "2024-01-15T10:30:00Z"
}

Response 400:
{
  "error": "File size exceeds limit of 5MB"
}

Response 415:
{
  "error": "Unsupported media type. Only JPEG, PNG allowed"
}
```

---

## Example 6: Minimal Prompt

**User Prompt:**

```
Generate OpenAPI for:

GET /api/health
Response: {"status": "ok", "timestamp": "2024-01-15T10:30:00Z"}
```

---

## Example 7: With Query Parameters and Filters

**User Prompt:**

```
Create OpenAPI spec:

GET /api/transactions

Query Parameters:
- startDate: 2024-01-01 (required, date format)
- endDate: 2024-01-31 (required, date format)
- status: COMPLETED | PENDING | FAILED (optional, enum)
- minAmount: 100.00 (optional, number)
- maxAmount: 1000.00 (optional, number)

Response 200:
{
  "transactions": [
    {
      "id": "txn-001",
      "amount": 250.50,
      "status": "COMPLETED",
      "timestamp": "2024-01-15T10:30:00Z",
      "description": "Payment for order #123"
    }
  ],
  "summary": {
    "totalAmount": 250.50,
    "count": 1
  }
}

Response 400:
{
  "error": "Invalid date range"
}
```

---

## Example 8: Webhook Endpoint

**User Prompt:**

```
Generate OpenAPI for webhook:

POST /api/webhooks/payment
(This is a webhook that external service will call)

Request Headers:
{
  "X-Webhook-Signature": "sha256=abcdef123456...",
  "X-Event-Type": "payment.completed"
}

Request Body:
{
  "eventId": "evt-12345",
  "eventType": "payment.completed",
  "timestamp": "2024-01-15T10:30:00Z",
  "data": {
    "paymentId": "pay-12345",
    "orderId": "order-67890",
    "amount": 100.00,
    "currency": "USD",
    "status": "success"
  }
}

Response 200:
{
  "received": true
}

Response 401:
{
  "error": "Invalid signature"
}
```

---

## Tips for Writing Good Prompts

### ✅ DO:
- Include actual sample request/response data
- Specify all headers (especially auth)
- List all status codes and their scenarios
- Mention data types when obvious (dates, UUIDs, enums)
- Include nested objects and arrays in examples
- Specify query parameters with types
- Mention any special formats (date-time, email, etc.)

### ❌ DON'T:
- Use placeholder values like "..." or "xxx"
- Skip error responses
- Forget authentication headers
- Mix different data types for same field
- Leave out HTTP methods
- Ignore nested structures

### Minimal Required Information:
1. HTTP Method + Path
2. At least one success response (200/201)
3. Response body structure

### Recommended Additional Information:
4. Request headers (especially auth)
5. Request body (for POST/PUT/PATCH)
6. Error responses (400, 404, 500)
7. Query/path parameters
8. Enum values if applicable
9. Data format hints (dates, UUIDs, etc.)

---

## Quick Templates

### Template 1: Basic GET
```
GET /api/{resource}
Response 200: {sample JSON}
Response 404: {error JSON}
Auth: Bearer token
```

### Template 2: Basic POST
```
POST /api/{resource}
Body: {request JSON}
Response 201: {created JSON}
Response 400: {validation error JSON}
Auth: Bearer token
```

### Template 3: Full CRUD
```
Endpoints:
- GET /api/{resource} - list
- GET /api/{resource}/{id} - get one
- POST /api/{resource} - create
- PUT /api/{resource}/{id} - update
- DELETE /api/{resource}/{id} - delete

[Include sample responses for each]
Auth: Bearer token
```

---

**Note:** Copy any of these examples, modify with your actual API details, and provide to the AI agent to generate a complete OpenAPI specification ready for import!

