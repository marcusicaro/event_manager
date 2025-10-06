import request from 'supertest';
import app from '../index';
import { EventStatus } from '../types/event';

const ADMIN_TOKEN = 'admin-token-123';

describe('Event Service API', () => {
  describe('Authentication', () => {
    it('should reject requests without authorization header', async () => {
      const response = await request(app)
        .post('/events')
        .send({
          title: 'Test Event',
          startAt: '2025-12-01T10:00:00Z',
          endAt: '2025-12-01T12:00:00Z',
          location: 'Test Location'
        });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should reject requests with invalid token', async () => {
      const response = await request(app)
        .get('/events')
        .set('Authorization', 'Bearer invalid-token');

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('UNAUTHORIZED');
    });

    it('should allow public endpoints without authentication', async () => {
      const response = await request(app).get('/public/events');
      expect(response.status).toBe(200);
    });
  });

  describe('Event Creation', () => {
    it('should create a new event with valid data', async () => {
      const eventData = {
        title: 'Test Event',
        startAt: '2025-12-01T10:00:00Z',
        endAt: '2025-12-01T12:00:00Z',
        location: 'Test Location',
        status: 'DRAFT',
        internalNotes: 'Test notes',
        createdBy: 'test@example.com'
      };

      const response = await request(app)
        .post('/events')
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send(eventData);

      expect(response.status).toBe(201);
      expect(response.body.id).toBeDefined();
      expect(response.body.title).toBe(eventData.title);
      expect(response.body.status).toBe(EventStatus.DRAFT);
      expect(response.body.updatedAt).toBeDefined();
    });

    it('should reject event with empty title', async () => {
      const response = await request(app)
        .post('/events')
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send({
          title: '',
          startAt: '2025-12-01T10:00:00Z',
          endAt: '2025-12-01T12:00:00Z',
          location: 'Test Location'
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject event starting in the past', async () => {
      const response = await request(app)
        .post('/events')
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send({
          title: 'Past Event',
          startAt: '2020-01-01T10:00:00Z',
          endAt: '2020-01-01T12:00:00Z',
          location: 'Test Location'
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should reject event where startAt is after endAt', async () => {
      const response = await request(app)
        .post('/events')
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send({
          title: 'Invalid Event',
          startAt: '2025-12-01T14:00:00Z',
          endAt: '2025-12-01T12:00:00Z',
          location: 'Test Location'
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Event Status Transitions', () => {
    let eventId: string;

    beforeEach(async () => {
      const response = await request(app)
        .post('/events')
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send({
          title: 'Status Test Event',
          startAt: '2025-12-01T10:00:00Z',
          endAt: '2025-12-01T12:00:00Z',
          location: 'Test Location'
        });

      eventId = response.body.id;
    });

    it('should allow DRAFT to PUBLISHED transition', async () => {
      const response = await request(app)
        .patch(`/events/${eventId}`)
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send({ status: 'PUBLISHED' });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe(EventStatus.PUBLISHED);
    });

    it('should allow DRAFT to CANCELLED transition', async () => {
      const response = await request(app)
        .patch(`/events/${eventId}`)
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send({ status: 'CANCELLED' });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe(EventStatus.CANCELLED);
    });

    it('should allow PUBLISHED to CANCELLED transition', async () => {
      await request(app)
        .patch(`/events/${eventId}`)
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send({ status: 'PUBLISHED' });

      const response = await request(app)
        .patch(`/events/${eventId}`)
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send({ status: 'CANCELLED' });

      expect(response.status).toBe(200);
      expect(response.body.status).toBe(EventStatus.CANCELLED);
    });

    it('should reject PUBLISHED to DRAFT transition', async () => {
      await request(app)
        .patch(`/events/${eventId}`)
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send({ status: 'PUBLISHED' });

      const response = await request(app)
        .patch(`/events/${eventId}`)
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send({ status: 'DRAFT' });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Public API Security', () => {
    let draftEventId: string;
    let publishedEventId: string;

    beforeEach(async () => {
      const draftResponse = await request(app)
        .post('/events')
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send({
          title: 'Draft Event',
          startAt: '2025-12-01T10:00:00Z',
          endAt: '2025-12-01T12:00:00Z',
          location: 'Test Location',
          internalNotes: 'Secret notes',
          createdBy: 'admin@example.com'
        });

      draftEventId = draftResponse.body.id;

      const publishedResponse = await request(app)
        .post('/events')
        .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
        .send({
          title: 'Published Event',
          startAt: '2025-12-01T10:00:00Z',
          endAt: '2025-12-01T12:00:00Z',
          location: 'Test Location',
          status: 'PUBLISHED',
          internalNotes: 'Secret notes',
          createdBy: 'admin@example.com'
        });

      publishedEventId = publishedResponse.body.id;
    });

    it('should not expose draft events in public API', async () => {
      const response = await request(app).get('/public/events');
      
      expect(response.status).toBe(200);
      const draftEvent = response.body.events.find((e: any) => e.id === draftEventId);
      expect(draftEvent).toBeUndefined();
    });

    it('should expose published events in public API', async () => {
      const response = await request(app).get('/public/events');
      
      expect(response.status).toBe(200);
      const publishedEvent = response.body.events.find((e: any) => e.id === publishedEventId);
      expect(publishedEvent).toBeDefined();
      expect(publishedEvent.title).toBe('Published Event');
    });

    it('should not expose private fields in public API', async () => {
      const response = await request(app).get('/public/events');
      
      expect(response.status).toBe(200);
      const publishedEvent = response.body.events.find((e: any) => e.id === publishedEventId);
      
      expect(publishedEvent.internalNotes).toBeUndefined();
      expect(publishedEvent.createdBy).toBeUndefined();
      expect(publishedEvent.updatedAt).toBeUndefined();
      expect(publishedEvent.isUpcoming).toBeDefined();
    });
  });

  describe('Event Querying', () => {
    beforeEach(async () => {
      const events = [
        {
          title: 'São Paulo Event',
          startAt: '2025-12-01T10:00:00Z',
          endAt: '2025-12-01T12:00:00Z',
          location: 'São Paulo',
          status: 'PUBLISHED'
        },
        {
          title: 'Rio Event',
          startAt: '2025-12-02T10:00:00Z',
          endAt: '2025-12-02T12:00:00Z',
          location: 'Rio de Janeiro',
          status: 'PUBLISHED'
        },
        {
          title: 'Cancelled Event',
          startAt: '2025-12-03T10:00:00Z',
          endAt: '2025-12-03T12:00:00Z',
          location: 'Brasília',
          status: 'DRAFT'
        }
      ];

      for (const event of events) {
        const createResponse = await request(app)
          .post('/events')
          .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
          .send(event);
        
        if (event.title === 'Cancelled Event') {
          await request(app)
            .patch(`/events/${createResponse.body.id}`)
            .set('Authorization', `Bearer ${ADMIN_TOKEN}`)
            .send({ status: 'CANCELLED' });
        }
      }
    });

    it('should filter events by location', async () => {
      const response = await request(app)
        .get('/public/events?locations=Paulo');
      
      expect(response.status).toBe(200);
      expect(response.body.events).toHaveLength(1);
      expect(response.body.events[0].location).toBe('São Paulo');
    });

    it('should filter events by date range', async () => {
      const response = await request(app)
        .get('/public/events?dateFrom=2025-12-01&dateTo=2025-12-01');
      
      expect(response.status).toBe(200);
      expect(response.body.events).toHaveLength(1);
      expect(response.body.events[0].title).toBe('São Paulo Event');
    });

    it('should include cancelled events in public API', async () => {
      const response = await request(app).get('/public/events');
      
      expect(response.status).toBe(200);
      const cancelledEvent = response.body.events.find((e: any) => e.title === 'Cancelled Event');
      expect(cancelledEvent).toBeDefined();
      expect(cancelledEvent.status).toBe('CANCELLED');
    });
  });

  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app).get('/health');
      
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('healthy');
      expect(response.body.timestamp).toBeDefined();
      expect(response.body.uptime).toBeDefined();
    });
  });
});