/**
 * FILE: tests/api-permissions-and-workflows.test.ts
 * PURPOSE: End-to-end API tests: role permissions, login, assessments, bookings, notes, admin actions and account deletion.
 * USED BY: npm test
 *
 * HOW TO CHANGE (quick edits):
 *  - When you add or change a route or its @Roles(...) tag, add/adjust a test here.
 */
import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import { skillCatalog } from '../packages/shared/index.js';
process.env.NODE_ENV = 'test';
process.env.APP_MODE = 'demo';
process.env.DEMO_DATA_DIR = 'memory://';
let app: any,
  db: any,
  student: any,
  counsellor: any,
  admin: any,
  expert: any,
  other: any,
  otherId: string,
  booking: string,
  slotId: string;
const password = 'CompassDemo!2026';
const skills = Object.fromEntries(skillCatalog.map((s) => [s.id, 2]));
const post = (a: any, path: string, body: any) =>
  a.post(`/api${path}`).set('X-CareerCompass', '1').send(body);
const put = (a: any, path: string, body: any) =>
  a.put(`/api${path}`).set('X-CareerCompass', '1').send(body);
const patch = (a: any, path: string, body: any) =>
  a.patch(`/api${path}`).set('X-CareerCompass', '1').send(body);
beforeAll(async () => {
  const { createApp } = await import('../apps/api/src/main.js');
  const { Database } = await import('../apps/api/src/database/database.js');
  app = await createApp();
  db = app.get(Database);
  student = request.agent(app.getHttpServer());
  counsellor = request.agent(app.getHttpServer());
  admin = request.agent(app.getHttpServer());
  expert = request.agent(app.getHttpServer());
  other = request.agent(app.getHttpServer());
  for (const [a, r] of [
    [student, 'student'],
    [counsellor, 'counsellor'],
    [admin, 'admin'],
    [expert, 'expert'],
  ])
    expect(
      (await post(a, '/auth/login', { email: `${r}@careercompass.demo`, password })).status,
    ).toBe(201);
  const res = await post(other, '/auth/register', {
    name: 'Temporary Student',
    email: 'temporary@example.com',
    password,
  });
  expect(res.status).toBe(201);
  otherId = res.body.user.id;
});
afterAll(async () => {
  await app?.close();
});
describe.sequential('API permissions and workflows', () => {
  it('protects authenticated data and rejects cross-origin writes', async () => {
    expect((await request(app.getHttpServer()).get('/api/dashboard')).status).toBe(401);
    expect((await student.post('/api/auth/login').send({})).status).toBe(403);
    expect(
      (
        await student
          .post('/api/auth/login')
          .set('X-CareerCompass', '1')
          .set('Origin', 'https://evil.example')
          .send({})
      ).status,
    ).toBe(403);
  });
  it('prevents public role injection and profile role changes', async () => {
    expect(
      (
        await post(other, '/auth/register', {
          name: 'Attacker',
          email: 'attacker@example.com',
          password,
          role: 'admin',
        })
      ).status,
    ).toBe(400);
    const user = (await other.get('/api/me')).body;
    expect(user.role).toBe('student');
    expect((await put(other, '/me', { ...user, role: 'admin' })).status).toBe(400);
    expect((await post(student, '/admin/careers', {})).status).toBe(403);
  });
  it('persists drafts and rejects incomplete assessment submissions', async () => {
    expect(
      (
        await put(other, '/assessment-draft', {
          answers: Array(48).fill(0),
          skills: { programming: 2 },
          step: 0,
        })
      ).status,
    ).toBe(200);
    expect((await other.get('/api/dashboard')).body.draft.skills.programming).toBe(2);
    expect((await post(other, '/assessments', { answers: [5], skills })).status).toBe(400);
  });
  it('scores assessments and returns ten explained matches', async () => {
    const r = await post(other, '/assessments', { answers: Array(48).fill(5), skills });
    expect(r.status).toBe(201);
    expect(r.body.matches).toHaveLength(10);
    expect(r.body.assessment.scores.I).toBe(100);
    expect(r.body.matches[0].factors).toHaveLength(3);
    expect((await other.get('/api/dashboard')).body.draft).toBeNull();
    const m = r.body.matches[0];
    expect(
      (await put(other, `/careers/${m.career.id}/feedback`, { relevant: true, rating: 5 })).status,
    ).toBe(200);
    if (m.gaps.length)
      expect(
        (
          await put(other, `/careers/${m.career.id}/milestones/${m.gaps[0].skill}`, {
            complete: true,
          })
        ).status,
      ).toBe(200);
  });
  it('allows exactly one winner for concurrent slot booking', async () => {
    slotId = (await student.get('/api/slots')).body[0].id;
    const result = await Promise.all([
      post(student, '/bookings', { slotId, consent: false }),
      post(other, '/bookings', { slotId, consent: false }),
    ]);
    expect(result.map((r) => r.status).sort()).toEqual([201, 409]);
    const [b] = await db.q("select * from bookings where slot_id=$1 and status='booked'", [slotId]);
    booking = b.id;
    expect((await db.q('select * from notifications')).length).toBeGreaterThanOrEqual(2);
  });
  it('enforces booking-specific consent and counsellor ownership', async () => {
    const [b] = await db.q('select * from bookings where id=$1', [booking]);
    const studentId = (await student.get('/api/me')).body.id;
    const owner = b.student_id === studentId ? student : other;
    const outsider = owner === student ? other : student;
    expect((await counsellor.get(`/api/bookings/${booking}/context`)).status).toBe(403);
    expect((await patch(outsider, `/bookings/${booking}`, { consent: true })).status).toBe(404);
    expect((await patch(counsellor, `/bookings/${booking}`, { consent: true })).status).toBe(403);
    expect((await patch(owner, `/bookings/${booking}`, { consent: true })).status).toBe(200);
    const shared = await counsellor.get(`/api/bookings/${booking}/context`);
    expect(shared.status).toBe(200);
    expect(shared.body.assessment.answers).toBeUndefined();
    expect(shared.body.student.cgpa).toBeUndefined();
    expect((await student.get(`/api/bookings/${booking}/context`)).status).toBe(403);
    expect(
      (await put(counsellor, `/bookings/${booking}/note`, { note: 'Private test note.' })).status,
    ).toBe(200);
    expect((await student.get(`/api/bookings/${booking}/note`)).status).toBe(403);
    await patch(owner, `/bookings/${booking}`, { consent: false });
    expect((await counsellor.get(`/api/bookings/${booking}/context`)).status).toBe(403);
  });
  it('cancels a booking and releases the slot', async () => {
    const [b] = await db.q('select * from bookings where id=$1', [booking]);
    const owner = b.student_id === (await student.get('/api/me')).body.id ? student : other;
    expect((await patch(owner, `/bookings/${booking}`, { status: 'cancelled' })).status).toBe(200);
    expect((await student.get('/api/slots')).body.some((s: any) => s.id === slotId)).toBe(true);
    expect((await counsellor.get(`/api/bookings/${booking}/context`)).status).toBe(403);
  });
  it('keeps expert changes unpublished until one atomic admin approval', async () => {
    const c = (await expert.get('/api/careers')).body[0];
    const updated = 'A reviewed description that demonstrates the publishing workflow.';
    const r = await post(expert, '/proposals', {
      careerId: c.id,
      summary: 'Update the career summary with supported wording.',
      source: 'https://www.onetonline.org/find/',
      patch: { summary: updated, skills: c.skills, interests: c.interests, degrees: c.degrees },
    });
    expect(r.status).toBe(201);
    expect((await student.get('/api/careers')).body.find((x: any) => x.id === c.id).summary).toBe(
      c.summary,
    );
    const proposal = (await expert.get('/api/dashboard')).body.proposals[0];
    expect((await patch(expert, `/admin/proposals/${proposal.id}`, { approve: true })).status).toBe(
      403,
    );
    expect((await patch(admin, `/admin/proposals/${proposal.id}`, { approve: true })).status).toBe(
      200,
    );
    expect((await student.get('/api/careers')).body.find((x: any) => x.id === c.id).summary).toBe(
      updated,
    );
    expect((await patch(admin, `/admin/proposals/${proposal.id}`, { approve: true })).status).toBe(
      409,
    );
  });
  it('validates weights and deactivates careers without deleting history', async () => {
    expect((await put(admin, '/admin/weights', { interest: 1, skills: 1, degree: 1 })).status).toBe(
      400,
    );
    expect(
      (await put(admin, '/admin/weights', { interest: 0.6, skills: 0.3, degree: 0.1 })).status,
    ).toBe(200);
    const c = (await admin.get('/api/careers')).body[0];
    expect((await put(admin, `/admin/careers/${c.id}`, { ...c, active: false })).status).toBe(200);
    expect((await student.get('/api/careers')).body.some((x: any) => x.id === c.id)).toBe(false);
    expect((await admin.get('/api/careers')).body.some((x: any) => x.id === c.id)).toBe(true);
  });
  it('exposes analytics only through the administrator workspace', async () => {
    expect((await student.get('/api/dashboard')).body.analytics).toBeUndefined();
    const a = (await admin.get('/api/dashboard')).body.analytics;
    expect(a.assessments).toBe(2);
    expect(Number(a.average_rating)).toBe(5);
  });
  it('requires password confirmation and cascades student deletion', async () => {
    const slot = (await other.get('/api/slots')).body[1];
    const b = await post(other, '/bookings', { slotId: slot.id, consent: true });
    expect(b.status).toBe(201);
    await put(counsellor, `/bookings/${b.body.id}/note`, {
      note: 'Personal session note to be deleted.',
    });
    const bad = await other
      .delete('/api/me')
      .set('X-CareerCompass', '1')
      .send({ password: 'incorrect-password', confirmation: 'DELETE' });
    expect(bad.status).toBe(401);
    const removed = await other
      .delete('/api/me')
      .set('X-CareerCompass', '1')
      .send({ password, confirmation: 'DELETE' });
    expect(removed.status).toBe(200);
    expect((await other.get('/api/me')).status).toBe(401);
    for (const table of ['assessments', 'feedback', 'milestones', 'notifications', 'drafts'])
      expect(
        (
          await db.q(
            `select * from ${table} where ${table === 'drafts' ? 'user_id' : 'user_id'}=$1`,
            [otherId],
          )
        ).length,
      ).toBe(0);
    expect((await db.q('select * from bookings where student_id=$1', [otherId])).length).toBe(0);
    expect(
      (await db.q('select * from session_notes where booking_id=$1', [b.body.id])).length,
    ).toBe(0);
    expect((await db.q('select * from profiles where id=$1', [otherId])).length).toBe(0);
  });
});
