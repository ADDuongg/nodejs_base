import { Router } from 'express';
import { asyncHandler } from '../../utils/async-handler';
import { createToursService } from './tours.service';

export function createToursRouter(toursService: ReturnType<typeof createToursService>): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const result = await toursService.list(req.query as { page?: string; limit?: string });
      res.json({ success: true, ...result });
    }),
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const tour = await toursService.getById(req.params.id);
      res.json({ success: true, data: tour });
    }),
  );

  return router;
}
