import { Router, Request, Response, NextFunction } from 'express';
import { User } from '../entities/User';
import { authenticate } from '../middleware/auth.middleware';
import { AppDataSource } from '../config/database';
import { Transaction } from '../entities/Transaction';

const router = Router();

/**
 * User Routes
 * 
 * GET /user/profile - Get current user profile
 * GET /user/transactions - Get user's transaction history
 */

router.get('/profile', authenticate, async (req: Request & { user: any }, res: Response, next: NextFunction) => {
  try {
    const user = req.user;
    const { passwordHash, ...userWithoutPassword } = user;
    res.json({ user: userWithoutPassword });
  } catch (error) {
    next(error);
  }
});

router.get(
  '/transactions',
  authenticate,
  async (req: Request & { user: User }, res: Response, next: NextFunction) => {
    try {
      const user = req.user;
      const limit = parseInt(req.query.limit as string) || 50;
      const offset = parseInt(req.query.offset as string) || 0;

      const transactionRepository = AppDataSource.getRepository(Transaction);
      const [transactions, total] = await transactionRepository.findAndCount({
        where: { userId: user.id },
        order: { createdAt: 'DESC' },
        take: limit,
        skip: offset,
      });

      res.json({
        transactions,
        total,
        limit,
        offset,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
