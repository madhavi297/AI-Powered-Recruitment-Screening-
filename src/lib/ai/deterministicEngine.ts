import type {
  Assessment,
  AssessmentEvaluation,
  AssessmentMCQ,
  AssessmentSubmission,
  JobPosting,
  MCQResult,
  PracticalPrompt,
  ResumeAnalysis,
  RubricScore,
  SkillEvidence,
} from "../../types/recruitment";

/**
 * Canonical skill aliases so variations like "React.js", "Postgres", or "Amazon Web Services"
 * resolve reliably without false positives (e.g., "Go" inside "Google" or "Java" inside "JavaScript").
 */
const SKILL_SYNONYMS: Record<string, string[]> = {
  typescript: ["typescript", "ts"],
  javascript: ["javascript", "js", "ecmascript", "es6"],
  react: ["react", "reactjs", "react.js"],
  "next.js": ["next.js", "nextjs", "next js"],
  "node.js": ["node.js", "nodejs", "node js", "express", "nestjs"],
  postgresql: ["postgresql", "postgres", "psql", "pgvector"],
  "rest apis": ["rest api", "rest apis", "restful", "openapi", "http api"],
  llms: ["llm", "llms", "large language model", "large language models", "openai", "gemini", "claude", "gpt-4", "genai"],
  rag: ["rag", "retrieval augmented generation", "retrieval-augmented generation", "semantic search"],
  aws: ["aws", "amazon web services", "ec2", "ecs", "s3", "rds", "lambda"],
  docker: ["docker", "containerization", "dockerfile", "containers"],
  redis: ["redis", "in-memory cache", "caching"],
  "tailwind css": ["tailwind", "tailwind css", "tailwindcss"],
  graphql: ["graphql", "apollo", "relay"],
  "ci/cd": ["ci/cd", "github actions", "gitlab ci", "jenkins", "continuous integration"],
  python: ["python", "python3", "pydantic"],
  pytorch: ["pytorch", "torch"],
  nlp: ["nlp", "natural language processing", "transformers", "huggingface", "tokenization", "spacy"],
  fastapi: ["fastapi", "fast api"],
  "vector databases": ["vector database", "vector databases", "pinecone", "qdrant", "weaviate", "milvus", "pgvector", "chroma"],
  kubernetes: ["kubernetes", "k8s", "helm"],
  langchain: ["langchain", "langgraph", "llamaindex"],
  sql: ["sql", "t-sql", "pl/sql", "postgres", "mysql", "snowflake"],
  mlops: ["mlops", "mlflow", "wandb", "weights & biases", "model serving"],
  go: ["golang", "go"],
  kafka: ["kafka", "apache kafka", "event streaming"],
  microservices: ["microservices", "microservice", "distributed services", "service mesh"],
  "system design": ["system design", "distributed systems", "high availability", "scalability", "load balancing"],
  terraform: ["terraform", "iac", "infrastructure as code"],
  grpc: ["grpc", "protobuf", "protocol buffers"],
  prometheus: ["prometheus", "grafana", "observability"],
  dbt: ["dbt", "data build tool"],
  snowflake: ["snowflake"],
  etl: ["etl", "elt", "data pipeline", "data pipelines", "ingestion"],
  "data modeling": ["data modeling", "dimensional modeling", "star schema", "kimball"],
  "a/b testing": ["a/b testing", "ab testing", "experimentation", "hypothesis testing", "statistical significance"],
  bigquery: ["bigquery", "google bigquery"],
  airflow: ["airflow", "apache airflow", "dag"],
  looker: ["looker", "lookml"],
  tableau: ["tableau"],
  git: ["git", "github", "gitlab"],
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getSearchTermsForSkill(skill: string): string[] {
  const normalized = skill.trim().toLowerCase();
  const known = SKILL_SYNONYMS[normalized];
  if (known) {
    return Array.from(new Set([normalized, ...known]));
  }
  // Reverse lookup if recruiter entered an alias as the skill name
  for (const [canonical, aliases] of Object.entries(SKILL_SYNONYMS)) {
    if (aliases.includes(normalized)) {
      return Array.from(new Set([normalized, canonical, ...aliases]));
    }
  }
  return [normalized];
}

function findSkillMatch(resumeText: string, skill: string): { matched: boolean; evidence?: string } {
  const lines = resumeText
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const terms = getSearchTermsForSkill(skill);

  for (const term of terms) {
    // Use non-alphanumeric boundary checks so "go" does not match "google" and "java" does not match "javascript"
    const pattern = new RegExp(`(^|[^a-z0-9+#.])${escapeRegExp(term)}($|[^a-z0-9+#.])`, "i");
    for (const line of lines) {
      if (pattern.test(line)) {
        const snippet = line.length > 110 ? `${line.slice(0, 107)}...` : line;
        return { matched: true, evidence: snippet };
      }
    }
    if (pattern.test(resumeText)) {
      return { matched: true, evidence: `Mentioned "${term}" in resume profile.` };
    }
  }

  return { matched: false };
}

export function extractExperienceYears(resumeText: string): number {
  const explicitMatches = Array.from(
    resumeText.matchAll(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:[a-z\s]{0,30})?(?:experience|exp)/gi)
  );
  let maxExplicit = 0;
  for (const match of explicitMatches) {
    const val = parseFloat(match[1]);
    if (!Number.isNaN(val) && val <= 40) {
      maxExplicit = Math.max(maxExplicit, val);
    }
  }
  if (maxExplicit > 0) {
    return Math.round(maxExplicit * 10) / 10;
  }

  // Fallback: infer from work history year ranges (e.g. "2021 - Present" or "2019 - 2023")
  const currentYear = 2026;
  const rangeMatches = Array.from(
    resumeText.matchAll(/\b(20\d{2}|19\d{2})\s*[-–—to]+\s*(present|current|now|20\d{2}|19\d{2})\b/gi)
  );
  if (rangeMatches.length > 0) {
    let minStart = currentYear;
    let maxEnd = 0;
    for (const m of rangeMatches) {
      const start = parseInt(m[1], 10);
      const endRaw = m[2].toLowerCase();
      const end = endRaw === "present" || endRaw === "current" || endRaw === "now" ? currentYear : parseInt(endRaw, 10);
      if (start <= end && end <= currentYear + 1) {
        minStart = Math.min(minStart, start);
        maxEnd = Math.max(maxEnd, end);
      }
    }
    if (maxEnd >= minStart) {
      return Math.max(1, Math.min(30, maxEnd - minStart));
    }
  }

  return 0;
}

