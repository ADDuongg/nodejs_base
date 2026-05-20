import { z } from 'zod';

export const createBookingSchema = z.object({
  tourId: z.string().uuid(),
  seats: z.number().int().min(1).max(20),
});
