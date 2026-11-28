import mongoose from 'mongoose';
import { config } from './env.js';

let mongod: any = null;

export const connectDatabase = async (): Promise<void> => {
  if (!config.MONGODB_URI) {
    throw new Error('MONGODB_URI is required. Configure MongoDB Atlas or another persistent MongoDB service.');
  }
  try {
    await mongoose.connect(config.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
    console.log('[Database] Connected to configured MongoDB database');
  } catch (err: any) {
    if (config.IS_PRODUCTION) {
      throw new Error(`Could not connect to production MongoDB: ${err.message}`);
    }
    console.warn(`[Database] External MongoDB unavailable: ${err.message}`);
    console.log('[Database] Starting development-only in-memory MongoDB fallback...');
    try {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      mongod = await MongoMemoryServer.create();
      await mongoose.connect(mongod.getUri());
      console.log('[Database] Development in-memory MongoDB started');
    } catch (memErr: any) {
      throw new Error(`Could not start development MongoDB fallback: ${memErr.message}`);
    }
  }

  // Seed default AI Providers and Superadmin if not exists
  await seedInitialData();
};

export const disconnectDatabase = async (): Promise<void> => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
};

async function seedInitialData() {
  try {
    const { User } = await import('../models/User.js');
    const { AIProvider } = await import('../models/AIProvider.js');
    const bcrypt = (await import('bcryptjs')).default;

    // Seed default admin
    const adminExists = await User.findOne({ email: config.INITIAL_ADMIN_EMAIL });
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash(config.INITIAL_ADMIN_PASSWORD, 10);
      await User.create({
        name: 'Super Admin',
        email: config.INITIAL_ADMIN_EMAIL,
        password: hashedPassword,
        role: 'superadmin',
        isActive: true,
      });
      console.log(`[Seed] Initial administrator created: ${config.INITIAL_ADMIN_EMAIL}`);
    }

    // Seed standard AI providers
    const providers = [
      {
        name: 'Faster Whisper (Local)',
        type: 'whisper',
        models: ['tiny', 'base', 'small', 'medium', 'large-v3'],
        selectedModel: 'base',
        enabled: true,
        isDefault: true,
        status: 'online',
      },
      {
        name: 'Edge TTS (Multilingual)',
        type: 'edge-tts',
        models: ['neural-v2'],
        selectedModel: 'neural-v2',
        enabled: true,
        isDefault: true,
        status: 'online',
      },
      {
        name: 'OpenAI API',
        type: 'openai',
        models: ['gpt-4o', 'gpt-4o-mini', 'whisper-1', 'tts-1', 'tts-1-hd'],
        selectedModel: 'gpt-4o-mini',
        enabled: true,
        isDefault: false,
        status: 'unconfigured',
      },
      {
        name: 'Google Gemini API',
        type: 'gemini',
        models: ['gemini-1.5-flash', 'gemini-1.5-pro', 'gemini-2.0-flash'],
        selectedModel: 'gemini-1.5-flash',
        enabled: true,
        isDefault: true,
        status: 'unconfigured',
      },
      {
        name: 'ElevenLabs',
        type: 'elevenlabs',
        models: ['eleven_multilingual_v2', 'eleven_turbo_v2'],
        selectedModel: 'eleven_multilingual_v2',
        enabled: true,
        isDefault: false,
        status: 'unconfigured',
      },
      {
        name: 'Local AI Adapter',
        type: 'local',
        models: ['local-transformer', 'ctranslate2'],
        selectedModel: 'local-transformer',
        enabled: true,
        isDefault: false,
        status: 'online',
      },
    ];

    for (const p of providers) {
      const exists = await AIProvider.findOne({ type: p.type });
      if (!exists) {
        await AIProvider.create(p);
      }
    }
  } catch (err: any) {
    console.error('[Seed] Error seeding initial data:', err.message);
  }
}