function computeRoleAlignmentScore(resumeText: string, job: JobPosting): number {
  const stopWords = new Set([
    "with", "and", "the", "for", "that", "from", "into", "your", "this", "have", "will",
    "build", "work", "using", "across", "high", "team", "role", "senior", "engineer",
  ]);
  const jdCorpus = `${job.title} ${job.summary} ${job.responsibilities.join(" ")}`.toLowerCase();
  const jdTokens = Array.from(
    new Set(
      jdCorpus
        .split(/[^a-z0-9+#.]+/)
        .filter((w) => w.length >= 4 && !stopWords.has(w))
    )
  );
  if (jdTokens.length === 0) return 70;

  const resumeLower = resumeText.toLowerCase();
  let hits = 0;
  for (const token of jdTokens) {
    if (resumeLower.includes(token)) {
      hits++;
    }
  }
  const ratio = hits / Math.min(jdTokens.length, 24);
  return Math.min(100, Math.round(ratio * 100));
}

export function analyzeResumeDeterministic(resumeText: string, job: JobPosting): ResumeAnalysis {
  const matchedSkills: SkillEvidence[] = [];
  const missingRequired: string[] = [];
  const missingPreferred: string[] = [];

  for (const req of job.requiredSkills) {
    const res = findSkillMatch(resumeText, req);
    if (res.matched) {
      matchedSkills.push({ skill: req, matched: true, weight: "required", evidence: res.evidence });
    } else {
      missingRequired.push(req);
    }
  }

  for (const pref of job.preferredSkills) {
    const res = findSkillMatch(resumeText, pref);
    if (res.matched) {
      matchedSkills.push({ skill: pref, matched: true, weight: "preferred", evidence: res.evidence });
    } else {
      missingPreferred.push(pref);
    }
  }

  const reqTotal = Math.max(job.requiredSkills.length, 1);
  const reqMatchedCount = job.requiredSkills.length - missingRequired.length;
  const requiredSkillsScore = Math.round((reqMatchedCount / reqTotal) * 100);

  const prefTotal = Math.max(job.preferredSkills.length, 1);
  const prefMatchedCount = job.preferredSkills.length - missingPreferred.length;
  const preferredSkillsScore =
    job.preferredSkills.length > 0 ? Math.round((prefMatchedCount / prefTotal) * 100) : 100;

  const detectedExperienceYears = extractExperienceYears(resumeText);
  let experienceScore = 50;
  if (job.minExperienceYears <= 0) {
    experienceScore = 100;
  } else if (detectedExperienceYears >= job.minExperienceYears) {
    experienceScore = 100;
  } else if (detectedExperienceYears > 0) {
    experienceScore = Math.round((detectedExperienceYears / job.minExperienceYears) * 100);
  } else {
    experienceScore = 25;
  }

  const roleAlignmentScore = computeRoleAlignmentScore(resumeText, job);

  // Weighted final score: 62% required skills, 13% preferred skills, 15% experience, 10% domain alignment
  const overallScore = Math.min(
    100,
    Math.max(
      0,
      Math.round(
        requiredSkillsScore * 0.62 +
          preferredSkillsScore * 0.13 +
          experienceScore * 0.15 +
          roleAlignmentScore * 0.1
      )
    )
  );

  const threshold = job.thresholdScore ?? 70;
  const passedThreshold = overallScore >= threshold;

  const strengths: string[] = [];
  if (reqMatchedCount > 0) {
    strengths.push(
      `Matched ${reqMatchedCount}/${job.requiredSkills.length} required skills (${matchedSkills
        .filter((s) => s.weight === "required")
        .map((s) => s.skill)
        .slice(0, 5)
        .join(", ")}).`
    );
  }
  if (detectedExperienceYears >= job.minExperienceYears) {
    strengths.push(
      `Experience profile (${detectedExperienceYears} yrs) meets or exceeds the ${job.minExperienceYears}+ year requirement.`
    );
  }
  if (prefMatchedCount > 0) {
    strengths.push(
      `Bonus alignment on ${prefMatchedCount} preferred skill(s): ${matchedSkills
        .filter((s) => s.weight === "preferred")
        .map((s) => s.skill)
        .join(", ")}.`
    );
  }
  if (strengths.length === 0) {
    strengths.push("Submitted a readable resume format with structured role history.");
  }

  const gaps: string[] = [];
  if (missingRequired.length > 0) {
    gaps.push(`Missing ${missingRequired.length} core required skill(s): ${missingRequired.join(", ")}.`);
  }
  if (detectedExperienceYears < job.minExperienceYears) {
    gaps.push(
      `Detected ${detectedExperienceYears > 0 ? `${detectedExperienceYears} yrs` : "unspecified"} experience vs. ${job.minExperienceYears}+ years requested.`
    );
  }
  if (missingPreferred.length > 0 && missingPreferred.length <= 4) {
    gaps.push(`Preferred nice-to-have skills not listed: ${missingPreferred.join(", ")}.`);
  }

  const improvementTips: string[] = [];
  if (!passedThreshold) {
    if (missingRequired.length > 0) {
      improvementTips.push(
        `Gain hands-on project proof in ${missingRequired.slice(0, 3).join(", ")} and list measurable outcomes on your resume.`
      );
    }
    improvementTips.push(
      `Explicitly highlight years of experience, architecture decisions, and quantifiable impact aligned with ${job.title}.`
    );
  } else {
    improvementTips.push(
      missingRequired.length > 0
        ? `Be ready to discuss fundamentals of ${missingRequired.join(", ")} during the screening test.`
        : "Your skill alignment is strong—focus on clear system trade-offs in the AI skill assessment."
    );
  }

  const verdictSummary = passedThreshold
    ? `Accepted at ${overallScore}% fit (threshold: ${threshold}%). Your resume strongly aligns with ${job.title} and has unlocked a tailored AI Skill Assessment.`
    : `Not selected at ${overallScore}% fit (requires ${threshold}%). Unlike traditional portals that leave candidates without a reply, here is the exact gap breakdown for ${job.title}.`;

  return {
    overallScore,
    passedThreshold,
    thresholdScore: threshold,
    engineUsed: "verihire-nlp",
    breakdown: {
      requiredSkillsScore,
      preferredSkillsScore,
      experienceScore,
      roleAlignmentScore,
    },
    detectedExperienceYears,
    matchedSkills,
    missingSkills: [...missingRequired, ...missingPreferred],
    strengths,
    gaps,
    improvementTips,
    verdictSummary,
    analyzedAt: new Date().toISOString(),
  };
}

/**
 * Curated skill-specific MCQ bank so assessments genuinely test the job's required stack.
 */
const SKILL_MCQ_BANK: Record<string, Omit<AssessmentMCQ, "id">> = {
  typescript: {
    skill: "TypeScript",
    difficulty: "Core",
    question:
      "When validating untrusted JSON payloads at an API boundary in TypeScript, what ensures both compile-time type safety and runtime guarantees?",
    options: [
      "Using a runtime schema validator (e.g., Zod) and inferring the TypeScript type via z.infer",
      "Casting the parsed JSON object directly using `as MyType`",
      "Enabling `strictNullChecks: false` in tsconfig.json",
      "Replacing interfaces with `Record<string, any>` across API handlers",
    ],
    correctIndex: 0,
    explanation:
      "TypeScript types are erased at compile time; pairing a runtime validator like Zod with inferred types guarantees runtime safety.",
  },
  "next.js": {
    skill: "Next.js",
    difficulty: "Senior",
    question:
      "In Next.js App Router, why should sensitive API keys and database queries live in Server Components or Route Handlers rather than Client Components?",
    options: [
      "Client Components only support CSS modules, not fetch calls",
      "Client Component bundles are shipped to the browser, exposing secrets and bypassing server-only boundaries",
      "Server Components automatically bypass all CORS and authentication rules",
      "Route Handlers run inside Web Workers on the user's device",
    ],
    correctIndex: 1,
    explanation:
      "Anything imported into a `'use client'` module is bundled for the browser, whereas Server Components and Route Handlers execute strictly on the server.",
  },
  react: {
    skill: "React",
    difficulty: "Core",
    question:
      "A React list component lags when filtering 2,000 candidate records on every keystroke. Which combination best resolves the bottleneck?",
    options: [
      "Calling `setState` inside `useEffect` without a dependency array",
      "Memoizing the filtered computation (`useMemo`), deferring/debouncing input updates, and virtualizing long lists",
      "Storing every row inside `localStorage` on every render",
      "Using array index as `key` on all dynamic rows",
    ],
    correctIndex: 1,
    explanation:
      "Combining memoized filtering/debounced state updates with list virtualization minimizes unnecessary renders and DOM nodes.",
  },
  "node.js": {
    skill: "Node.js",
    difficulty: "Senior",
    question:
      "An async Node.js API endpoint degrades for all concurrent users when parsing large uploaded files synchronously. What is the root cause?",
    options: [
      "Node.js lacks garbage collection for Buffers",
      "CPU-heavy synchronous work blocks the single-threaded event loop, starving other incoming requests",
      "HTTP keep-alive connections lock TCP sockets permanently",
      "Promises cannot resolve concurrently in V8",
    ],
    correctIndex: 1,
    explanation:
      "Heavy synchronous computation blocks Node's main event loop; offloading to streams, worker threads, or async queues keeps the server responsive.",
  },
  postgresql: {
    skill: "PostgreSQL",
    difficulty: "Senior",
    question:
      "You have a `applications` table with 10M rows frequently queried by `(job_id, status)` ordered by `created_at DESC`. Which index strategy is optimal?",
    options: [
      "A composite B-tree index on `(job_id, status, created_at DESC)`",
      "Three separate HASH indexes on each column individually",
      "Disabling WAL logging on the primary table",
      "Converting `created_at` to a `TEXT` column",
    ],
    correctIndex: 0,
    explanation:
      "A composite B-tree index matching the equality predicates `(job_id, status)` followed by the sort key `created_at DESC` enables an index-only/ordered scan.",
  },
  llms: {
    skill: "LLMs",
    difficulty: "Senior",
    question:
      "When building an automated AI resume evaluator in production, how do you prevent malformed outputs and inconsistent scoring?",
    options: [
      "Increase temperature to 1.5 so the model stays creative",
      "Use structured JSON schema enforcement, low temperature, deterministic fallback validation, and rubric grounding",
      "Ask the model to output free-form HTML and parse it with regex",
      "Skip validation if the HTTP status code is 200",
    ],
    correctIndex: 1,
    explanation:
      "Structured schema enforcement + low temperature + schema validation + deterministic fallback guarantees reliable machine-readable outputs.",
  },
  rag: {
    skill: "RAG",
    difficulty: "Senior",
    question:
      "In a RAG pipeline, users report relevant technical terms are missed by pure dense vector search. What retrieval upgrade helps most?",
    options: [
      "Increasing chunk size to 20,000 tokens per document",
      "Hybrid search combining sparse keyword matching (BM25) with dense embeddings plus cross-encoder reranking",
      "Removing metadata filters before querying the vector store",
      "Lowering top-k retrieval to 1 document",
    ],
    correctIndex: 1,
    explanation:
      "Hybrid retrieval (BM25 + dense vectors) captures exact acronyms/IDs alongside semantic meaning, and reranking boosts precision.",
  },
  python: {
    skill: "Python",
    difficulty: "Core",
    question:
      "In a FastAPI microservice, why is `async def` calling a blocking `requests.get()` problematic under concurrency?",
    options: [
      "`requests.get()` automatically spawns a new process per call",
      "Blocking I/O inside an `async def` stalls the asyncio event loop thread; use `httpx.AsyncClient` or sync `def` threadpool",
      "Python's GIL disables TCP connections in async functions",
      "FastAPI rejects `requests` imports at startup",
    ],
    correctIndex: 1,
    explanation:
      "Synchronous blocking calls inside `async def` block the event loop; `httpx.AsyncClient` awaits non-blocking I/O properly.",
  },
  pytorch: {
    skill: "PyTorch",
    difficulty: "Senior",
    question:
      "During model inference in PyTorch, what prevents unnecessary gradient memory allocation and disables dropout/batchnorm training behavior?",
    options: [
      "Calling `model.train()` and `loss.backward()`",
      "Setting `model.eval()` and wrapping forward passes in `with torch.inference_mode():`",
      "Increasing `batch_size` to 4096",
      "Converting tensors to Python lists before GPU transfer",
    ],
    correctIndex: 1,
    explanation:
      "`model.eval()` switches layers like Dropout/BatchNorm to inference behavior, and `torch.inference_mode()` skips autograd graph tracking.",
  },
  docker: {
    skill: "Docker",
    difficulty: "Core",
    question:
      "What is the primary benefit of using a multi-stage Dockerfile for a Next.js or Go service?",
    options: [
      "It runs multiple databases inside the same container automatically",
      "It excludes build toolchains and dev dependencies from the final runtime image, shrinking size and attack surface",
      "It eliminates the need for environment variables",
      "It compiles TypeScript directly inside the browser",
    ],
    correctIndex: 1,
    explanation:
      "Multi-stage builds compile artifacts in a builder stage and copy only runtime assets into a minimal final image.",
  },
  aws: {
    skill: "AWS",
    difficulty: "Senior",
    question:
      "An ECS service needs secure access to an RDS PostgreSQL password and Gemini API key without hardcoding credentials in the repo. What is best practice?",
    options: [
      "Commit `.env.production` to a private GitHub branch",
      "Store secrets in AWS Secrets Manager / SSM Parameter Store and inject them via IAM task execution roles",
      "Base64-encode keys inside `Dockerfile` ENV instructions",
      "Pass API keys in public URL query strings",
    ],
    correctIndex: 1,
    explanation:
      "Secrets Manager/SSM paired with least-privilege IAM roles keeps credentials encrypted, auditable, and rotatable outside source code.",
  },
  go: {
    skill: "Go",
    difficulty: "Senior",
    question:
      "In Go, how do you prevent goroutine leaks when calling downstream microservices that may hang indefinitely?",
    options: [
      "Always launch goroutines inside `init()`",
      "Propagate a `context.Context` with timeout/cancellation (`context.WithTimeout`) and select on `ctx.Done()`",
      "Use `runtime.GC()` after every HTTP request",
      "Replace channels with global `sync.Mutex` locks",
    ],
    correctIndex: 1,
    explanation:
      "Passing a bounded `context.Context` ensures downstream I/O and worker goroutines exit cleanly upon timeout or client disconnect.",
  },
  kafka: {
    skill: "Kafka",
    difficulty: "Senior",
    question:
      "How does Kafka guarantee strict ordering of events for a specific `application_id` across a topic with multiple partitions?",
    options: [
      "By setting `acks=0` on the producer",
      "By using `application_id` as the message partition key so all events for that entity land on the same partition",
      "By creating one consumer group per message",
      "By disabling consumer offset commits",
    ],
    correctIndex: 1,
    explanation:
      "Kafka guarantees FIFO ordering within a single partition; keying by `application_id` routes all related events to the same partition.",
  },
  sql: {
    skill: "SQL",
    difficulty: "Core",
    question:
      "Which SQL construct lets you calculate a candidate's percentile rank within each `department` without collapsing individual rows?",
    options: [
      "A `GROUP BY department` clause",
      "A window function such as `PERCENT_RANK() OVER (PARTITION BY department ORDER BY score)`",
      "A `CROSS JOIN` against the same table",
      "A `HAVING` filter on `score`",
    ],
    correctIndex: 1,
    explanation:
      "Window functions (`OVER (PARTITION BY ... ORDER BY ...)`) compute group-level rankings while preserving every row.",
  },
  dbt: {
    skill: "dbt",
    difficulty: "Core",
    question:
      "In dbt, why are `schema.yml` data tests (`unique`, `not_null`, `relationships`) critical before downstream BI refresh?",
    options: [
      "They automatically rewrite Snowflake SQL into Python",
      "They catch broken primary keys, nulls, and referential drift early so bad data doesn't corrupt executive metrics",
      "They encrypt warehouse tables at rest",
      "They replace Git version control",
    ],
    correctIndex: 1,
    explanation:
      "dbt tests act as automated data-quality assertions in the transformation DAG before stakeholders consume the tables.",
  },
  "a/b testing": {
    skill: "A/B Testing",
    difficulty: "Senior",
    question:
      "During an A/B test on a new candidate feedback flow, checking p-values daily and stopping as soon as p < 0.05 causes what issue?",
    options: [
      "Zero variance in the control bucket",
      "Peeking / multiple-testing inflation, dramatically increasing the false-positive rate",
      "Automatic SQL query timeout",
      "100% statistical power regardless of sample size",
    ],
    correctIndex: 1,
    explanation:
      "Repeated peeking without sequential testing corrections inflates Type I error (false positives) well above 5%.",
  },
};

function buildGenericSkillMCQ(skill: string, jobTitle: string, index: number): AssessmentMCQ {
  return {
    id: `mcq-dyn-${index}`,
    skill,
    difficulty: index % 2 === 0 ? "Core" : "Senior",
    question: `In a production ${jobTitle} workflow relying heavily on ${skill}, which engineering practice best ensures reliability and maintainability?`,
    options: [
      `Defining explicit contracts, automated validation tests, and observability around ${skill} integrations`,
      `Hardcoding ${skill} configuration values directly in UI components without error handling`,
      `Skipping staging verification and deploying ${skill} changes straight to production without rollback`,
      `Disabling logging and alerts to minimize disk usage`,
    ],
    correctIndex: 0,
    explanation: `Explicit contracts, automated tests, and monitoring are foundational for operating ${skill} reliably in production.`,
  };
}

export function generateAssessmentDeterministic(
  job: JobPosting,
  applicationId: string,
  matchedSkills: string[]
): Assessment {
  const candidateSkillPool = Array.from(
    new Set([...job.requiredSkills, ...matchedSkills, ...job.preferredSkills])
  );

  const mcqs: AssessmentMCQ[] = [];
  const usedBankKeys = new Set<string>();

  for (const skill of candidateSkillPool) {
    if (mcqs.length >= 4) break;
    const key = skill.trim().toLowerCase();
    // Match exact or alias
    let matchedBankKey = SKILL_MCQ_BANK[key] ? key : undefined;
    if (!matchedBankKey) {
      for (const [canonical, aliases] of Object.entries(SKILL_SYNONYMS)) {
        if (aliases.includes(key) && SKILL_MCQ_BANK[canonical]) {
          matchedBankKey = canonical;
          break;
        }
      }
    }
    if (matchedBankKey && !usedBankKeys.has(matchedBankKey)) {
      usedBankKeys.add(matchedBankKey);
      mcqs.push({
        id: `mcq-${mcqs.length + 1}`,
        ...SKILL_MCQ_BANK[matchedBankKey],
      });
    }
  }

  // Ensure always 4 MCQs even for custom jobs with niche skills
  let fallbackIdx = 0;
  while (mcqs.length < 4) {
    const skill = job.requiredSkills[fallbackIdx % Math.max(job.requiredSkills.length, 1)] || job.title;
    mcqs.push(buildGenericSkillMCQ(skill, job.title, mcqs.length + 1));
    fallbackIdx++;
  }

  const focusSkills = job.requiredSkills.slice(0, 4);
  const practical: PracticalPrompt = {
    id: `prac-${job.id}`,
    title: `${job.title} — Production Architecture & Problem-Solving Brief`,
    skillFocus: focusSkills,
    scenario: `${job.company} is scaling its ${job.department} platform and needs a resilient workflow using ${focusSkills.join(
      ", "
    )}.`,
    prompt: `Design a production-ready solution for a core ${job.title} scenario:\n1. Explain the end-to-end architecture and data flow using ${focusSkills
      .slice(0, 3)
      .join(", ")}.\n2. Describe how you handle validation, failure recovery, latency/performance bottlenecks, and edge cases.\n3. Outline how you would test and monitor this system in production.`,
    rubric: [
      {
        criterion: "Architecture & Stack Alignment",
        weight: 35,
        keywords: focusSkills.flatMap((s) => getSearchTermsForSkill(s)).concat(["api", "schema", "database", "pipeline", "service", "architecture"]),
      },
      {
        criterion: "Reliability, Edge Cases & Validation",
        weight: 35,
        keywords: ["validation", "error", "retry", "fallback", "timeout", "idempotent", "edge", "rate", "security", "auth"],
      },
      {
        criterion: "Scalability, Testing & Observability",
        weight: 30,
        keywords: ["test", "unit", "integration", "monitor", "log", "metric", "latency", "cache", "index", "scale"],
      },
    ],
    starterHint: `Aim for 3–5 concise paragraphs or bullet sections covering architecture (${focusSkills
      .slice(0, 2)
      .join(" + ")}), failure handling/edge cases, and testing/observability.`,
  };

  return {
    id: `assess-${Date.now().toString(36)}`,
    jobId: job.id,
    applicationId,
    title: `${job.title} — AI Skill Verification Assessment`,
    estimatedMinutes: 15,
    passingScore: 70,
    engineUsed: "verihire-nlp",
    tailoredReason: `Generated directly from ${job.company}'s ${job.title} requirements (${focusSkills.join(
      ", "
    )}) after your resume passed the ${job.thresholdScore}% fit gate.`,
    mcqs,
    practical,
    generatedAt: new Date().toISOString(),
  };
}

export function evaluateAssessmentDeterministic(
  assessment: Assessment,
  submission: AssessmentSubmission
): AssessmentEvaluation {
  const mcqResults: MCQResult[] = assessment.mcqs.map((q) => {
    const selected = submission.mcqAnswers[q.id] ?? -1;
    const isCorrect = selected === q.correctIndex;
    return {
      questionId: q.id,
      skill: q.skill,
      selectedIndex: selected,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const correctCount = mcqResults.filter((r) => r.isCorrect).length;
  const mcqScore = Math.round((correctCount / Math.max(assessment.mcqs.length, 1)) * 100);

  // Evaluate Practical Response rigorously against rubric criteria
  const responseText = (submission.practicalResponse || "").trim();
  const responseLower = responseText.toLowerCase();
  const wordCount = responseText ? responseText.split(/\s+/).filter(Boolean).length : 0;

  const rubricBreakdown: RubricScore[] = assessment.practical.rubric.map((item) => {
    if (wordCount < 12) {
      return {
        criterion: item.criterion,
        maxScore: item.weight,
        awardedScore: wordCount >= 5 ? Math.round(item.weight * 0.15) : 0,
        feedback: "Response is too brief to demonstrate production depth for this criterion.",
      };
    }

    const matchedKeywords = Array.from(
      new Set(item.keywords.filter((kw) => kw.length >= 2 && responseLower.includes(kw.toLowerCase())))
    );
    const keywordRatio = Math.min(1, matchedKeywords.length / 4);
    const depthMultiplier = wordCount >= 75 ? 1 : wordCount >= 40 ? 0.85 : 0.65;
    const structureBonus = /[\n\-•1-9]/.test(responseText) ? 0.1 : 0;

    const rawFraction = Math.min(1, keywordRatio * 0.85 * depthMultiplier + structureBonus + (wordCount >= 50 ? 0.15 : 0.05));
    const awardedScore = Math.min(item.weight, Math.round(item.weight * rawFraction));

    const feedback =
      awardedScore >= item.weight * 0.75
        ? `Strong coverage referencing ${matchedKeywords.slice(0, 4).join(", ") || "core system concepts"}.`
        : awardedScore >= item.weight * 0.45
        ? `Partial coverage; expand further on ${item.criterion.toLowerCase()} trade-offs.`
        : `Insufficient technical detail; missing concrete discussion of ${item.criterion.toLowerCase()}.`;

    return {
      criterion: item.criterion,
      maxScore: item.weight,
      awardedScore,
      feedback,
    };
  });

  const practicalScore = Math.min(
    100,
    rubricBreakdown.reduce((sum, r) => sum + r.awardedScore, 0)
  );

  // 45% MCQ accuracy + 55% Practical Assignment depth
  const totalScore = Math.round(mcqScore * 0.45 + practicalScore * 0.55);
  const passingScore = assessment.passingScore ?? 70;
  const passed = totalScore >= passingScore;

  const overallFeedback = passed
    ? `Congratulations! You scored ${totalScore}% (${correctCount}/${assessment.mcqs.length} MCQs correct, ${practicalScore}% on the practical assignment), clearing the ${passingScore}% benchmark.`
    : `You scored ${totalScore}% (${correctCount}/${assessment.mcqs.length} MCQs correct, ${practicalScore}% on the practical assignment), which is below the ${passingScore}% screening threshold.`;

  const nextStepRecommendation = passed
    ? "You have been promoted to the Actual Job Screening Test! Book your live screening slot below."
    : "Review the question explanations and rubric feedback above to strengthen your practical architecture explanations before future applications.";

  return {
    totalScore,
    mcqScore,
    practicalScore,
    passed,
    passingScore,
    engineUsed: "verihire-nlp",
    mcqResults,
    rubricBreakdown,
    overallFeedback,
    nextStepRecommendation,
    evaluatedAt: new Date().toISOString(),
  };
}
