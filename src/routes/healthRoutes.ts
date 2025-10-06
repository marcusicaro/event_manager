import { Router, Request, Response } from 'express';

export const createHealthRoutes = (): Router => {
  const router = Router();

  router.get('/health', (req: Request, res: Response): void => {
    const healthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      version: '1.0.0'
    };

    res.json(healthStatus);
  });

  return router;
};