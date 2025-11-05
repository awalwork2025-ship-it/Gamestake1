import rateLimit from 'express-rate-limit';
import { getRedisClient } from '../config/redis';
import { Request, Response } from 'express';

/**
 * Rate Limiting Middleware
 * 
 * Uses Redis store for distributed rate limiting
 * Prevents abuse and DDoS attacks
 * 
 * Choice: express-rate-limit with Redis store provides:
 * - Distributed rate limiting (works across multiple servers)
 * - Persistent counters (survives server restarts)
 * - Configurable windows and limits
 */

// Redis store for rate limiting
class RedisStore {
  async increment(key: string): Promise<{ totalHits: number; resetTime: Date }> {
    const redis = await getRedisClient();
    const count = await redis.incr(key);
    const ttl = await redis.ttl(key);
    const resetTime = new Date(Date.now() + (ttl > 0 ? ttl * 1000 : 60 * 1000));

    return { totalHits: count, resetTime };
  }

  async decrement(key: string): Promise<void> {
    const redis = await getRedisClient();
    await redis.decr(key);
  }

  async resetKey(key: string): Promise<void> {
    const redis = await getRedisClient();
    await redis.del(key);
  }

  async shutdown(): Promise<void> {
    // Handled by closeRedisConnection
  }
}

// General API rate limiter
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  // Use Redis store in production, memory store in development
  store: process.env.REDIS_URL ? new RedisStore() : undefined,
});

// Strict rate limiter for auth endpoints
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit to 5 login attempts per windowMs
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true, // Don't count successful requests
  store: process.env.REDIS_URL ? new RedisStore() : undefined,
});

// Payment endpoint rate limiter
export const paymentLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // Limit to 10 payment attempts per hour
  message: 'Too many payment attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  store: process.env.REDIS_URL ? new RedisStore() : undefined,
});
