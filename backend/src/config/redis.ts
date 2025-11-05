import { createClient } from 'redis';

/**
 * Redis client for rate limiting and caching
 * Using Redis instead of in-memory storage allows:
 * - Rate limiting to work across multiple server instances
 * - Shared cache across load-balanced servers
 * - Persistence of rate limit counters
 */
const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

export const redisClient = createClient({
  url: redisUrl,
});

redisClient.on('error', (err) => {
  console.error('Redis Client Error', err);
});

// Connect lazily - will connect on first use
export const connectRedis = async () => {
  if (!redisClient.isOpen) {
    await redisClient.connect();
  }
};
