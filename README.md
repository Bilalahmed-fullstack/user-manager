# User Data API - Express.js Backend

A production-ready Express.js API with advanced caching strategies, rate limiting, and asynchronous processing. Built with TypeScript, following SOLID principles and design patterns.

## Features

- **Advanced LRU Cache**: In-memory cache with 60-second TTL, automatic cleanup, and comprehensive statistics
- **Rate Limiting**: Token bucket algorithm supporting 10 requests/minute with burst capacity of 5 requests/10 seconds
- **Asynchronous Processing**: Queue-based system for handling database operations without blocking
- **Concurrent Request Handling**: Deduplication mechanism to prevent duplicate database calls
- **Prometheus Metrics**: Optional monitoring with configurable metrics collection
- **Swagger Documentation**: Complete API documentation with request/response schemas
- **Structured Logging**: Pino logger with colored output for development
- **Type Safety**: Full TypeScript with strict mode enabled
- **Error Handling**: Centralized error handling with custom error classes
- **API Versioning**: RESTful API with `/api/v1/` prefix

## Architecture

The application follows a layered architecture with clear separation of concerns:

```
src/
├── config/           # Configuration management
├── controllers/      # Request handlers
├── services/         # Business logic layer
├── repositories/     # Data access layer
├── middleware/       # Express middleware
├── cache/           # LRU cache implementation
├── queue/           # Async processing queue
├── types/           # TypeScript interfaces
├── utils/           # Helper utilities
├── routes/          # Route definitions
├── swagger/         # API documentation
└── monitoring/      # Prometheus metrics
```

### Design Patterns

- **Strategy Pattern**: Cache implementation allows for different caching strategies
- **Factory Pattern**: Logger and cache creation
- **Singleton Pattern**: Cache manager and rate limiter instances
- **Repository Pattern**: Data access abstraction
- **Dependency Injection**: Services and controllers receive dependencies via constructor

### SOLID Principles

- **Single Responsibility**: Each class has a single, well-defined purpose
- **Open/Closed**: Extensible through interfaces and abstractions
- **Liskov Substitution**: Interfaces ensure substitutability
- **Interface Segregation**: Focused interfaces for specific needs
- **Dependency Inversion**: High-level modules depend on abstractions

## Prerequisites

- Node.js >= 18.x
- pnpm (or npm/yarn)

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd user-manager
```

2. Install dependencies:
```bash
pnpm install
```

3. Create a `.env` file (optional, defaults are provided):
```bash
cp .env.example .env
```

## Configuration

Environment variables (with defaults):

- `NODE_ENV`: Environment mode (default: `development`)
- `PORT`: Server port (default: `3000`)
- `ENABLE_PROMETHEUS`: Enable Prometheus metrics (default: `false`)
- `CACHE_TTL_SECONDS`: Cache time-to-live in seconds (default: `60`)
- `RATE_LIMIT_MAX_REQUESTS`: Maximum requests per window (default: `10`)
- `RATE_LIMIT_WINDOW_MS`: Rate limit window in milliseconds (default: `60000`)
- `RATE_LIMIT_BURST`: Burst capacity (default: `5`)
- `RATE_LIMIT_BURST_WINDOW_MS`: Burst window in milliseconds (default: `10000`)

## Running the Application

### Development
```bash
pnpm dev
```

### Production
```bash
pnpm build
pnpm start
```

The server will start on `http://localhost:3000` (or your configured port).

## API Endpoints

All endpoints are prefixed with `/api/v1/`.

### Get User by ID
```http
GET /api/v1/users/:id
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  }
}
```

### Create User
```http
POST /api/v1/users
Content-Type: application/json

{
  "name": "Jane Smith",
  "email": "jane@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": 4,
    "name": "Jane Smith",
    "email": "jane@example.com"
  }
}
```

### Get Cache Status
```http
GET /api/v1/cache-status
```

**Response:**
```json
{
  "success": true,
  "data": {
    "cacheSize": 3,
    "hits": 15,
    "misses": 5,
    "hitRate": 75.0,
    "averageResponseTime": 2.5
  }
}
```

### Clear Cache
```http
DELETE /api/v1/cache
```

**Response:**
```json
{
  "success": true,
  "message": "Cache cleared successfully"
}
```

### Health Check
```http
GET /health
```

## API Documentation

Interactive Swagger documentation is available at:
```
http://localhost:3000/api-docs
```

