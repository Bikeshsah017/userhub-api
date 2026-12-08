import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { fileURLToPath } from 'node:url';
import { config } from './config/env.js';
import { openapi } from './config/swagger.js';
import { UserRepository } from './repositories/user.repository.js';
import { UserService } from './services/user.service.js';
import { apiRoutes } from './routes/index.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { send } from './utils/ApiResponse.js';

export function createApp({ repository = new UserRepository(), logging = true } = {}) {
  const app = express();
  app.set('env', config.environment);
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: { directives: { 'upgrade-insecure-requests': null } } }));
  app.use(cors({ origin: config.origins, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] }));
  if (logging) app.use(morgan(':method :status :response-time ms'));
  app.use(express.json({ limit: '16kb' }));
  app.get('/health', (req, res) => send(res, 'Server healthy', { status: 'up' }));
  app.get('/openapi.json', (req, res) => res.json(openapi));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(null, { swaggerOptions: { url: '/openapi.json' } }));
  app.use('/api/v1', apiRoutes(new UserService(repository)));
  app.use(express.static(fileURLToPath(new URL('../public/', import.meta.url))));
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
