import 'dotenv/config';
import cors from 'cors';
import express from 'express';
import { authenticateJwt } from './src/middleware/auth.js';
import { errorHandler } from './src/middleware/errorHandler.js';
import { authRouter } from './src/routes/auth.js';
import { matchesRouter } from './src/routes/matches.js';
import { profileRouter } from './src/routes/profile.js';
import { teamsRouter } from './src/routes/teams.js';

const app = express();
const PORT = Number.parseInt(process.env.PORT ?? '3000', 10);

app.use(
  cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: '*',
  })
);
app.use(express.json());

// Public discovery endpoint for browser visits
app.get('/', (_req, res) => {
  res.status(200).json({
    service: 'crickscore-api',
    status: 'running',
    runtime: 'Node.js / Express / TypeScript',
    storage: 'in-memory (migrated from H2/JPA)',
    endpoints: {
      public: [
        'GET /actuator/health',
        'GET /actuator/info',
        'POST /api/auth/request-otp',
        'POST /api/auth/verify-otp',
      ],
      protected: [
        'GET /api/test/protected',
        'POST /api/matches',
        'GET /api/matches',
        'GET /api/matches/:matchId',
        'POST /api/matches/:matchId/score',
        'GET /api/teams',
        'POST /api/teams',
        'POST /api/teams/:teamId/players',
        'POST /api/users/:userId/profile',
        'GET /api/users/:userId/profile',
      ],
    },
  });
});

// Spring Boot Actuator endpoints (public)
app.get('/actuator/health', (_req, res) => {
  res.status(200).json({ status: 'UP' });
});

app.get('/actuator/info', (_req, res) => {
  res.status(200).json({
    app: {
      name: 'crickscore-api',
    },
  });
});

// Public auth routes
app.use('/api/auth', authRouter);

// JWT-protected routes
app.use('/api', authenticateJwt);

app.get('/api/test/protected', (_req, res) => {
  res.status(200).type('text/plain').send('Protected OK');
});

app.use('/api/matches', matchesRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/users/:userId/profile', profileRouter);

app.use(errorHandler);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`crickscore-api listening on http://0.0.0.0:${PORT}`);
});
