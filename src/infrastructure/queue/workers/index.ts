import { Worker } from "bullmq";
import { AppContext } from "../../../composition-root";
import { QUEUE_NAMES } from "../queue.names";
import { NotificationType } from "../../../lib/prisma";
import { REDIS_CHANNELS } from "../../../config";

export function createQueueWorkers(ctx: AppContext): Worker[] {
  const emailWorker = new Worker(
    QUEUE_NAMES.EMAIL,
    async (job) => {
      await ctx.mail.send(job.data);
    },
    { connection: ctx.redis },
  );

  const notificationWorker = new Worker(
    QUEUE_NAMES.NOTIFICATIONS,
    async (job) => {
      const { userId, type, title, message } = job.data as {
        userId: string;
        type: string;
        title: string;
        message: string;
      };

      await ctx.prisma.notification.create({
        data: {
          userId,
          type: type as NotificationType,
          title,
          message,
        },
      });

      await ctx.pubsub.publish(REDIS_CHANNELS.notifications, {
        userId,
        type,
        title,
        message,
      });
    },
    { connection: ctx.redis },
  );

  const reminderWorker = new Worker(
    QUEUE_NAMES.BOOKING_REMINDERS,
    async (job) => {
      const { bookingId, userId } = job.data as {
        bookingId: string;
        userId: string;
      };
      const booking = await ctx.prisma.booking.findUnique({
        where: { id: bookingId },
      });
      if (!booking || booking.status !== "CONFIRMED") return;

      await ctx.prisma.notification.create({
        data: {
          userId,
          type: NotificationType.BOOKING_REMINDER,
          title: "Upcoming trip reminder",
          message: `Your booking ${bookingId} is coming up soon!`,
        },
      });

      ctx.logger.info({ bookingId, userId }, "Booking reminder sent");
    },
    { connection: ctx.redis },
  );

  for (const worker of [emailWorker, notificationWorker, reminderWorker]) {
    worker.on("failed", (job, err) => {
      ctx.logger.error({ jobId: job?.id, err }, "Job failed");
    });
  }

  return [emailWorker, notificationWorker, reminderWorker];
}
