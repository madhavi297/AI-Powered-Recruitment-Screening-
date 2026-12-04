import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SEED_APPLICATIONS, SEED_JOBS } from "@/data/seedJobs";
import { ApplicationRecord, JobPosting } from "@/types/recruitment";

interface StoreData {
  jobs: JobPosting[];
  applications: ApplicationRecord[];
}

const REDIS_STORE_KEY = "verihire:store:v1";

function getRedisConfig(): { url: string; token: string } | null {
  const url = (
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    ""
  ).trim();
  const token = (
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    ""
  ).trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

export function isCloudStorageConfigured(): boolean {
  return Boolean(getRedisConfig());
}

function getLocalStorePath(): string {
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  if (isServerless) {
    return path.join(os.tmpdir(), "verihire-store.json");
  }
  return path.join(process.cwd(), ".data", "store.json");
}

function readLocalStore(): StoreData {
  const filePath = getLocalStorePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (!fs.existsSync(filePath)) {
    const initial: StoreData = {
      jobs: SEED_JOBS,
      applications: SEED_APPLICATIONS,
    };
    fs.writeFileSync(filePath, JSON.stringify(initial, null, 2), "utf-8");
    return initial;
  }

  try {
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw) as StoreData;
    return {
      jobs: Array.isArray(parsed.jobs) && parsed.jobs.length > 0 ? parsed.jobs : SEED_JOBS,
      applications: Array.isArray(parsed.applications) ? parsed.applications : SEED_APPLICATIONS,
    };
  } catch {
    const fallback: StoreData = {
      jobs: SEED_JOBS,
      applications: SEED_APPLICATIONS,
    };
    fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), "utf-8");
    return fallback;
  }
}

function writeLocalStore(data: StoreData): void {
  const filePath = getLocalStorePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

async function readStore(): Promise<StoreData> {
  const redis = getRedisConfig();
  if (!redis) {
    return readLocalStore();
  }

  try {
    const res = await fetch(`${redis.url}/get/${encodeURIComponent(REDIS_STORE_KEY)}`, {
      headers: { Authorization: `Bearer ${redis.token}` },
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Redis GET failed with ${res.status}`);
    }
    const payload = (await res.json()) as { result?: string | null };
    if (!payload.result) {
      const initial: StoreData = {
        jobs: SEED_JOBS,
        applications: SEED_APPLICATIONS,
      };
      await writeStore(initial);
      return initial;
    }
    const parsed = JSON.parse(payload.result) as StoreData;
    return {
      jobs: Array.isArray(parsed.jobs) && parsed.jobs.length > 0 ? parsed.jobs : SEED_JOBS,
      applications: Array.isArray(parsed.applications) ? parsed.applications : SEED_APPLICATIONS,
    };
  } catch (err) {
    console.warn("Cloud storage read failed, falling back to local store:", err);
    return readLocalStore();
  }
}

async function writeStore(data: StoreData): Promise<void> {
  const redis = getRedisConfig();
  if (!redis) {
    writeLocalStore(data);
    return;
  }

  try {
    const res = await fetch(`${redis.url}/set/${encodeURIComponent(REDIS_STORE_KEY)}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${redis.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(JSON.stringify(data)),
    });
    if (!res.ok) {
      throw new Error(`Redis SET failed with ${res.status}`);
    }
  } catch (err) {
    console.warn("Cloud storage write failed, falling back to local store:", err);
    writeLocalStore(data);
  }
}

export async function listJobs(): Promise<JobPosting[]> {
  const store = await readStore();
  return store.jobs;
}

export async function getJobById(jobId: string): Promise<JobPosting | undefined> {
  const store = await readStore();
  return store.jobs.find((j) => j.id === jobId);
}

export async function createJob(job: JobPosting): Promise<JobPosting> {
  const store = await readStore();
  store.jobs = [job, ...store.jobs];
  await writeStore(store);
  return job;
}

export async function listApplications(): Promise<ApplicationRecord[]> {
  const store = await readStore();
  return store.applications;
}

export async function getApplicationById(id: string): Promise<ApplicationRecord | undefined> {
  const store = await readStore();
  return store.applications.find((a) => a.id === id);
}

export async function upsertApplication(record: ApplicationRecord): Promise<ApplicationRecord> {
  const store = await readStore();
  const idx = store.applications.findIndex((a) => a.id === record.id);
  if (idx >= 0) {
    store.applications[idx] = record;
  } else {
    store.applications = [record, ...store.applications];
  }
  await writeStore(store);
  return record;
}
