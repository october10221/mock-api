# Quick Start: Import OpenAPI with Multiple Responses

## 🚀 For QA Teams (No Dev Skills Needed)

### Option 1: You Have an OpenAPI Spec

1. **Go to:** Dashboard → Your Project → "Import from OpenAPI"
2. **Paste:** Your OpenAPI YAML or JSON
3. **Click:** "Validate & Preview"
4. **Review:** All endpoints and responses that will be created
5. **Click:** "Import into Project"
6. **Done!** All responses created automatically

### Option 2: Generate Spec with AI

**Step 1: Prepare Your Info**
```
Endpoint: POST /api/campaigns/detail
Headers: Authorization: Bearer {token}
Body: {"campaignId": "CP123"}

Success Response (Draft):
{"status": 1000, "data": {"campaignId": "CP123", "status": "DRAFT"}}

Success Response (Approved):
{"status": 1000, "data": {"campaignId": "CP123", "status": "APPROVED"}}

Error Response:
{"status": 4000, "error": {"code": 500002, "message": "Not found"}}
```

**Step 2: Ask AI**
```
Generate an OpenAPI 3.0.3 spec for this API:
[paste your info above]
```

**Step 3: Import**
- Copy AI-generated YAML
- Follow Option 1 steps above

## 📝 Example Files

Try these examples right now:

### Simple Example
```bash
# Copy content of: test-multiple-responses.yaml
# This creates:
# - 3 different success responses (Active, Inactive, Premium User)
# - 1 not found error
# - 1 server error
```

### Real-World Example
```bash
# Copy content of: campaign-detail-spec.yaml
# This creates:
# - 4 different campaign states (DRAFT, APPROVED, PENDING, REJECTED)
# - 2 different 400 errors
# - 1 500 error
```

## ✅ What You Get

**From this OpenAPI:**
```yaml
responses:
  '200':
    examples:
      draft:
        value: {status: "DRAFT"}
      approved:
        value: {status: "APPROVED"}
  '404':
    example: {error: "Not found"}
```

**You get:**
- ✓ "draft" response (200, default)
- ✓ "approved" response (200)
- ✓ "404 Response" (404)

**Total: 3 responses created automatically!**

## 🎯 Use Cases

### Scenario Testing
- Import spec with 5 different user states
- Switch between them in UI
- Test frontend with all scenarios

### Error Simulation
- Import spec with all error codes
- Test error handling
- No manual response creation

### State Transitions
- Draft → Pending → Approved → Rejected
- All states available immediately
- Test workflow without backend

## 📚 More Help

- **AI Instructions:** `OPENAPI_GENERATION_INSTRUCTIONS.md`
- **Example Prompts:** `OPENAPI_PROMPT_EXAMPLES.md`
- **Feature Details:** `MULTIPLE_RESPONSES_FEATURE.md`
- **Full Docs:** `README.md`

## 💡 Pro Tips

1. **Import Mode:**
   - First import? Use "Create New"
   - Re-importing with changes? Use "Merge/Update" to avoid duplicates
   - Testing? Use "Create New" in separate test project

2. **Name Your Examples**
   ```yaml
   examples:
     activeUser:      # ← Good: Descriptive name
       summary: Active User  # ← Even better: Add summary
       value: {...}
   ```

3. **Use Multiple Status Codes**
   ```yaml
   responses:
     '200': ...
     '400': ...
     '404': ...
     '500': ...
   ```
   Each creates separate responses!

4. **AI-Friendly Format**
   When asking AI to generate specs:
   - Provide sample request/response
   - List all scenarios
   - Mention status codes
   - Include error cases

## 🐛 Troubleshooting

**Preview shows 0 responses?**
- Check YAML syntax
- Ensure `responses` section exists
- Verify `examples` or `example` present

**Import fails?**
- Validate OpenAPI format (must have `openapi: 3.0.3`)
- Check for required fields
- Review error message

**Wrong response created?**
- Check example structure
- Ensure `value` field exists
- Verify status code is numeric

---

**Ready? Go import your first spec!** 🎉

