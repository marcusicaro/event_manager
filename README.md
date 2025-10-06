# Event Service API

A TypeScript Node.js backend service for managing events with authentication, notifications, and AI-powered summaries. Built as a take-home challenge demonstrating clean architecture, comprehensive testing, and production-ready features.

## Features

- **Event Management**: Create, update, and query events with status transitions
- **Authentication**: Bearer token authentication for admin endpoints
- **Public API**: Secure public endpoints with field projection
- **AI Summaries**: Real-time streaming summaries with caching
- **Notifications**: Async notification system (console-based, AWS-ready)
- **Validation**: Comprehensive input validation with detailed error responses
- **Testing**: Full end-to-end test coverage
- **Docker Support**: Production-ready containerization
- **Health Checks**: Built-in health monitoring

## Quick Start

### Prerequisites

- Node.js 18+ 
- npm 8+
- Docker (optional)

### Local Development

```bash
# Clone and install dependencies
git clone <repository-url>
cd event-service
npm install

# Start development server
npm run dev

# API will be available at http://localhost:3000
# Health check: http://localhost:3000/health
```

### Docker Setup

```bash
# Build and run with Docker Compose
docker-compose up

# Or build and run manually
docker build -t event-service .
docker run -p 3000:3000 event-service
```

## API Documentation

### Authentication

Admin endpoints require `Authorization: Bearer admin-token-123` header.

### Endpoints

#### POST /events
Create a new event (requires auth).

```bash
curl -X POST http://localhost:3000/events \
  -H "Authorization: Bearer admin-token-123" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Tech Conference 2025",
    "startAt": "2025-09-01T10:00:00Z",
    "endAt": "2025-09-01T18:00:00Z",
    "location": "São Paulo",
    "status": "DRAFT",
    "internalNotes": "VIP list pending",
    "createdBy": "admin@example.com"
  }'
```

**Response**: 201 Created
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "title": "Tech Conference 2025",
  "startAt": "2025-09-01T10:00:00Z",
  "endAt": "2025-09-01T18:00:00Z",
  "location": "São Paulo",
  "status": "DRAFT",
  "internalNotes": "VIP list pending",
  "createdBy": "admin@example.com",
  "updatedAt": "2025-10-06T10:30:00Z"
}
```

#### PATCH /events/:id
Update event status or internal notes (requires auth).

```bash
curl -X PATCH http://localhost:3000/events/123e4567-e89b-12d3-a456-426614174000 \
  -H "Authorization: Bearer admin-token-123" \
  -H "Content-Type: application/json" \
  -d '{"status": "PUBLISHED"}'
```

**Valid Status Transitions**:
- DRAFT → PUBLISHED | CANCELLED
- PUBLISHED → CANCELLED
- CANCELLED → (no transitions allowed)

#### GET /events
Query events with filtering (requires auth).

```bash
# Basic query
curl -H "Authorization: Bearer admin-token-123" \
  "http://localhost:3000/events"

# Advanced filtering
curl -H "Authorization: Bearer admin-token-123" \
  "http://localhost:3000/events?dateFrom=2025-09-01&dateTo=2025-09-30&locations=São Paulo,Rio&status=PUBLISHED&page=1&limit=10"
```

**Query Parameters**:
- `dateFrom`, `dateTo`: YYYY-MM-DD format
- `locations`: Comma-separated, case-insensitive contains
- `status`: Comma-separated status values
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)

#### GET /public/events
Public event listing (no auth required).

```bash
curl "http://localhost:3000/public/events?locations=Paulo&page=1&limit=5"
```

**Response**: Only PUBLISHED/CANCELLED events with public fields
```json
{
  "events": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "title": "Tech Conference 2025",
      "startAt": "2025-09-01T10:00:00Z",
      "endAt": "2025-09-01T18:00:00Z",
      "location": "São Paulo",
      "status": "PUBLISHED",
      "isUpcoming": true
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 5,
    "total": 1,
    "totalPages": 1
  }
}
```

#### GET /public/events/:id/summary
Stream AI-generated event summary (no auth required).

```bash
curl "http://localhost:3000/public/events/123e4567-e89b-12d3-a456-426614174000/summary"
```

**Response**: Server-Sent Events stream
```
data: Join us for "Tech Conference 2025" on Friday, September 1, 2025 at 10:00 AM in São Paulo.
data: This exciting event promises to deliver an unforgettable experience...
event: end
data: 
```

**Headers**: 
- `Content-Type: text/event-stream`
- `X-Summary-Cache: HIT|MISS`

#### GET /health
System health check.

```bash
curl http://localhost:3000/health
```

**Response**: 200 OK
```json
{
  "status": "healthy",
  "timestamp": "2025-10-06T10:30:00Z",
  "uptime": 3600.5,
  "environment": "development",
  "version": "1.0.0"
}
```

### Error Response Format

All errors follow consistent structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "startAt",
        "message": "Must be in the future"
      }
    ]
  }
}
```

**Error Codes**:
- `VALIDATION_ERROR` (400): Input validation failed
- `UNAUTHORIZED` (401): Missing/invalid authentication
- `NOT_FOUND` (404): Resource not found
- `INTERNAL_SERVER_ERROR` (500): Unexpected server error

## Development

### Available Scripts

```bash
npm run dev          # Start development server with hot reload
npm run build        # Compile TypeScript to JavaScript
npm run start        # Start production server
npm run test         # Run test suite
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run tests with coverage report
npm run lint         # Run ESLint
npm run lint:fix     # Fix ESLint issues
```

### Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- --testNamePattern="Authentication"
```

**Test Coverage**:
- End-to-end API testing
- Authentication enforcement
- Status transition validation
- Public API security
- Error handling
- Event querying and filtering

### Docker Commands

```bash
# Development with hot reload
docker-compose --profile dev up

# Production build
docker-compose up

# Build image manually
docker build -t event-service .

# Run with custom environment
docker run -p 3000:3000 -e NODE_ENV=production event-service
```

## Architecture

### Module Boundaries

```
src/
├── types/          # TypeScript interfaces and enums
├── validation/     # Joi schemas for input validation
├── middleware/     # Express middleware (auth, validation, errors)
├── services/       # Business logic and external integrations
├── routes/         # HTTP route handlers
├── test/           # Test files and setup
└── index.ts        # Application entry point
```

### Key Design Decisions

**Event Status Management**: Implemented finite state machine for status transitions preventing invalid states.

**Authentication**: Simple bearer token for demo purposes, easily replaceable with JWT/OAuth.

**Public API Security**: Field projection ensures private data never leaks, even accidentally.

**Caching Strategy**: Content-based cache keys using MD5 hash of public fields, automatic invalidation on changes.

**Error Handling**: Centralized error middleware with consistent response format and detailed validation feedback.

**Testing Strategy**: Black-box testing focusing on observable behavior rather than implementation details.

### Rate Limiting Strategy

For production deployment, implement rate limiting:

```javascript
// Recommended rate limits
const limits = {
  public: '100 requests per 15 minutes per IP',
  admin: '1000 requests per 15 minutes per token',
  summary: '10 requests per minute per IP'
};
```

### Production Database Schema

Current in-memory storage easily migrates to PostgreSQL:

```sql
CREATE TABLE events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  location TEXT NOT NULL,
  status event_status NOT NULL DEFAULT 'DRAFT',
  internal_notes TEXT,
  created_by EMAIL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  CONSTRAINT valid_time_range CHECK (start_at < end_at),
  CONSTRAINT future_start CHECK (start_at > NOW())
);

CREATE TYPE event_status AS ENUM ('DRAFT', 'PUBLISHED', 'CANCELLED');
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_dates ON events(start_at, end_at);
CREATE INDEX idx_events_location ON events USING gin(to_tsvector('english', location));
```

### AWS Deployment Strategy

**Containerization**: 
- Use AWS ECS Fargate for serverless containers
- Application Load Balancer for high availability
- Auto-scaling based on CPU/memory metrics

**Database**:
- Amazon RDS PostgreSQL with Multi-AZ
- Read replicas for query performance
- Automated backups and point-in-time recovery

**Caching**:
- Amazon ElastiCache Redis for summary caching
- CloudFront CDN for static assets and API caching

**Notifications**:
- Replace console logger with Amazon SNS
- SQS for reliable async processing
- Lambda functions for notification handling

**Monitoring**:
- CloudWatch for logs and metrics
- X-Ray for distributed tracing
- Health check integration with ALB

**Security**:
- AWS IAM roles and policies
- Secrets Manager for sensitive configuration
- VPC with private subnets for database

### Sample Infrastructure as Code

```yaml
# docker-compose.production.yml
version: '3.8'
services:
  event-service:
    image: event-service:latest
    environment:
      - NODE_ENV=production
      - DATABASE_URL=${DATABASE_URL}
      - REDIS_URL=${REDIS_URL}
      - SNS_TOPIC_ARN=${SNS_TOPIC_ARN}
    deploy:
      replicas: 3
      resources:
        limits:
          memory: 512M
          cpus: '0.5'
```

## AI Usage Notes

### Where AI Helped

1. **Boilerplate Generation**: Express middleware, route handlers, and TypeScript interfaces
2. **Test Case Creation**: Comprehensive test scenarios and edge cases
3. **Error Handling**: Consistent error response patterns and validation messages
4. **Documentation**: API examples and architectural explanations
5. **Mock Data**: Realistic event data and AI summary generation

### Human Judgment Applied

1. **Architecture Decisions**: Module boundaries, service abstractions, and data flow
2. **Security Considerations**: Authentication strategy, field projection, and rate limiting
3. **Performance Optimizations**: Caching strategy, pagination, and database indexing
4. **Production Readiness**: Docker configuration, health checks, and deployment strategy
5. **Testing Strategy**: Test coverage priorities and validation scenarios

### Code Quality Assurance

- Manual review of all AI-generated code
- Consistent TypeScript typing throughout
- Integration testing to verify behavior
- Security review of public API endpoints
- Performance considerations for 10k+ events

## Production Considerations

### Performance

**Current Implementation**: Optimized for 10k+ events in memory
- O(n) filtering with early termination
- Pagination to limit response size
- Efficient cache key generation

**Database Migration**: Recommended optimizations
- Composite indexes on frequently queried fields
- Materialized views for complex aggregations
- Connection pooling and read replicas

### Security

- Input validation on all endpoints
- SQL injection prevention (when using database)
- Rate limiting and DDoS protection
- Secure headers (CORS, HSTS, CSP)
- Regular dependency updates

### Monitoring

- Application metrics (response times, error rates)
- Business metrics (events created, status transitions)
- Infrastructure metrics (CPU, memory, disk)
- Log aggregation and alerting

### Scalability

- Horizontal scaling with load balancers
- Database sharding strategies
- Microservice decomposition paths
- Event-driven architecture with message queues

## License

MIT License - see LICENSE file for details.

---

**Development Time**: ~5 hours focused work
**Last Updated**: October 6, 2025
**Node.js Version**: 18+
**TypeScript Version**: 5.3+