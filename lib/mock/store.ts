import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";

/**
 * File-backed JSON store used when Supabase credentials are absent
 * (MOCK_MODE). Survives dev-server HMR reloads so the full funnel can be
 * walked locally. NOT for production.
 */

export interface MockTables {
  leads: Record<string, unknown>[];
  orders: Record<string, unknown>[];
  kit_requests: Record<string, unknown>[];
  claims: Record<string, unknown>[];
  market_cache: Record<string, unknown>[];
  rent_regulated_zips: Record<string, unknown>[];
  events: Record<string, unknown>[];
  savings_log: Record<string, unknown>[];
  emails: Record<string, unknown>[]; // mock outbox — lets you inspect "sent" mail
  settings: Record<string, unknown>[];
  tracking_log: Record<string, unknown>[];
  city_pages: Record<string, unknown>[];
}

const EMPTY: MockTables = {
  leads: [],
  orders: [],
  kit_requests: [],
  claims: [],
  market_cache: [],
  rent_regulated_zips: [],
  events: [],
  savings_log: [],
  emails: [],
  settings: [],
  tracking_log: [],
  city_pages: [],
};

const FILE = path.join(process.cwd(), ".mockdata", "db.json");

// Serialize writes within the process to avoid clobbering.
let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<MockTables> {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    return { ...EMPTY, ...(JSON.parse(raw) as Partial<MockTables>) };
  } catch {
    return structuredClone(EMPTY);
  }
}

async function save(db: MockTables): Promise<void> {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(db, null, 2), "utf8");
}

function withQueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(fn, fn);
  queue = next.catch(() => {});
  return next;
}

export const mockStore = {
  async insert<T extends object>(
    table: keyof MockTables,
    row: Omit<T, "id" | "created_at"> & { id?: string; created_at?: string }
  ): Promise<T> {
    return withQueue(async () => {
      const db = await load();
      const full = {
        id: row.id ?? randomUUID(),
        created_at: row.created_at ?? new Date().toISOString(),
        ...row,
      } as unknown as T;
      db[table].push(full as Record<string, unknown>);
      await save(db);
      return full;
    });
  },

  async upsert<T extends object>(
    table: keyof MockTables,
    keyField: string,
    row: T
  ): Promise<T> {
    return withQueue(async () => {
      const db = await load();
      const rec = row as Record<string, unknown>;
      const idx = db[table].findIndex((r) => r[keyField] === rec[keyField]);
      if (idx >= 0) db[table][idx] = { ...db[table][idx], ...row };
      else db[table].push({ created_at: new Date().toISOString(), ...row });
      await save(db);
      return row;
    });
  },

  async update<T extends object>(
    table: keyof MockTables,
    id: string,
    patch: Partial<T>
  ): Promise<T | null> {
    return withQueue(async () => {
      const db = await load();
      const idx = db[table].findIndex((r) => r.id === id);
      if (idx < 0) return null;
      db[table][idx] = { ...db[table][idx], ...patch };
      await save(db);
      return db[table][idx] as T;
    });
  },

  async getById<T>(table: keyof MockTables, id: string): Promise<T | null> {
    const db = await load();
    return (db[table].find((r) => r.id === id) as T | undefined) ?? null;
  },

  async findOne<T>(
    table: keyof MockTables,
    pred: (row: Record<string, unknown>) => boolean
  ): Promise<T | null> {
    const db = await load();
    return (db[table].find(pred) as T | undefined) ?? null;
  },

  async findMany<T>(
    table: keyof MockTables,
    pred?: (row: Record<string, unknown>) => boolean
  ): Promise<T[]> {
    const db = await load();
    const rows = pred ? db[table].filter(pred) : db[table];
    return rows as T[];
  },

  async all(): Promise<MockTables> {
    return load();
  },
};
