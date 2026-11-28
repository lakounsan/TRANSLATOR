import express from 'express';
import cors from 'cors';
import apiRoutes from './routes/apiRoutes.js';
import { errorHandler } from './middleware/errorMiddleware.js';
import { config } from './config/env.js';

const app = express();

// Middlewares
app.use(cors({
  origin: config.IS_PRODUCTION ? config.CORS_ORIGINS : true,
  credentials: true,
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static file serving for media assets
app.use('/uploads', express.static(config.STORAGE_DIR));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    name: 'VIDEO TRANSLATOR AI PRO API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api', apiRoutes);

// Global Error Handler
app.use(errorHandler);

export default app;
