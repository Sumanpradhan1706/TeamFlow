# TeamFlow — API Design

## Conventions

- Base URL: `http://localhost:8080/api`
- Format: JSON (`Content-Type: application/json`)
- Authentication: `Authorization: Bearer <JWT>` (planned)
- Response envelope:

```json
{
  "success": true,
  "message": "optional message",
  "data": { ... }
}
```

Error response:
```json
{
  "status": 400,
  "error": "Validation Failed",
  "message": "One or more fields have validation errors",
  "path": "/api/users",
  "timestamp": "2026-11-20T00:00:00",
  "validationErrors": {
    "email": "must be a valid email",
    "password": "must be at least 8 characters"
  }
}
```

## HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | Success |
| 201 | Created |
| 204 | No Content (delete success) |
| 400 | Bad Request / Validation Error |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 500 | Internal Server Error |

## Implemented Endpoints

| Method | Path | Description | Status |
|---|---|---|---|
| GET | /api/health | Service health check | ✅ Implemented |
| GET | /actuator/health | Spring Actuator health | ✅ Available |
| GET | /swagger-ui.html | API documentation UI | ✅ Available |

## Planned Endpoint Groups

| Group | Base Path | Status |
|---|---|---|
| Authentication | /api/auth | 🔄 Planned |
| Users | /api/users | 🔄 Planned |
| Projects | /api/projects | 🔄 Planned |
| Tasks | /api/tasks | 🔄 Planned |
| Comments | /api/comments | 🔄 Planned |
| Attachments | /api/attachments | 🔄 Planned |
| Notifications | /api/notifications | 🔄 Planned |
| Time Entries | /api/time-entries | 🔄 Planned |
| Milestones | /api/milestones | 🔄 Planned |
| Dashboard | /api/dashboard | 🔄 Planned |

## Authentication Flow (Planned)

```
POST /api/auth/register
  Body: { "name": "...", "email": "...", "password": "..." }
  Response: 201 { "message": "User registered successfully" }

POST /api/auth/login
  Body: { "email": "...", "password": "..." }
  Response: 200 { "token": "eyJ...", "type": "Bearer", "expiresIn": 86400 }

POST /api/auth/refresh
  Header: Authorization: Bearer <refresh_token>
  Response: 200 { "token": "eyJ..." }

POST /api/auth/logout
  Header: Authorization: Bearer <token>
  Response: 204
```