## Prometheus Metrics

When `ENABLE_PROMETHEUS=true`, metrics are available at:
```
http://localhost:3000/metrics
```

Available metrics:
- `http_requests_total`: Total HTTP requests by method, route, and status
- `http_request_duration_seconds`: Request duration histogram
- `cache_hits_total`: Total cache hits
- `cache_misses_total`: Total cache misses
- Default Node.js metrics (CPU, memory, etc.)

## Caching Strategy

The application uses a custom LRU (Least Recently Used) cache implementation:

- **TTL**: 60 seconds (configurable)
- **Capacity**: 1000 entries
- **Automatic Cleanup**: Background task runs every 10 seconds to remove stale entries
- **Statistics**: Tracks hits, misses, size, and average response time
- **Concurrent Requests**: Deduplication prevents multiple database calls for the same user ID

### Cache Behavior

1. **Cache Hit**: Returns immediately from cache (no database call)
2. **Cache Miss**: Fetches from database, caches result, returns data
3. **Concurrent Requests**: If multiple requests arrive for the same uncached user ID, only the first triggers a database call. Subsequent requests wait for the first to complete and share the result.

## Rate Limiting

Implements a token bucket algorithm with two-tier limiting:

1. **Burst Limit**: 5 requests per 10-second window
2. **Sustained Limit**: 10 requests per 60-second window

When rate limit is exceeded, the API returns:
- Status Code: `429 Too Many Requests`
- Response includes `retryAfter` field indicating seconds to wait

## Asynchronous Processing

Database operations are simulated through an async queue system:

- **Queue-based**: Requests are queued and processed asynchronously
- **Worker Pool**: Configurable concurrency (default: 5 workers)
- **Non-blocking**: API remains responsive during database operations
- **Simulated Delay**: 200ms delay to simulate real database latency

## Error Handling

The application uses custom error classes for different scenarios:

- `NotFoundError` (404): Resource not found
- `RateLimitError` (429): Rate limit exceeded
- `ValidationError` (400): Request validation failed
- `AppError`: Base error class for operational errors

All errors are logged and returned in a consistent format:
```json
{
  "success": false,
  "error": "Error message"
}
```

## Logging

Structured logging using Pino:

- **Development**: Colored, pretty-printed output
- **Production**: JSON format for log aggregation
- **Request Logging**: One-liner per request with method, URL, status, duration, and IP
- **Log Levels**: Debug, Info, Warn, Error

Example log output:
```
[2024-01-15 10:30:45] INFO: GET /api/v1/users/1 200 5ms
```

## Testing

### Manual Testing with Postman/curl

1. **First Request** (cache miss):
```bash
curl http://localhost:3000/api/v1/users/1
```
Response time: ~200ms (database simulation)

2. **Second Request** (cache hit):
```bash
curl http://localhost:3000/api/v1/users/1
```
Response time: <5ms (from cache)

3. **Test Rate Limiting**:
```bash
for i in {1..15}; do curl http://localhost:3000/api/v1/users/1; done
```
After 10 requests, you'll receive 429 responses.

4. **Test Concurrent Requests**:
```bash
# Run multiple requests simultaneously
for i in {1..5}; do curl http://localhost:3000/api/v1/users/2 & done; wait
```
All requests should share the same database call.

## Mock Data

Mock user data is stored in `data/mock-users.json`. The file is automatically loaded at startup and persisted when new users are created.

To add more mock users, edit the JSON file or use the POST endpoint.

## Performance Optimizations

1. **LRU Cache**: Reduces database load by caching frequently accessed data
2. **Request Deduplication**: Prevents duplicate database calls for concurrent requests
3. **Async Queue**: Non-blocking database operations
4. **Efficient Data Structures**: Map-based cache for O(1) lookups
5. **Background Cleanup**: Automatic removal of stale cache entries

## Production Considerations

- **Environment Variables**: Use proper environment configuration
- **Logging**: Configure log aggregation service (e.g., ELK, Datadog)
- **Monitoring**: Enable Prometheus for production monitoring
- **Rate Limiting**: Adjust limits based on expected traffic
- **Cache Size**: Tune cache capacity based on memory constraints
- **Error Tracking**: Integrate error tracking service (e.g., Sentry)
- **Health Checks**: Use `/health` endpoint for load balancer health checks

## License

ISC

