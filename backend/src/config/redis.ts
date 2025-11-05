import { createClient } from 'redis';

/**
 * Redis client configuration
 * 
 * Choice: Redis is used for:
 * 1. Rate limiting (prevent abuse)
 * 2. Caching frequently accessed data
 * 3. Session storage (if needed)
 * 4. Real-time fraud detection counters
 */
let redisClient: ReturnType<typeof createClient> | null = null;

export const getRedisClient = async () => {
  if (redisClient && redisClient.isOpen) {
    return redisClient;
  }

  redisClient = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  });

  redisClient.on('error', (err) => {
    console.error('Redis Client Error:', err);
  });

  await redisClient.connect();
  return redisClient;
};

export const closeRedisConnection = async () => {
  if (redisClient && redisClient.isOpen) {
    await redisClient.quit();
  }
};
