/**
 * FILE: scripts/create-demo-accounts.ts
 * PURPOSE: One-off script that creates the 4 demo accounts (student, counsellor, admin, expert) in a LIVE Supabase project, with a sample assessment and slots.
 * USED BY: Run manually: npx tsx --tsconfig apps/api/tsconfig.json scripts/create-demo-accounts.ts (needs Supabase keys in .env).
 *
 * HOW TO CHANGE (quick edits):
 *  - To change demo people or their roles -> edit the `accounts` list.
 *  - To change the demo password -> edit `PASSWORD`.
 *  - Demo mode (APP_MODE=demo) does not need this script; it seeds itself (apps/api/src/database/database.ts).
 */
import { config } from '../apps/api/src/config/config.js';
import { Pool } from 'pg';
import { randomUUID } from 'node:crypto';
import {
  starterCareers,
  scoreInterests,
  rankCareers,
  defaultWeights,
  skillCatalog,
  type Role,
} from '../packages/shared/index.js';

// CHANGE HERE: the password given to all demo accounts.
const PASSWORD = 'CompassDemo!2026';

type DemoAccount = {
  email: string;
  name: string;
  role: Role;
  degree?: string;
  semester?: number;
  cgpa?: number;
  specialty?: string;
  bio?: string;
};

// CHANGE HERE: demo account emails, names, roles and profile details.
const accounts: DemoAccount[] = [
  {
    email: 'student@careercompass.demo',
    name: 'Abdullah Hussain',
    role: 'student',
    degree: 'BS Software Engineering',
    semester: 5,
    cgpa: 3.4,
    specialty: '',
    bio: '',
  },
  {
    email: 'counsellor@careercompass.demo',
    name: 'Sara Ahmed',
    role: 'counsellor',
    specialty: 'Technology and early careers',
    bio: 'Demo counsellor profile. Helps students explore strengths and plan practical next steps.',
  },
  {
    email: 'admin@careercompass.demo',
    name: 'System Administrator',
    role: 'admin',
    specialty: '',
    bio: '',
  },
  {
    email: 'expert@careercompass.demo',
    name: 'Hamza Ali',
    role: 'expert',
    specialty: 'Software and product',
    bio: '',
  },
];

const base = `${config.supabaseUrl}/auth/v1`;
const headers = {
  apikey: config.serviceKey,
  Authorization: `Bearer ${config.serviceKey}`,
  'Content-Type': 'application/json',
};

/** Calls the Supabase admin Auth API. */
async function admin(path: string, method = 'GET', body?: unknown) {
  const res = await fetch(`${base}/${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  let data: any = {};
  try {
    data = JSON.parse(text);
  } catch {}
  return { ok: res.ok, status: res.status, data, text };
}

/** Finds an existing Supabase user by email. */
async function findUserByEmail(email: string) {
  let page = 1;
  for (;;) {
    const r = await admin(`admin/users?page=${page}&per_page=200`);
    if (!r.ok) throw new Error(`list users failed: ${r.status} ${r.text}`);
    const users = r.data.users ?? [];
    const found = users.find((u: any) => String(u.email).toLowerCase() === email.toLowerCase());
    if (found) return found;
    if (users.length < 200) return null;
    page++;
  }
}

const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 5,
  ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false },
});

try {
  const results: any[] = [];
  for (const a of accounts) {
    let user: any = null;
    const created = await admin('admin/users', 'POST', {
      email: a.email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { name: a.name },
    });
    if (created.ok) {
      user = created.data.user ?? created.data;
    } else {
      user = await findUserByEmail(a.email);
      if (!user) throw new Error(`create failed for ${a.email}: ${created.status} ${created.text}`);
      const upd = await admin(`admin/users/${user.id}`, 'PUT', {
        password: PASSWORD,
        email_confirm: true,
        user_metadata: { name: a.name },
      });
      if (!upd.ok) throw new Error(`update failed for ${a.email}: ${upd.status} ${upd.text}`);
      user = upd.data.user ?? upd.data;
    }

    await pool.query(
      `insert into profiles(id,email,name,role,degree,semester,cgpa,specialty,bio)
    values($1,$2,$3,$4,$5,$6,$7,$8,$9)
    on conflict(id) do update set email=excluded.email,name=excluded.name,role=excluded.role,
    degree=excluded.degree,semester=excluded.semester,cgpa=excluded.cgpa,specialty=excluded.specialty,bio=excluded.bio`,
      [
        user.id,
        a.email,
        a.name,
        a.role,
        a.degree ?? null,
        a.semester ?? null,
        a.cgpa ?? null,
        a.specialty ?? '',
        a.bio ?? '',
      ],
    );
    results.push({ email: a.email, role: a.role, id: user.id });
    console.log(`OK ${a.role.padEnd(10)} ${a.email} (${user.id})`);
  }

  // Demo assessment for the student so the dashboard is explorable immediately.
  const studentRows = (
    await pool.query(`select * from profiles where email='student@careercompass.demo'`)
  ).rows;
  const student = studentRows[0];
  if (student) {
    const existingAssessment = await pool.query(
      'select id from assessments where user_id=$1 limit 1',
      [student.id],
    );
    if (!existingAssessment.rowCount) {
      const answers = Array.from({ length: 48 }, (_, i) => [3, 5, 4, 3, 3, 4][i % 6]);
      const scores = scoreInterests(answers);
      const skills = Object.fromEntries(
        skillCatalog.map((s) => [
          s.id,
          ['programming', 'design', 'research'].includes(s.id) ? 3 : 2,
        ]),
      );
      const matches = rankCareers(scores, skills, student.degree, starterCareers);
      await pool.query(
        'insert into assessments(id,user_id,answers,scores,skills,recommendation_ids,weights) values($1,$2,$3,$4,$5,$6,$7)',
        [
          randomUUID(),
          student.id,
          JSON.stringify(answers),
          JSON.stringify(scores),
          JSON.stringify(skills),
          JSON.stringify(matches.slice(0, 10).map((m) => m.career.id)),
          JSON.stringify(defaultWeights),
        ],
      );
      console.log('OK assessment seeded for student');
    } else console.log('OK assessment already present');
  }

  // Counsellor availability so students can book sessions.
  const counsellorRows = (
    await pool.query(`select id from profiles where role='counsellor' limit 1`)
  ).rows;
  const counsellor = counsellorRows[0];
  if (counsellor) {
    for (let day = 1; day <= 7; day++)
      for (const hour of [9, 10, 14]) {
        const d = new Date();
        d.setUTCDate(d.getUTCDate() + day);
        d.setUTCHours(hour, 0, 0, 0);
        await pool.query(
          'insert into slots(id,counsellor_id,starts_at) values($1,$2,$3) on conflict do nothing',
          [randomUUID(), counsellor.id, d.toISOString()],
        );
      }
    console.log('OK counsellor slots seeded');
  }

  console.log('DONE ' + JSON.stringify(results));
} finally {
  await pool.end();
}
