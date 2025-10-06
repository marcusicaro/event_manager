import { Router, Request, Response } from 'express';
import { EventService } from '../services/eventService';
import { AISummaryService } from '../services/aiSummaryService';
import { validateQueryParams } from '../middleware/validation';
import { queryParamsSchema } from '../validation/eventValidation';
import { PublicEventsResponse, ErrorResponse } from '../types/event';

export const createPublicRoutes = (
  eventService: EventService, 
  aiSummaryService: AISummaryService
): Router => {
  const router = Router();

  router.get('/events', validateQueryParams(queryParamsSchema), (req: Request, res: Response): void => {
    try {
      const { events, total } = eventService.getPublicEvents(req.query);
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const totalPages = Math.ceil(total / limit);

      const response: PublicEventsResponse = {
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

  router.get('/events/:id/summary', async (req: Request, res: Response): Promise<void> => {
    try {
      const event = eventService.getPublicEventById(req.params.id);
      
      if (!event) {
        const errorResponse: ErrorResponse = {
          error: {
            code: 'NOT_FOUND',
            message: 'Event not found or not publicly available'
          }
        };
        res.status(404).json(errorResponse);
        return;
      }

      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Cache-Control'
      });

      let cacheStatus = 'MISS';
      let fullSummary = '';

      for await (const { chunk, cacheHit, isComplete } of aiSummaryService.streamSummary(event)) {
        if (cacheHit) {
          cacheStatus = 'HIT';
          res.write(`data: ${chunk}\n\n`);
          break;
        } else {
          fullSummary += chunk;
          res.write(`data: ${chunk}\n\n`);
          
          if (isComplete) {
            break;
          }
        }
      }

      res.setHeader('X-Summary-Cache', cacheStatus);
      res.write('event: end\ndata: \n\n');
      res.end();

    } catch (error) {
      console.error('Summary streaming error:', error);
      res.status(500).json({
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to generate summary'
        }
      });
    }
  });

  return router;
};