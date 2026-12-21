/**
 * FILE: apps/api/src/services/career.service.ts
 * PURPOSE: Business logic of the whole API: careers, scoring, assessments, counselling bookings, notes, notifications, admin tools and expert proposals.
 * USED BY: All controllers in apps/api/src/controllers/.
 *
 * HOW TO CHANGE (quick edits):
 *  - To change how many recommendations are returned -> the `.slice(0, 10)` calls in `recommendations`, `assessment` and `context`.
 *  - To change booking rules (slot length, 90-day window) -> `addSlot` and `book`.
 *  - To change who sees what on the dashboard -> `dashboard` (one block per role).
 *  - To add a new feature -> add a method here, then a route in a controller.
 *  - Validation rules (field sizes) are inside each method's z.object(...) and in schemas/career.schemas.ts.
 */
import {
  Injectable,
  Inject,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { Database, type Query } from '../database/database.js';
import { asCareer, asUser } from '../database/mappers.js';
import {
  skillIds,
  skillSchema,
  vectorSchema,
  resourceUrl,
  careerSchema,
} from '../schemas/career.schemas.js';
import {
  scoreInterests,
  rankCareers,
  type User,
  type Weights,
} from '../../../../packages/shared/index.js';

/** All business logic: careers, assessments, bookings, notes, admin and proposals. One method per API action. */
@Injectable()
export class CareerService {
  constructor(@Inject(Database) public db: Database) {}
  // ===== CAREERS, WEIGHTS & RECOMMENDATIONS =====
  /** All careers, A-Z. */
  async careers() {
    return (await this.db.q('select * from careers order by title')).map(asCareer);
  }
  /** The scoring weights currently saved in the database. */
  async weights(): Promise<Weights> {
    return (await this.db.q('select weights from settings where id=1'))[0].weights;
  }
  /** A student's most recent assessment (or null). */
  async latest(id: string, q: Query = this.db.q) {
    return (
      (
        await q('select * from assessments where user_id=$1 order by created_at desc limit 1', [id])
      )[0] ?? null
    );
  }
  /** Top 10 career matches for a student. CHANGE HERE: the number in .slice(0, 10). */
  async recommendations(u: User) {
    const assessment = await this.latest(u.id);
    if (!assessment) return { assessment: null, matches: [], weights: await this.weights() };
    const weights = await this.weights();
    return {
      assessment,
      matches: rankCareers(
        assessment.scores,
        assessment.skills,
        u.degree,
        await this.careers(),
        weights,
      ).slice(0, 10),
      weights,
    };
  }
  // ===== DASHBOARD =====
  /** Data for the home page; different content for each role. */
  async dashboard(u: User) {
    const notifications = await this.db.q(
      'select * from notifications where user_id=$1 order by created_at desc limit 30',
      [u.id],
    );
    const bookings = await this.bookings(u);
    if (u.role === 'student')
      return {
        notifications,
        bookings,
        ...(await this.recommendations(u)),
        feedback: await this.db.q(
          'select career_id,relevant,rating from feedback where user_id=$1',
          [u.id],
        ),
        milestones: await this.db.q(
          'select career_id,skill,complete from milestones where user_id=$1',
          [u.id],
        ),
        draft:
          (await this.db.q('select data from drafts where user_id=$1', [u.id]))[0]?.data ?? null,
      };
    if (u.role === 'counsellor')
      return {
        notifications,
        bookings,
        slots: await this.db.q(
          "select s.*,exists(select 1 from bookings b where b.slot_id=s.id and b.status='booked') as reserved from slots s where counsellor_id=$1 and starts_at>now() order by starts_at",
          [u.id],
        ),
      };
    const proposals = await this.db.q(
      `select p.*,c.title as career_title,pr.name as expert_name from proposals p join careers c on c.id=p.career_id join profiles pr on pr.id=p.expert_id ${u.role === 'expert' ? 'where expert_id=$1' : ''} order by created_at desc`,
      u.role === 'expert' ? [u.id] : [],
    );
    if (u.role === 'expert') return { notifications, bookings, proposals };
    return {
      notifications,
      bookings,
      proposals,
      weights: await this.weights(),
      users: (await this.db.q('select * from profiles order by created_at desc')).map(asUser),
      analytics: await this.analytics(),
    };
  }
  // ===== ASSESSMENT =====
  /** Scores a finished assessment, saves it, returns new matches. */
  async assessment(u: User, body: unknown) {
    const p = z
      .object({ answers: z.array(z.number().int().min(1).max(5)).length(48), skills: skillSchema })
      .strict()
      .parse(body);
    const scores = scoreInterests(p.answers);
    const weights = await this.weights();
    const matches = rankCareers(scores, p.skills, u.degree, await this.careers(), weights).slice(
      0,
      10,
    );
    const id = randomUUID();
    await this.db.tx(async (q) => {
      await q(
        'insert into assessments(id,user_id,answers,scores,skills,recommendation_ids,weights) values($1,$2,$3,$4,$5,$6,$7)',
        [
          id,
          u.id,
          JSON.stringify(p.answers),
          JSON.stringify(scores),
          JSON.stringify(p.skills),
          JSON.stringify(matches.map((m) => m.career.id)),
          JSON.stringify(weights),
        ],
      );
      await q('delete from drafts where user_id=$1', [u.id]);
    });
    return this.recommendations(u);
  }
  /** Autosaves an unfinished assessment. */
  async draft(u: User, body: unknown) {
    const p = z
      .object({
        answers: z.array(z.number().int().min(0).max(5)).length(48),
        skills: z
          .record(z.number().int().min(1).max(5))
          .refine((x) => Object.keys(x).every((k) => skillIds.includes(k))),
        step: z.number().int().min(0).max(6),
      })
      .strict()
      .parse(body);
    await this.db.q(
      'insert into drafts(user_id,data) values($1,$2) on conflict(user_id) do update set data=excluded.data,updated_at=now()',
      [u.id, JSON.stringify(p)],
    );
    return { ok: true };
  }
  // ===== PROFILE, FEEDBACK & ROADMAP =====
  /** Updates the user's own profile. CHANGE HERE: profile field limits. */
  async profile(u: User, body: unknown) {
    const p = z
      .object({
        name: z.string().trim().min(2).max(80),
        degree: z.string().trim().min(2).max(100).nullable(),
        semester: z.number().int().min(1).max(16).nullable(),
        cgpa: z.number().min(0).max(4).nullable(),
        bio: z.string().max(1000),
        specialty: z.string().max(100),
      })
      .strict()
      .parse(body);
    const [r] = await this.db.q(
      'update profiles set name=$2,degree=$3,semester=$4,cgpa=$5,bio=$6,specialty=$7 where id=$1 returning *',
      [u.id, p.name, p.degree, p.semester, p.cgpa, p.bio, p.specialty],
    );
    return asUser(r);
  }
  /** Saves thumbs/star feedback for a recommended career. */
  async feedback(u: User, id: string, body: unknown) {
    const p = z
      .object({ relevant: z.boolean(), rating: z.number().int().min(1).max(5).nullable() })
      .strict()
      .parse(body);
    if (!(await this.recommendations(u)).matches.some((m) => m.career.id === id))
      throw new BadRequestException('Rate a career from your current recommendations.');
    await this.db.q(
      'insert into feedback(user_id,career_id,relevant,rating) values($1,$2,$3,$4) on conflict(user_id,career_id) do update set relevant=excluded.relevant,rating=excluded.rating',
      [u.id, id, p.relevant, p.rating],
    );
    return { ok: true };
  }
  /** Skill-gap roadmap for one career. */
  async roadmap(u: User, id: string) {
    const a = await this.latest(u.id);
    if (!a) throw new BadRequestException('Complete your assessment first.');
    const c = (await this.careers()).find((c) => c.id === id && c.active);
    if (!c) throw new NotFoundException('Career not found.');
    return {
      match: rankCareers(a.scores, a.skills, u.degree, [c], await this.weights())[0],
      milestones: await this.db.q(
        'select skill,complete from milestones where user_id=$1 and career_id=$2',
        [u.id, id],
      ),
    };
  }
  /** Ticks a skill milestone on or off. */
  async milestone(u: User, id: string, skill: string, body: unknown) {
    const { complete } = z.object({ complete: z.boolean() }).strict().parse(body);
    if (!(await this.roadmap(u, id)).match.gaps.some((g) => g.skill === skill))
      throw new BadRequestException('This skill is not a gap for the selected career.');
    await this.db.q(
      'insert into milestones(user_id,career_id,skill,complete) values($1,$2,$3,$4) on conflict(user_id,career_id,skill) do update set complete=excluded.complete',
      [u.id, id, skill, complete],
    );
    return { ok: true };
  }
  // ===== COUNSELLING: SLOTS, BOOKINGS, NOTES =====
  /** List of counsellors. */
  async counsellors() {
    return this.db.q(
      "select id,name,bio,specialty from profiles where role='counsellor' order by name",
    );
  }
  /** Future slots that are not booked yet. */
  async available() {
    return this.db.q(
      "select s.*,p.name,p.specialty from slots s join profiles p on p.id=s.counsellor_id where s.starts_at>now() and not exists(select 1 from bookings b where b.slot_id=s.id and b.status='booked') order by s.starts_at",
    );
  }
  /** Counsellor adds a slot. CHANGE HERE: 30-minute steps and the 90-day limit. */
  async addSlot(u: User, body: unknown) {
    const { startsAt } = z.object({ startsAt: z.string().datetime() }).strict().parse(body);
    const d = new Date(startsAt);
    if (
      d.getTime() < Date.now() + 60 * 1000 ||
      d.getTime() > Date.now() + 90 * 86400000 ||
      d.getUTCSeconds() !== 0 ||
      d.getUTCMilliseconds() !== 0 ||
      ![0, 30].includes(d.getUTCMinutes())
    )
      throw new BadRequestException(
        'Choose a future slot within 90 days starting on the hour or half hour.',
      );
    const [slot] = await this.db.q(
      'insert into slots(id,counsellor_id,starts_at) values($1,$2,$3) returning *',
      [randomUUID(), u.id, startsAt],
    );
    return slot;
  }
  /** Counsellor removes an unbooked slot. */
  async removeSlot(u: User, id: string) {
    return this.db.tx(async (q) => {
      const [s] = await q('select * from slots where id=$1 for update', [id]);
      if (!s || s.counsellor_id !== u.id) throw new NotFoundException('Slot not found.');
      if ((await q("select id from bookings where slot_id=$1 and status='booked'", [id])).length)
        throw new ConflictException('Cancel the active booking before removing this slot.');
      await q('delete from slots where id=$1', [id]);
      return { ok: true };
    });
  }
  /** Adds an in-app notification for a user. */
  private async notice(q: Query, id: string, message: string) {
    await q('insert into notifications(id,user_id,message) values($1,$2,$3)', [
      randomUUID(),
      id,
      message,
    ]);
  }
  /** Student books a slot (blocks double-booking). */
  async book(u: User, body: unknown) {
    const p = z.object({ slotId: z.string().uuid(), consent: z.boolean() }).strict().parse(body);
    return this.db.tx(async (q) => {
      const [s] = await q('select * from slots where id=$1 for update', [p.slotId]);
      if (!s || new Date(s.starts_at).getTime() <= Date.now())
        throw new BadRequestException('This slot is no longer available.');
      if ((await q("select id from bookings where slot_id=$1 and status='booked'", [s.id])).length)
        throw new ConflictException('Someone has already booked this slot. Choose another.');
      // Prevent a student booking overlapping sessions with different counsellors.
      await q('select id from profiles where id=$1 for update', [u.id]);
      if (
        (
          await q(
            "select b.id from bookings b join slots s on s.id=b.slot_id where b.student_id=$1 and b.status='booked' and s.starts_at=$2",
            [u.id, s.starts_at],
          )
        ).length
      )
        throw new ConflictException('You already have a session at this time.');
      const id = randomUUID();
      await q('insert into bookings(id,slot_id,student_id,consent) values($1,$2,$3,$4)', [
        id,
        s.id,
        u.id,
        p.consent,
      ]);
      const text = `Session booked for ${new Date(s.starts_at).toISOString()} (30 minutes).`;
      await this.notice(q, u.id, text);
      await this.notice(
        q,
        s.counsellor_id,
        `A student booked a session for ${new Date(s.starts_at).toISOString()}.`,
      );
      return { id };
    });
  }
  /** The user's bookings. */
  async bookings(u: User) {
    if (!['student', 'counsellor'].includes(u.role)) return [];
    return this.db.q(
      `select b.*,s.starts_at,s.counsellor_id,p.name as counsellor_name,st.name as student_name from bookings b join slots s on s.id=b.slot_id join profiles p on p.id=s.counsellor_id join profiles st on st.id=b.student_id where ${u.role === 'student' ? 'b.student_id' : 's.counsellor_id'}=$1 order by s.starts_at desc`,
      [u.id],
    );
  }
  /** Loads a booking only if it belongs to this user. */
  private async ownedBooking(u: User, id: string, q: Query = this.db.q) {
    const [b] = await q(
      'select b.*,s.counsellor_id,s.starts_at from bookings b join slots s on s.id=b.slot_id where b.id=$1',
      [id],
    );
    if (
      !b ||
      !(u.role === 'student'
        ? b.student_id === u.id
        : u.role === 'counsellor' && b.counsellor_id === u.id)
    )
      throw new NotFoundException('Booking not found.');
    return b;
  }
  /** Cancel a booking or change data-sharing consent. */
  async updateBooking(u: User, id: string, body: unknown) {
    const p = z
      .object({ status: z.literal('cancelled').optional(), consent: z.boolean().optional() })
      .strict()
      .refine((x) => x.status !== undefined || x.consent !== undefined)
      .parse(body);
    return this.db.tx(async (q) => {
      const b = await this.ownedBooking(u, id, q);
      if (p.consent !== undefined && u.role !== 'student')
        throw new ForbiddenException('Only the student controls sharing consent.');
      if (b.status !== 'booked') throw new ConflictException('This booking is already cancelled.');
      await q('update bookings set status=$2,consent=$3 where id=$1', [
        id,
        p.status ?? b.status,
        p.status ? false : (p.consent ?? b.consent),
      ]);
      if (p.status) {
        await this.notice(q, b.student_id, 'Your session was cancelled.');
        await this.notice(q, b.counsellor_id, 'A session was cancelled.');
      }
      return { ok: true };
    });
  }
  /** Counsellor view of a student's results (only with consent). */
  async context(u: User, id: string) {
    const b = await this.ownedBooking(u, id);
    if (!b.consent || b.status !== 'booked')
      throw new ForbiddenException('The student has not shared results for this active booking.');
    const [p] = await this.db.q('select * from profiles where id=$1', [b.student_id]);
    const a = await this.latest(b.student_id);
    return {
      student: { name: p.name, degree: p.degree, semester: p.semester },
      assessment: a ? { scores: a.scores, skills: a.skills, created_at: a.created_at } : null,
      matches: a
        ? rankCareers(
            a.scores,
            a.skills,
            p.degree,
            await this.careers(),
            await this.weights(),
          ).slice(0, 10)
        : [],
    };
  }
  /** Read or save a counsellor's private session note. */
  async note(u: User, id: string, body?: unknown) {
    const b = await this.ownedBooking(u, id);
    if (u.role !== 'counsellor') throw new ForbiddenException();
    if (body !== undefined) {
      if (b.status !== 'booked')
        throw new BadRequestException('Cannot edit notes on a cancelled booking.');
      const { note } = z
        .object({ note: z.string().max(5000) })
        .strict()
        .parse(body);
      await this.db.q(
        'insert into session_notes(booking_id,note) values($1,$2) on conflict(booking_id) do update set note=excluded.note,updated_at=now()',
        [id, note],
      );
    }
    return (
      (
        await this.db.q('select note,updated_at from session_notes where booking_id=$1', [id])
      )[0] ?? { note: '' }
    );
  }
  /** Marks all notifications read. */
  async readNotifications(u: User) {
    await this.db.q('update notifications set read=true where user_id=$1', [u.id]);
    return { ok: true };
  }
  // ===== ADMIN & EXPERT =====
  /** Admin creates or updates a career. */
  async saveCareer(body: unknown, id?: string) {
    const p = careerSchema.parse(body);
    if (id && p.id !== id) throw new BadRequestException('Career ID cannot be changed.');
    await this.db.q(
      'insert into careers(id,title,category,summary,interests,skills,degrees,active,source,review_status) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict(id) do update set title=excluded.title,category=excluded.category,summary=excluded.summary,interests=excluded.interests,skills=excluded.skills,degrees=excluded.degrees,active=excluded.active,source=excluded.source,review_status=excluded.review_status,updated_at=now()',
      [
        p.id,
        p.title,
        p.category,
        p.summary,
        JSON.stringify(p.interests),
        JSON.stringify(p.skills),
        JSON.stringify(p.degrees),
        p.active,
        p.source,
        p.reviewStatus,
      ],
    );
    return p;
  }
  /** Admin changes the scoring weights. */
  async setWeights(body: unknown) {
    const p = z
      .object({
        interest: z.number().min(0).max(1),
        skills: z.number().min(0).max(1),
        degree: z.number().min(0).max(1),
      })
      .strict()
      .refine(
        (x) => Math.abs(x.interest + x.skills + x.degree - 1) < 0.000001,
        'Weights must add up to 1.',
      )
      .parse(body);
    await this.db.q('update settings set weights=$1,updated_at=now() where id=1', [
      JSON.stringify(p),
    ]);
    return p;
  }
  /** Admin changes a user's role. */
  async setRole(u: User, id: string, body: unknown) {
    const { role } = z
      .object({ role: z.enum(['student', 'counsellor', 'admin', 'expert']) })
      .strict()
      .parse(body);
    if (id === u.id) throw new BadRequestException('You cannot change your own role.');
    const [target] = await this.db.q('select role from profiles where id=$1', [id]);
    if (!target) throw new NotFoundException();
    if (
      target.role === 'counsellor' &&
      role !== 'counsellor' &&
      (
        await this.db.q(
          "select b.id from bookings b join slots s on s.id=b.slot_id where s.counsellor_id=$1 and b.status='booked' and s.starts_at>now()",
          [id],
        )
      ).length
    )
      throw new ConflictException('Cancel future sessions before changing this counsellor role.');
    await this.db.q('update profiles set role=$2 where id=$1', [id, role]);
    if (role !== 'counsellor')
      await this.db.q(
        'delete from slots where counsellor_id=$1 and not exists(select 1 from bookings b where b.slot_id=slots.id)',
        [id],
      );
    return { ok: true };
  }
  /** Expert proposes a career update. */
  async propose(u: User, body: unknown) {
    const p = z
      .object({
        careerId: z.string(),
        summary: z.string().trim().min(15).max(2000),
        source: resourceUrl,
        patch: z
          .object({
            summary: z.string().trim().min(15).max(1500),
            skills: careerSchema.shape.skills,
            interests: vectorSchema,
            degrees: careerSchema.shape.degrees,
          })
          .strict(),
      })
      .strict()
      .parse(body);
    if (!(await this.careers()).some((c) => c.id === p.careerId)) throw new NotFoundException();
    await this.db.q(
      'insert into proposals(id,expert_id,career_id,summary,source,patch) values($1,$2,$3,$4,$5,$6)',
      [randomUUID(), u.id, p.careerId, p.summary, p.source, JSON.stringify(p.patch)],
    );
    return { ok: true };
  }
  /** Admin approves or rejects a proposal. */
  async review(u: User, id: string, body: unknown) {
    const { approve } = z.object({ approve: z.boolean() }).strict().parse(body);
    return this.db.tx(async (q) => {
      const [p] = await q('select * from proposals where id=$1 for update', [id]);
      if (!p || p.status !== 'pending')
        throw new ConflictException('Proposal is no longer pending.');
      if (approve)
        await q(
          "update careers set summary=$2,skills=$3,interests=$4,degrees=$5,source=$6,review_status='Reviewed by administrator',updated_at=now() where id=$1",
          [
            p.career_id,
            p.patch.summary,
            JSON.stringify(p.patch.skills),
            JSON.stringify(p.patch.interests),
            JSON.stringify(p.patch.degrees),
            p.source,
          ],
        );
      await q('update proposals set status=$2,reviewed_by=$3 where id=$1', [
        id,
        approve ? 'approved' : 'rejected',
        u.id,
      ]);
      await this.notice(
        q,
        p.expert_id,
        `Your career update was ${approve ? 'approved' : 'rejected'}.`,
      );
      return { ok: true };
    });
  }
  /** Numbers for the admin overview. */
  async analytics() {
    const [counts] = await this.db.q(
      "select (select count(*) from assessments)::int as assessments,(select count(*) from profiles where role='student')::int as students,(select avg(rating) from feedback) as average_rating,(select count(*) from feedback)::int as feedback_count",
    );
    const top = await this.db.q(
      'select c.title,count(*)::int as count from assessments a cross join lateral jsonb_array_elements_text(a.recommendation_ids) r(id) join careers c on c.id=r.id group by c.title order by count desc,c.title limit 10',
    );
    return { ...counts, top };
  }
}
