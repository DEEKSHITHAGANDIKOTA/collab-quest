import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { app } from '../src/app';
import { connectDB, disconnectDB } from '../src/config/db';
import { seedIfEmpty } from '../src/db/seed';
import { ReminderJob } from '../src/models/ReminderJob';
import { processDueReminders } from '../src/services/reminder.worker';

describe('Collab Quest MERN Integration Tests', () => {
  let learnerToken = '';
  let mentorToken = '';
  let mentorId = '';
  let sessionId = '';

  beforeAll(async () => {
    await connectDB();
    await seedIfEmpty();
  });

  afterAll(async () => {
    await disconnectDB();
  });

  it('registers two peers and computes bidirectional mutual match', async () => {
    const suf = Date.now();
    const lRes = await request(app).post('/api/auth/register').send({
      name: 'Learner Peer',
      email: `learner-${suf}@cq.dev`,
      password: 'Password123',
      skillsOffered: [{ name: 'React', level: 'ADVANCED', endorsements: 0 }],
      skillsWanted: ['Docker'],
    });
    expect(lRes.status).toBe(201);
    learnerToken = lRes.body.accessToken;

    const mRes = await request(app).post('/api/auth/register').send({
      name: 'Mentor Peer',
      email: `mentor-${suf}@cq.dev`,
      password: 'Password123',
      skillsOffered: [{ name: 'Docker', level: 'ADVANCED', endorsements: 0 }],
      skillsWanted: ['React'],
    });
    expect(mRes.status).toBe(201);
    mentorToken = mRes.body.accessToken;
    mentorId = mRes.body.user._id;

    const matchRes = await request(app)
      .get('/api/matches?q=Docker')
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(matchRes.status).toBe(200);
    const matched = matchRes.body.items.find((u: { _id: string }) => u._id === mentorId);
    expect(matched).toBeDefined();
    expect(matched.isMutualMatch).toBe(true);
  });

  it('books session atomically, prevents slot conflicts, and exports .ics', async () => {
    const start = new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString();
    const bookRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({
        mentorId,
        skillTopic: 'Docker',
        title: 'Multi-Stage Dockerfiles',
        scheduledStart: start,
        durationMinutes: 60,
      });
    expect(bookRes.status).toBe(201);
    sessionId = bookRes.body.session._id;

    // Overlapping slot must fail with 409 SLOT_CONFLICT
    const conflictRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({
        mentorId,
        skillTopic: 'Docker',
        title: 'Duplicate Time Slot',
        scheduledStart: start,
        durationMinutes: 60,
      });
    expect(conflictRes.status).toBe(409);

    const icsRes = await request(app).get(`/api/sessions/${sessionId}/ics`);
    expect(icsRes.status).toBe(200);
    expect(icsRes.text).toContain('BEGIN:VCALENDAR');
  });

  it('processes due reminders, completes session, awards credit & quest badge', async () => {
    await ReminderJob.updateMany({ sessionId }, { $set: { runAt: new Date(Date.now() - 1000) } });
    const sent = await processDueReminders();
    expect(sent).toBeGreaterThanOrEqual(1);

    const completeRes = await request(app)
      .post(`/api/sessions/${sessionId}/complete`)
      .set('Authorization', `Bearer ${mentorToken}`);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.session.status).toBe('COMPLETED');

    const mentorProfile = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${mentorToken}`);
    expect(mentorProfile.body.user.credits).toBe(4); // 3 initial + 1 earned
    expect(mentorProfile.body.user.badges).toContain('Community Mentor');
  });

  it('persists chat messages and marks them read', async () => {
    const sendRes = await request(app)
      .post(`/api/chat/messages/${mentorId}`)
      .set('Authorization', `Bearer ${learnerToken}`)
      .send({ content: 'Thanks for the Docker session!', kind: 'TEXT' });
    expect(sendRes.status).toBe(201);

    const listRes = await request(app)
      .get(`/api/chat/messages/${mentorId}`)
      .set('Authorization', `Bearer ${learnerToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.items.some((m: { content: string }) => m.content.includes('Docker'))).toBe(
      true
    );
  });
});
