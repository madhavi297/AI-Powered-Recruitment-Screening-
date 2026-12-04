import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SEED_APPLICATIONS, SEED_JOBS } from "@/data/seedJobs";
import { ApplicationRecord, JobPosting } from "@/types/recruitment";

interface StoreData {
  jobs: JobPosting[];
  applications: ApplicationRecord[];
}

function getStoreFilePath(): string {
  // Use OS temp dir on serverless platforms (like Vercel) where workspace is read-only
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  if (isServerless) {
    return path.join(os.tmpdir(), "verihire-store.json");
  }
  return path.join(process.cwd(), ".data", "store.json");
}

function ensureStore(): StoreData {
  const filePath = getStoreFilePath();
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

function saveStore(data: StoreData): void {
  const filePath = getStoreFilePath();
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
}

export function listJobs(): JobPosting[] {
  return ensureStore().jobs;
}

export function getJobById(jobId: string): JobPosting | undefined {
  return ensureStore().jobs.find((j) => j.id === jobId);
}

export function createJob(job: JobPosting): JobPosting {
  const store = ensureStore();
  store.jobs = [job, ...store.jobs];
  saveStore(store);
  return job;
}

export function listApplications(): ApplicationRecord[] {
  return ensureStore().applications;
}

export function getApplicationById(id: string): ApplicationRecord | undefined {
  return ensureStore().applications.find((a) => a.id === id);
}

export function upsertApplication(record: ApplicationRecord): ApplicationRecord {
  const store = ensureStore();
  const idx = store.applications.findIndex((a) => a.id === record.id);
  if (idx >= 0) {
    store.applications[idx] = record;
  } else {
    store.applications = [record, ...store.applications];
  }
  saveStore(store);
  return record;
}
