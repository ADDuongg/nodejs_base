import { Logger } from 'pino';

export interface MailPayload {
  to: string;
  subject: string;
  html: string;
}

export interface MailService {
  send(payload: MailPayload): Promise<void>;
}

export function createMailService(logger: Logger): MailService {
  return {
    async send(payload: MailPayload): Promise<void> {
      // Production: integrate SES, SendGrid, etc.
      logger.info(
        { to: payload.to, subject: payload.subject },
        '[MailService] Email queued (dev: logged only)',
      );
    },
  };
}
