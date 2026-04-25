import { createClient } from 'redis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

// Simple in-memory fallback for development
const memoryStore = new Map<string, string>();

const client = createClient({ 
  url: redisUrl,
  socket: {
    connectTimeout: 5000,
    reconnectStrategy: (retries) => {
      if (retries > 3) return new Error('Redis connection failed');
      return 500;
    }
  }
});

let isRedisReady = false;

client.on('connect', () => {
  console.log('✅ Redis connected');
  isRedisReady = true;
});

client.on('error', (err) => {
  console.log('⚠️ Redis Client Error (Falling back to memory):', err.message);
  isRedisReady = false;
});

client.connect().catch(() => {
  console.log('⚠️ Failed to connect to Redis. Using in-memory store.');
});

export const redis = {
  set: async (key: string, value: string, options?: { EX: number }) => {
    if (isRedisReady) {
      try {
        return await client.set(key, value, options);
      } catch (e) {
        isRedisReady = false;
      }
    }
    memoryStore.set(key, value);
    if (options?.EX) {
      setTimeout(() => memoryStore.delete(key), options.EX * 1000);
    }
  },
  get: async (key: string) => {
    if (isRedisReady) {
      try {
        return await client.get(key);
      } catch (e) {
        isRedisReady = false;
      }
    }
    return memoryStore.get(key) || null;
  },
  del: async (key: string) => {
    if (isRedisReady) {
      try {
        return await client.del(key);
      } catch (e) {
        isRedisReady = false;
      }
    }
    return memoryStore.delete(key);
  }
};
