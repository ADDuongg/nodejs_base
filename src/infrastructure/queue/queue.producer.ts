import { Queue } from 'bullmq';
import Redis from 'ioredis';
import { QUEUE_NAMES } from './queue.names';

export interface QueueProducer {
  enqueueEmail(data: { to: string; subject: string; html: string }): Promise<void>;
  enqueueNotification(data: {
    userId: string;
    type: string;
    title: string;
    message: string;
  }): Promise<void>;
  enqueueBookingReminder(
    data: { bookingId: string; userId: string },
    delayMs: number,
  ): Promise<void>;
}

export function createQueueProducer(redis: Redis): QueueProducer {
  const emailQueue = new Queue(QUEUE_NAMES.EMAIL, { connection: redis });
  const notificationQueue = new Queue(QUEUE_NAMES.NOTIFICATIONS, { connection: redis });
  const reminderQueue = new Queue(QUEUE_NAMES.BOOKING_REMINDERS, { connection: redis });

  return {
    async enqueueEmail(data) {
      await emailQueue.add('send-email', data, {
        attempts: 5,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: 1000,
        jobId: `email-${data.to}-${Date.now()}`,
      });
    },

    async enqueueNotification(data) {
      await notificationQueue.add('create-notification', data, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 500 },
        jobId: `notif-${data.userId}-${data.type}-${Date.now()}`,
      });
    },

    async enqueueBookingReminder(data, delayMs) {
      await reminderQueue.add('booking-reminder', data, {
        delay: delayMs,
        attempts: 3,
        jobId: `reminder-${data.bookingId}`,
      });
    },
  };
}
