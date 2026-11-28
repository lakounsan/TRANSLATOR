import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';
const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const config = {
  PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  IS_PRODUCTION: isProduction,
  MONGODB_URI: process.env.MONGODB_URI || (isProduction ? '' : 'mongodb://127.0.0.1:27017/videotranslator'),
  JWT_SECRET: process.env.JWT_SECRET || (isProduction ? '' : 'local_dev_only_change_me_jwt_secret_2026'),
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || (isProduction ? '' : 'local_dev_only_change_me_refresh_secret_2026'),
  JWT_EXPIRES_IN: '1d',
  JWT_REFRESH_EXPIRES_IN: '7d',
  STORAGE_DIR: path.resolve(process.env.STORAGE_DIR || path.join(__dirname, '../../uploads')),
  MAX_FILE_SIZE_MB: process.env.MAX_FILE_SIZE_MB ? parseInt(process.env.MAX_FILE_SIZE_MB, 10) : 2048,
  PYTHON_PATH: process.env.PYTHON_PATH || 'python3',
  TRANSCRIPTION_SERVICE_URL: (process.env.TRANSCRIPTION_SERVICE_URL || 'http://127.0.0.1:5050').replace(/\/$/, ''),
  TRANSCRIPTION_SERVICE_TOKEN: process.env.TRANSCRIPTION_SERVICE_TOKEN || '',
  CORS_ORIGINS: corsOrigins,
  ENCRYPTION_KEY: process.env.ENCRYPTION_KEY || (isProduction ? '' : '0123456789abcdef0123456789abcdef'),
  INITIAL_ADMIN_EMAIL: process.env.INITIAL_ADMIN_EMAIL || (isProduction ? '' : 'admin@videotranslator.ai'),
  INITIAL_ADMIN_PASSWORD: process.env.INITIAL_ADMIN_PASSWORD || (isProduction ? '' : 'Admin@123456'),
};

export function validateProductionConfig(): void {
  if (!config.IS_PRODUCTION) return;
  const required: Array<[string, string]> = [
    ['MONGODB_URI', config.MONGODB_URI],
    ['JWT_SECRET', config.JWT_SECRET],
    ['JWT_REFRESH_SECRET', config.JWT_REFRESH_SECRET],
    ['ENCRYPTION_KEY', config.ENCRYPTION_KEY],
    ['INITIAL_ADMIN_EMAIL', config.INITIAL_ADMIN_EMAIL],
    ['INITIAL_ADMIN_PASSWORD', config.INITIAL_ADMIN_PASSWORD],
  ];
  const missing = required.filter(([, value]) => !value).map(([name]) => name);
  if (missing.length) throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
  if (config.JWT_SECRET.length < 32 || config.JWT_REFRESH_SECRET.length < 32) {
    throw new Error('JWT_SECRET and JWT_REFRESH_SECRET must each be at least 32 characters');
  }
  if (config.ENCRYPTION_KEY.length !== 32) throw new Error('ENCRYPTION_KEY must be exactly 32 characters');
  if (!config.CORS_ORIGINS.length) throw new Error('CORS_ORIGIN must contain the deployed frontend origin');
}
