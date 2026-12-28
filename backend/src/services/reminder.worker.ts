import { ReminderJob } from '../models/ReminderJob';
import { Session } from '../models/Session';
import { createAndEmitNotification } from './socket.service';

let timer: NodeJS.Timeout | null = null;

export async function processDueReminders(): Promise<number> {
  const now = new Date();
  const dueJobs = await ReminderJob.find({
    status: 'PENDING',
    runAt: { $lte: now },
  }).limit(25);

  let sentCount = 0;
  for (const job of dueJobs) {
    try {
      const session = await Session.findById(job.sessionId);
      if (!session || session.status === 'CANCELLED' || session.status === 'COMPLETED') {
        job.status = 'CANCELLED';
        await job.save();
        continue;
      }

      const label = job.kind === '24H_BEFORE' ? 'in 24 hours' : 'in 15 minutes';
      await createAndEmitNotification({
        userId: String(job.userId),
        type: 'SESSION_REMINDER',
        title: `Session Reminder (${label})`,
        message: `"${session.title}" starts ${label}. Meeting link ready!`,
        metadata: { sessionId: session.id, meetingLink: session.meetingLink },
      });

      job.status = 'SENT';
      job.sentAt = new Date();
      job.attempts += 1;
      await job.save();
      sentCount++;
    } catch {
      job.attempts += 1;
      if (job.attempts >= 3) job.status = 'FAILED';
      await job.save();
    }
  }
  return sentCount;
}

export function startReminderWorker(intervalMs = 15_000) {
  if (timer) return;
  timer = setInterval(() => {
    processDueReminders().catch((err) => console.error('Reminder worker error:', err));
  }, intervalMs);
}

export function stopReminderWorker() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
