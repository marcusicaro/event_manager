import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createEventRoutes } from './routes/eventRoutes';
import { createPublicRoutes } from './routes/publicRoutes';
import { createHealthRoutes } from './routes/healthRoutes';
import { EventService } from './services/eventService';
import { ConsoleNotificationService } from './services/notificationService';
import { AISummaryService, InMemorySummaryCache } from './services/aiSummaryService';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const notificationService = new ConsoleNotificationService();
const eventService = new EventService(notificationService);
const summaryCache = new InMemorySummaryCache();
const aiSummaryService = new AISummaryService(summaryCache);

app.use('/events', createEventRoutes(eventService));
app.use('/public', createPublicRoutes(eventService, aiSummaryService));
app.use('/', createHealthRoutes());

app.use(notFoundHandler);
app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    console.log(`Event Service API running on port ${port}`);
    console.log(`Health check: http://localhost:${port}/health`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

export default app;