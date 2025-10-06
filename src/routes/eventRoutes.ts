import { Router, Request, Response } from 'express';
import { EventService } from '../services/eventService';
import { authenticate } from '../middleware/auth';
import { validateRequest, validateQueryParams } from '../middleware/validation';
import { createEventSchema, updateEventSchema, queryParamsSchema } from '../validation/eventValidation';
import { EventsResponse, ErrorResponse, EventStatus } from '../types/event';

export const createEventRoutes = (eventService: EventService): Router => {
  const router = Router();

  router.post('/', authenticate, validateRequest(createEventSchema), async (req: Request, res: Response): Promise<void> => {
    try {
      const event = await eventService.createEvent(req.body);
      res.status(201).json(event);
    } catch (error) {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to create event'
        }
      };
      res.status(500).json(errorResponse);
    }
  });

  router.patch('/:id', authenticate, validateRequest(updateEventSchema), async (req: Request, res: Response): Promise<void> => {
    try {
      const event = await eventService.updateEvent(req.params.id, req.body);
      
      if (!event) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'NOT_FOUND',
            message: 'Event not found'
          }
        };
        res.status(404).json(errorResponse);
        return;
      }

      res.json(event);
    } catch (error) {
      if (error instanceof Error && error.message.includes('Invalid status transition')) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'VALIDATION_ERROR',
            message: error.message
          }
        };
        res.status(400).json(errorResponse);
        return;
      }

      const errorResponse: ErrorResponse = {
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to update event'
        }
      };
      res.status(500).json(errorResponse);
    }
  });

  router.get('/', authenticate, validateQueryParams(queryParamsSchema), (req: Request, res: Response): void => {
    try {
      const { events, total } = eventService.getEvents(req.query);
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const totalPages = Math.ceil(total / limit);

      const response: EventsResponse = {
        events,
        pagination: {
          page,
          limit,
          total,
          totalPages
        }
      };

      res.json(response);
    } catch (error) {
      const errorResponse: ErrorResponse = {
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to retrieve events'
        }
      };
      res.status(500).json(errorResponse);
    }
  });

  return router;
};