import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";

/**
 * Runs the real migrations on Postgres (PGlite) with a stub of Supabase's auth schema and roles,
 * then checks the RLS rules from docs/ARCHITECTURE.md as each role.
 */
const root = path.resolve(import.meta.dirname, "../..");
const HOST_A = "aaaaaaaa-0000-4000-8000-000000000001";
const HOST_B = "bbbbbbbb-0000-4000-8000-000000000002";

let db: PGlite;
let sessionA: string;
let sessionB: string;

const ANSWERS = JSON.stringify(
  [0, 1, 2, 3, 4].map((i) => ({ hand_index: i, estimate: 40 + i, decision: "call", time_ms: 3000 })),
);

async function as<T>(role: string, sub: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role ${role}`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [sub ?? ""]);
  try {
    return await fn();
  } finally {
    await db.exec("reset role");
  }
}

async function submit(sessionId: string, deviceId: string) {
  return db.query<{ id: string }>(
    `select public.submit_response($1, $2, 3.5, true, false, 'touch', false, $3::jsonb) as id`,
    [sessionId, deviceId, ANSWERS],
  );
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync(path.join(root, "tests/db/supabase-stub.sql"), "utf8"));
  const dir = path.join(root, "supabase/migrations");
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    await db.exec(readFileSync(path.join(dir, f), "utf8"));
  }
  await db.query(`insert into auth.users (id) values ($1), ($2)`, [HOST_A, HOST_B]);
  const a = await db.query<{ id: string }>(
    `insert into public.sessions (code, title, host_id) values ('AAAA', 'A', $1) returning id`,
    [HOST_A],
  );
  const b = await db.query<{ id: string }>(
    `insert into public.sessions (code, title, host_id) values ('BBBB', 'B', $1) returning id`,
    [HOST_B],
  );
  sessionA = a.rows[0].id;
  sessionB = b.rows[0].id;
  await as("service_role", null, () => submit(sessionA, "device-0001"));
  await as("service_role", null, () => submit(sessionB, "device-0002"));
}, 60_000);

describe("submit_response (service role)", () => {
  it("inserts one response and 5 answers in one call", async () => {
    const r = await as("service_role", null, () => submit(sessionA, "device-0003"));
    const id = r.rows[0].id;
    const n = await db.query<{ n: number }>(
      `select count(*)::int as n from public.answers where response_id = $1`,
      [id],
    );
    expect(n.rows[0].n).toBe(5);
  });

  it("enforces one response per device per session", async () => {
    await expect(as("service_role", null, () => submit(sessionA, "device-0001"))).rejects.toThrow(
      /duplicate key|unique/i,
    );
  });

  it("is atomic: a bad answer rolls back the response", async () => {
    const bad = JSON.stringify([{ hand_index: 0, estimate: 500, decision: "call", time_ms: 1 }, 1, 2, 3, 4]);
    await expect(
      as("service_role", null, () =>
        db.query(`select public.submit_response($1, 'device-0009', 0, true, false, 'touch', false, $2::jsonb)`, [
          sessionA,
          bad,
        ]),
      ),
    ).rejects.toThrow();
    const n = await db.query<{ n: number }>(
      `select count(*)::int as n from public.responses where device_id = 'device-0009'`,
    );
    expect(n.rows[0].n).toBe(0);
  });

  it("has explicit table access (what the Server Actions, board loader and CSV export use)", async () => {
    await as("service_role", null, async () => {
      const s = await db.query<{ code: string }>(`select code from public.sessions where id = $1`, [sessionA]);
      expect(s.rows[0].code).toBe("AAAA");
      const r = await db.query(`select device_id from public.responses where session_id = $1`, [sessionA]);
      expect(r.rows.length).toBeGreaterThan(0);
      await db.query(`select count(*) from public.answers`);
      const ins = await db.query<{ id: string }>(
        `insert into public.sessions (code, title, host_id) values ('SRVR', 'S', $1) returning id`,
        [HOST_A],
      );
      await db.query(`update public.sessions set status = 'closed' where id = $1`, [ins.rows[0].id]);
      await db.query(`delete from public.sessions where id = $1`, [ins.rows[0].id]);
    });
  });

  it("rejects submissions to a closed session", async () => {
    await db.query(`update public.sessions set status = 'closed' where id = $1`, [sessionB]);
    await expect(as("service_role", null, () => submit(sessionB, "device-0010"))).rejects.toThrow(
      /session_closed/,
    );
    await db.query(`update public.sessions set status = 'open' where id = $1`, [sessionB]);
  });
});

describe("anon", () => {
  it("cannot insert a response directly", async () => {
    await expect(
      as("anon", null, () =>
        db.query(
          `insert into public.responses (session_id, device_id, mean_error, key_decision_correct, played_before, device_type)
           values ($1, 'forged-device', -50, true, false, 'touch')`,
          [sessionA],
        ),
      ),
    ).rejects.toThrow(/permission denied/i);
  });

  it("cannot update or delete responses", async () => {
    await expect(as("anon", null, () => db.query(`update public.responses set mean_error = 0`))).rejects.toThrow(
      /permission denied/i,
    );
    await expect(as("anon", null, () => db.query(`delete from public.responses`))).rejects.toThrow(
      /permission denied/i,
    );
  });

  it("cannot call submit_response", async () => {
    await expect(as("anon", null, () => submit(sessionA, "device-anon"))).rejects.toThrow(/permission denied/i);
  });

  it("can read the analytic columns of responses", async () => {
    const r = await as("anon", null, () =>
      db.query(`select id, session_id, mean_error, key_decision_correct, played_before, device_type, flagged, created_at
                from public.responses`),
    );
    expect(r.rows.length).toBeGreaterThan(0);
  });

  it("cannot read device_id, answers or sessions", async () => {
    await expect(as("anon", null, () => db.query(`select device_id from public.responses`))).rejects.toThrow(
      /permission denied/i,
    );
    await expect(as("anon", null, () => db.query(`select * from public.answers`))).rejects.toThrow(
      /permission denied/i,
    );
    await expect(as("anon", null, () => db.query(`select * from public.sessions`))).rejects.toThrow(
      /permission denied/i,
    );
  });
});

describe("authenticated hosts", () => {
  it("see only their own sessions", async () => {
    const r = await as("authenticated", HOST_A, () => db.query<{ code: string }>(`select code from public.sessions`));
    expect(r.rows.map((x) => x.code)).toEqual(["AAAA"]);
  });

  it("see responses and answers only in their sessions", async () => {
    const r = await as("authenticated", HOST_A, () =>
      db.query<{ session_id: string }>(`select session_id from public.responses`),
    );
    expect(r.rows.length).toBeGreaterThan(0);
    expect(new Set(r.rows.map((x) => x.session_id))).toEqual(new Set([sessionA]));
    const a = await as("authenticated", HOST_B, () =>
      db.query<{ n: number }>(
        `select count(*)::int as n from public.answers a join public.responses r on r.id = a.response_id
         where r.session_id = $1`,
        [sessionA],
      ),
    );
    expect(a.rows[0].n).toBe(0);
  });

  it("cannot create a session for another host", async () => {
    await expect(
      as("authenticated", HOST_A, () =>
        db.query(`insert into public.sessions (code, title, host_id) values ('CCCC', 'C', $1)`, [HOST_B]),
      ),
    ).rejects.toThrow(/row-level security/i);
  });

  it("cannot close another host's session", async () => {
    const r = await as("authenticated", HOST_A, () =>
      db.query(`update public.sessions set status = 'closed' where id = $1`, [sessionB]),
    );
    expect(r.affectedRows).toBe(0);
  });

  it("cannot insert responses", async () => {
    await expect(
      as("authenticated", HOST_A, () =>
        db.query(
          `insert into public.responses (session_id, device_id, mean_error, key_decision_correct, played_before, device_type)
           values ($1, 'host-device', 0, true, false, 'touch')`,
          [sessionA],
        ),
      ),
    ).rejects.toThrow(/permission denied/i);
  });
});

describe("constraints", () => {
  it("rejects malformed codes and out-of-range parameters", async () => {
    await expect(
      db.query(`insert into public.sessions (code, title, host_id) values ('ab', 'x', $1)`, [HOST_A]),
    ).rejects.toThrow();
    await expect(
      db.query(`insert into public.sessions (code, title, host_id, p0) values ('DDDD', 'x', $1, 1)`, [HOST_A]),
    ).rejects.toThrow();
  });
});
