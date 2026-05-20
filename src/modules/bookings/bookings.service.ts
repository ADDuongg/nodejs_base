import { BookingStatus, PaymentStatus, Prisma, PrismaClient } from '../../lib/prisma';
import { ConflictError, NotFoundError } from '../../common/errors';
import { QueueProducer } from '../../infrastructure/queue/queue.producer';
import { Env } from '../../config';
import { parsePagination, buildPaginatedResult } from '../../shared/pagination';

export function createBookingsService(
  prisma: PrismaClient,
  queueProducer: QueueProducer,
  config: Env,
) {
  return {
    async create(
      userId: string,
      input: { tourId: string; seats: number },
      idempotencyKey: string,
    ) {
      const existing = await prisma.booking.findUnique({
        where: { idempotencyKey },
        include: { payment: true, tour: true },
      });
      if (existing) return existing;

      const booking = await prisma.$transaction(async (tx) => {
        const tour = await tx.tour.findFirst({
          where: { id: input.tourId, deletedAt: null },
        });
        if (!tour) throw new NotFoundError('Tour not found');

        const available = tour.capacity - tour.bookedSeats;
        if (available < input.seats) {
          throw new ConflictError('Not enough seats available', 'INSUFFICIENT_CAPACITY');
        }

        const totalAmount = new Prisma.Decimal(tour.price.toString()).mul(input.seats);

        const newBooking = await tx.booking.create({
          data: {
            userId,
            tourId: input.tourId,
            seats: input.seats,
            totalAmount,
            idempotencyKey,
            status: BookingStatus.PENDING,
          },
        });

        await tx.tour.update({
          where: { id: input.tourId },
          data: { bookedSeats: { increment: input.seats } },
        });

        await tx.payment.create({
          data: {
            bookingId: newBooking.id,
            userId,
            amount: totalAmount,
            idempotencyKey: `pay-${idempotencyKey}`,
            status: PaymentStatus.PENDING,
          },
        });

        return newBooking;
      });

      // Mock payment — random fail based on config
      const fail = Math.random() < config.PAYMENT_MOCK_FAILURE_RATE;
      const finalBooking = await prisma.$transaction(async (tx) => {
        if (fail) {
          await tx.booking.update({
            where: { id: booking.id },
            data: { status: BookingStatus.FAILED },
          });
          await tx.payment.updateMany({
            where: { bookingId: booking.id },
            data: { status: PaymentStatus.FAILED, failureReason: 'Mock payment declined' },
          });
          await tx.tour.update({
            where: { id: input.tourId },
            data: { bookedSeats: { decrement: input.seats } },
          });
          return tx.booking.findUnique({ where: { id: booking.id }, include: { payment: true } });
        }

        await tx.booking.update({
          where: { id: booking.id },
          data: { status: BookingStatus.CONFIRMED },
        });
        await tx.payment.updateMany({
          where: { bookingId: booking.id },
          data: { status: PaymentStatus.COMPLETED, providerRef: `mock_${booking.id}` },
        });

        return tx.booking.findUnique({
          where: { id: booking.id },
          include: { payment: true, tour: { select: { title: true, destination: true } } },
        });
      });

      if (finalBooking?.status === BookingStatus.CONFIRMED) {
        await queueProducer.enqueueEmail({
          to: 'user@example.com',
          subject: 'Booking confirmed',
          html: `<p>Booking ${booking.id} confirmed!</p>`,
        });
        await queueProducer.enqueueNotification({
          userId,
          type: 'BOOKING_CONFIRMED',
          title: 'Booking confirmed',
          message: `Your booking for tour is confirmed.`,
        });
        await queueProducer.enqueueBookingReminder(
          { bookingId: booking.id, userId },
          config.BOOKING_REMINDER_DELAY_MS,
        );
      }

      return finalBooking;
    },

    async listMine(userId: string, query: { page?: string; limit?: string }) {
      const params = parsePagination(query);
      const [data, total] = await Promise.all([
        prisma.booking.findMany({
          where: { userId },
          include: { tour: { select: { title: true, destination: true } }, payment: true },
          orderBy: { createdAt: 'desc' },
          skip: (params.page - 1) * params.limit,
          take: params.limit,
        }),
        prisma.booking.count({ where: { userId } }),
      ]);
      return buildPaginatedResult(data, total, params);
    },

    async getById(userId: string, bookingId: string) {
      const booking = await prisma.booking.findFirst({
        where: { id: bookingId, userId },
        include: { tour: true, payment: true },
      });
      if (!booking) throw new NotFoundError('Booking not found');
      return booking;
    },
  };
}
