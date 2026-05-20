import { Router, RequestHandler } from "express";
import { asyncHandler } from "../../utils/async-handler";
import { validate } from "../../middlewares/validate.middleware";
import { createBookingSchema } from "./bookings.schemas";
import { createBookingsService } from "./bookings.service";
import { BadRequestError } from "../../common/errors";
import { IDEMPOTENCY_HEADER } from "../../config";

export function createBookingsRouter(
  bookingsService: ReturnType<typeof createBookingsService>,
  authMiddleware: RequestHandler,
): Router {
  const router = Router();
  router.use(authMiddleware);

  router.post(
    "/",
    validate(createBookingSchema),
    asyncHandler(async (req, res) => {
      const idempotencyKey = req.headers[IDEMPOTENCY_HEADER] as string;
      if (!idempotencyKey) {
        throw new BadRequestError(`Header ${IDEMPOTENCY_HEADER} is required`);
      }
      const booking = await bookingsService.create(
        req.user!.id,
        req.body,
        idempotencyKey,
      );
      res.status(201).json({ success: true, data: booking });
    }),
  );

  router.get(
    "/",
    asyncHandler(async (req, res) => {
      const result = await bookingsService.listMine(
        req.user!.id,
        req.query as { page?: string; limit?: string },
      );
      res.json({ success: true, ...result });
    }),
  );

  router.get(
    "/:id",
    asyncHandler(async (req, res) => {
      const booking = await bookingsService.getById(
        req.user!.id,
        req.params.id,
      );
      res.json({ success: true, data: booking });
    }),
  );

  return router;
}
