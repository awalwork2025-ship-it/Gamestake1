import { Request, Response, NextFunction } from 'express';

/**
 * Error Handling Middleware
 * 
 * Centralized error handling - catches all errors and returns consistent format
 * Never exposes internal error details in production
 */
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  console.error('Error:', err);

  // Don't expose internal errors in production
  const isDevelopment = process.env.NODE_ENV === 'development';

  // Handle known error types
  if (err.message === 'User already exists') {
    res.status(409).json({ error: err.message });
    return;
  }

  if (err.message === 'Invalid credentials' || err.message === 'User not found') {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }

  if (err.message === 'Account is not active') {
    res.status(403).json({ error: err.message });
    return;
  }

  // Generic error response
  res.status(500).json({
    error: isDevelopment ? err.message : 'Internal server error',
    ...(isDevelopment && { stack: err.stack }),
  });
};

/**
 * 404 Handler
 */
export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({ error: 'Route not found' });
};
