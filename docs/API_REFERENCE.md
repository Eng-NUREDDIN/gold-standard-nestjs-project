# API Reference

## Overview

This document provides a comprehensive reference for all API endpoints in the Gold Standard NestJS application.

## Base URL

- **Development**: `http://localhost:3000`
- **API Prefix**: `/api/v1`
- **Swagger Documentation**: `http://localhost:3000/api/docs`

---

## Authentication

All protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

---

## Users API

### Create User

Creates a new user in the system.

**Endpoint**: `POST /api/v1/users`

**Request Body**:
```json
{
  "email": "user@example.com",
  "name": "John Doe",
  "password": "SecurePass123"
}
```

**Response**: `201 Created`
```json
{
  "message": "User created successfully",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "email": "user@example.com",
    "name": "John Doe",
    "createdAt": "2025-11-27T10:00:00.000Z",
    "updatedAt": "2025-11-27T10:00:00.000Z"
  }
}
```

**Errors**:
- `409 Conflict`: User with email already exists
- `400 Bad Request`: Validation failed

---

### Get All Users

Retrieves a paginated list of users.

**Endpoint**: `GET /api/v1/users`

**Query Parameters**:
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10, max: 100)

**Example**: `GET /api/v1/users?page=1&limit=10`

**Response**: `200 OK`
```json
{
  "data": [
    {
      "id": "507f1f77bcf86cd799439011",
      "email": "user@example.com",
      "name": "John Doe",
      "createdAt": "2025-11-27T10:00:00.000Z",
      "updatedAt": "2025-11-27T10:00:00.000Z"
    }
  ],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10,
    "hasNextPage": true,
    "hasPrevPage": false
  }
}
```

---

### Get User by ID

Retrieves a specific user by ID.

**Endpoint**: `GET /api/v1/users/:id`

**Parameters**:
- `id`: User MongoDB ObjectId

**Example**: `GET /api/v1/users/507f1f77bcf86cd799439011`

**Response**: `200 OK`
```json
{
  "id": "507f1f77bcf86cd799439011",
  "email": "user@example.com",
  "name": "John Doe",
  "createdAt": "2025-11-27T10:00:00.000Z",
  "updatedAt": "2025-11-27T10:00:00.000Z"
}
```

**Errors**:
- `404 Not Found`: User not found

---

### Update User

Updates an existing user.

**Endpoint**: `PUT /api/v1/users/:id`

**Request Body** (all fields optional):
```json
{
  "email": "newemail@example.com",
  "name": "Jane Doe",
  "password": "NewPassword123"
}
```

**Response**: `200 OK`
```json
{
  "message": "User updated successfully",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "email": "newemail@example.com",
    "name": "Jane Doe",
    "createdAt": "2025-11-27T10:00:00.000Z",
    "updatedAt": "2025-11-27T11:00:00.000Z"
  }
}
```

**Errors**:
- `404 Not Found`: User not found
- `400 Bad Request`: Validation failed

---

### Delete User

Deletes a user from the system.

**Endpoint**: `DELETE /api/v1/users/:id`

**Response**: `204 No Content`

**Errors**:
- `404 Not Found`: User not found

---

## Health Check API

### Liveness Probe

Checks if the application is alive.

**Endpoint**: `GET /health`

**Response**: `200 OK`
```json
{
  "status": "ok",
  "info": {
    "database": {
      "status": "up"
    },
    "memory_heap": {
      "status": "up"
    },
    "memory_rss": {
      "status": "up"
    }
  }
}
```

---

### Readiness Probe

Checks if the application is ready to serve traffic.

**Endpoint**: `GET /health/ready`

**Response**: `200 OK`
```json
{
  "status": "ok",
  "info": {
    "database": {
      "status": "up"
    }
  }
}
```

---

### Startup Probe

Checks if the application has started successfully.

**Endpoint**: `GET /health/startup`

**Response**: `200 OK`

---

## Internationalization

The API supports multiple languages through headers.

**Language Header**: `lng: <language-code>`

Supported languages:
- `en`: English (default)
- `ar`: Arabic

**Example**:
```bash
curl -H "lng: ar" http://localhost:3000/api/v1/users
```

Response messages will be in Arabic.

---

## Error Responses

All errors follow this format:

```json
{
  "statusCode": 400,
  "timestamp": "2025-11-27T10:00:00.000Z",
  "path": "/api/v1/users",
  "method": "POST",
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "email must be a valid email"
    }
  ]
}
```

**Common HTTP Status Codes**:
- `200 OK`: Request successful
- `201 Created`: Resource created successfully
- `204 No Content`: Resource deleted successfully
- `400 Bad Request`: Invalid request parameters
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `409 Conflict`: Resource already exists
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server error

---

## Rate Limiting

**Global Limit**: 100 requests per minute per IP

**Response Headers**:
- `X-RateLimit-Limit`: Maximum requests allowed
- `X-RateLimit-Remaining`: Remaining requests
- `X-RateLimit-Reset`: Timestamp when limit resets

**Rate Limit Exceeded Response**: `429 Too Many Requests`
```json
{
  "statusCode": 429,
  "error": "Too Many Requests",
  "message": "Rate limit exceeded. Try again in 60 seconds.",
  "expiresIn": 60
}
```

---

## Pagination

List endpoints support pagination with query parameters:

- `page`: Page number (starts at 1)
- `limit`: Items per page (max 100)

**Response includes metadata**:
```json
{
  "data": [...],
  "meta": {
    "total": 250,
    "page": 2,
    "limit": 10,
    "totalPages": 25,
    "hasNextPage": true,
    "hasPrevPage": true
  }
}
```

---

## Best Practices

1. **Always validate input**: Use the DTO validation
2. **Handle errors gracefully**: Check response status codes
3. **Use pagination**: Don't fetch all records at once
4. **Respect rate limits**: Implement backoff strategies
5. **Set language header**: For proper i18n responses
6. **Use HTTPS in production**: Never send credentials over HTTP
