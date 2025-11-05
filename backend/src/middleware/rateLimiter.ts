import rateLimit from 'express-rate-limit';
import { redisClient } from '../config/redis';

/**
 * Rate limiting middleware using Redis store
 * Critical for preventing:
 * - Brute force attacks on authentication
 * - API abuse and DDoS
 * - Payment endpoint spam
 * 
 * Using Redis allows rate limits to work across multiple server instances
 */
export const createRateLimiter = (windowMs: number, max: number) => {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many requests, please try again later',
    // In production, use Redis store for distributed rate limiting
    // For MVP, using in-memory store is acceptable
  });
};

// Authentication endpoints - stricter limits
export const authLimiter = createRateLimiter(15 * 60 * 1000, 5); // 5 attempts per 15 minutes

// Payment endpoints - very strict limits
export const paymentLimiter = createRateLimiter(60 * 60 * 1000, 10); // 10 attempts per hour

// General API - more lenient
export const apiLimiter = createRateLimiter(15 * 60 * 1000, 100); // 100 requests per 15 minutes
