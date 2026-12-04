import { ApplicationRecord, JobPosting, SampleResumePreset } from "@/types/recruitment";

export const SEED_JOBS: JobPosting[] = [
  {
    id: "job-fullstack-ai",
    title: "Senior Full-Stack AI Engineer",
    company: "NexaCloud Labs",
    department: "Platform & AI",
    location: "San Francisco, CA / Remote",
    workMode: "Remote",
    employmentType: "Full-time",
    salaryRange: "$155,000 – $195,000",
    minExperienceYears: 4,
    thresholdScore: 70,
    summary:
      "Build customer-facing AI workflows, high-throughput Next.js & TypeScript web applications, and resilient LLM orchestration APIs.",
    responsibilities: [
      "Architect full-stack web apps in React, Next.js, and TypeScript with sub-100ms UI responsiveness.",
      "Design scalable REST/GraphQL backend services in Node.js backed by PostgreSQL and Redis.",
      "Integrate LLM pipelines (structured outputs, RAG, prompt evaluation) with observability and latency guardrails.",
      "Deploy containerized services on AWS with CI/CD automation and comprehensive test coverage.",
    ],
    requiredSkills: [
      "TypeScript",
      "React",
      "Next.js",
      "Node.js",
      "PostgreSQL",
      "REST APIs",
      "LLMs",
      "AWS",
    ],
    preferredSkills: ["Docker", "Redis", "Tailwind CSS", "RAG", "GraphQL", "CI/CD"],
    createdAt: "2026-11-28T10:00:00.000Z",
  },
  {
    id: "job-ml-engineer",
    title: "Applied ML & NLP Engineer",
    company: "QuantPulse AI",
    department: "Applied Intelligence",
    location: "New York, NY",
    workMode: "Hybrid",
    employmentType: "Full-time",
    salaryRange: "$160,000 – $205,000",
    minExperienceYears: 3,
    thresholdScore: 70,
    summary:
      "Own production NLP extraction, semantic matching, embedding retrieval, and model evaluation pipelines for enterprise search.",
    responsibilities: [
      "Fine-tune and evaluate transformer and embedding models using Python and PyTorch.",
      "Build production FastAPI inference microservices with vector databases and RAG architectures.",
      "Establish automated offline/online evaluation suites to measure precision, recall, and latency.",
      "Collaborate with product engineers to ship low-latency ML features via Docker and Kubernetes.",
    ],
    requiredSkills: [
      "Python",
      "PyTorch",
      "NLP",
      "LLMs",
      "RAG",
      "FastAPI",
      "Vector Databases",
      "Docker",
    ],
    preferredSkills: ["Kubernetes", "LangChain", "SQL", "AWS", "MLOps"],
    createdAt: "2026-11-30T09:00:00.000Z",
  },
  {
    id: "job-backend-systems",
    title: "Backend Distributed Systems Engineer",
    company: "ScaleMesh Infrastructure",
    department: "Core Infrastructure",
    location: "Austin, TX / Remote",
    workMode: "Remote",
    employmentType: "Full-time",
    salaryRange: "$145,000 – $180,000",
    minExperienceYears: 4,
    thresholdScore: 70,
    summary:
      "Design fault-tolerant event-driven microservices, high-concurrency job queues, and distributed data pipelines.",
    responsibilities: [
      "Build high-throughput services in Go or Node.js with strong consistency guarantees.",
      "Optimize PostgreSQL schemas, indexing strategies, and Redis caching layers.",
      "Operate Kubernetes clusters, Kafka event streams, and observability stacks.",
      "Lead architecture reviews, incident postmortems, and reliability SLO tracking.",
    ],
    requiredSkills: [
      "Go",
      "PostgreSQL",
      "Redis",
      "Kafka",
      "Kubernetes",
      "Docker",
      "Microservices",
      "System Design",
    ],
    preferredSkills: ["Terraform", "AWS", "gRPC", "Prometheus", "CI/CD"],
    createdAt: "2026-12-01T14:30:00.000Z",
  },
  {
    id: "job-product-data",
    title: "Product Data & Analytics Engineer",
    company: "FinSight Technologies",
    department: "Data & Growth",
    location: "Bengaluru / Remote",
    workMode: "Hybrid",
    employmentType: "Full-time",
    salaryRange: "$110,000 – $140,000",
    minExperienceYears: 2,
    thresholdScore: 70,
    summary:
      "Transform raw product telemetry into trustworthy dbt models, executive dashboards, and experimentation insights.",
    responsibilities: [
      "Write modular SQL and dbt transformations on Snowflake or BigQuery warehouses.",
      "Build Python ETL/ELT data pipelines with strict data quality assertions.",
      "Partner with PMs to design A/B tests, funnel attribution, and cohort retention analytics.",
      "Maintain BI dashboards and self-serve metrics layers for stakeholders.",
    ],
    requiredSkills: [
      "SQL",
      "Python",
      "dbt",
      "Snowflake",
      "ETL",
      "Data Modeling",
      "A/B Testing",
    ],
    preferredSkills: ["BigQuery", "Airflow", "Looker", "Tableau", "Git"],
    createdAt: "2026-12-02T08:15:00.000Z",
  },
];

export const SAMPLE_RESUME_PRESETS: SampleResumePreset[] = [
  {
    id: "preset-strong",
    label: "Strong Match Resume (~88% Fit)",
    badge: "Passes 70% Gate -> Unlocks AI Test",
    targetJobId: "job-fullstack-ai",
    candidateName: "Aarav Sharma",
    candidateEmail: "aarav.sharma@example.dev",
    linkedinUrl: "https://linkedin.com/in/aarav-sharma-dev",
    resumeText: `AARAV SHARMA
Senior Full-Stack Engineer | TypeScript, Next.js, Node.js, PostgreSQL, LLM Systems
San Francisco, CA | 5+ years of production software engineering experience

EXPERIENCE
Senior Software Engineer — CloudFlow AI (2023 – Present)
- Architected a multi-tenant SaaS analytics and AI workflow platform using Next.js, React, TypeScript, and Tailwind CSS serving 45k monthly active users.
- Built scalable Node.js REST APIs and background job workers backed by PostgreSQL and Redis, cutting p95 query latency by 42%.
- Integrated LLMs and RAG retrieval pipelines (structured JSON extraction, prompt evaluation harnesses, and guardrail checks) deployed on AWS ECS with Docker and GitHub Actions CI/CD.

Full-Stack Engineer — MetricStack (2021 – 2023)
- Developed customer-facing React and TypeScript dashboards connected to GraphQL and REST APIs.
- Designed PostgreSQL relational schemas, query indexes, and automated integration tests in Jest/Playwright.
- Containerized microservices with Docker and managed AWS S3, RDS, and CloudWatch monitoring.

EDUCATION
B.S. in Computer Science — University of California, Davis

CORE SKILLS
TypeScript, JavaScript, React, Next.js, Node.js, PostgreSQL, Redis, REST APIs, GraphQL, LLMs, RAG, AWS, Docker, Tailwind CSS, CI/CD, Git`,
  },
  {
    id: "preset-weak",
    label: "Mismatched Resume (~35% Fit)",
    badge: "Below 70% -> Instant Gap Feedback",
    targetJobId: "job-fullstack-ai",
    candidateName: "Riya Patel",
    candidateEmail: "riya.patel@example.dev",
    linkedinUrl: "https://linkedin.com/in/riya-patel-qa",
    resumeText: `RIYA PATEL
Manual QA & WordPress Content Specialist
1.5 years of experience

EXPERIENCE
QA & CMS Coordinator — BrightRetail Digital (2025 – Present)
- Executed manual regression test cases in Jira and Excel for e-commerce storefront releases.
- Managed WordPress product pages, WooCommerce plugins, and basic HTML/CSS styling updates.
- Coordinated bug triage meetings with engineering teams and documented test plans.

Intern — WebCraft Studio (2024 – 2025)
- Created static marketing landing pages using HTML, CSS, and basic PHP templates.
- Performed cross-browser visual checks on Chrome and Safari.

EDUCATION
B.A. in Business Administration

SKILLS
Manual Testing, Jira, WordPress, HTML, CSS, Excel, Bug Tracking, PHP`,
  },
];

export const SEED_APPLICATIONS: ApplicationRecord[] = [
  {
    id: "app-demo-advanced",
    jobId: "job-fullstack-ai",
    jobTitle: "Senior Full-Stack AI Engineer",
    company: "NexaCloud Labs",
    candidateName: "Elena Vance",
    candidateEmail: "elena.vance@example.dev",
    linkedinUrl: "https://linkedin.com/in/elena-vance-eng",
    resumeFileName: "Elena_Vance_Resume.pdf",
    resumeText:
      "Senior Full-Stack Engineer with 6 years experience in TypeScript, React, Next.js, Node.js, PostgreSQL, REST APIs, LLMs, RAG, Docker, Redis, and AWS.",
    status: "ADVANCED_TO_SCREENING",
    resumeAnalysis: {
      overallScore: 91,
      passedThreshold: true,
      thresholdScore: 70,
      engineUsed: "verihire-nlp",
      breakdown: {
        requiredSkillsScore: 100,
        preferredSkillsScore: 75,
        experienceScore: 100,
        roleAlignmentScore: 84,
      },
      detectedExperienceYears: 6,
      matchedSkills: [
        { skill: "TypeScript", matched: true, weight: "required", evidence: "6 years experience in TypeScript, React, Next.js..." },
        { skill: "React", matched: true, weight: "required", evidence: "TypeScript, React, Next.js, Node.js..." },
        { skill: "Next.js", matched: true, weight: "required", evidence: "React, Next.js, Node.js..." },
        { skill: "Node.js", matched: true, weight: "required", evidence: "Next.js, Node.js, PostgreSQL..." },
        { skill: "PostgreSQL", matched: true, weight: "required", evidence: "Node.js, PostgreSQL, REST APIs..." },
        { skill: "REST APIs", matched: true, weight: "required", evidence: "PostgreSQL, REST APIs, LLMs..." },
        { skill: "LLMs", matched: true, weight: "required", evidence: "REST APIs, LLMs, RAG..." },
        { skill: "AWS", matched: true, weight: "required", evidence: "Docker, Redis, and AWS." },
      ],
      missingSkills: ["GraphQL", "CI/CD", "Tailwind CSS"],
      strengths: [
        "100% coverage of all 8 core required skills including TypeScript, Next.js, PostgreSQL, and LLMs.",
        "6 years of hands-on experience exceeds the 4-year minimum threshold.",
      ],
      gaps: ["Nice-to-have skills not explicitly listed: GraphQL, CI/CD, Tailwind CSS."],
      improvementTips: [
        "Highlight measurable production latency or reliability metrics alongside LLM projects.",
      ],
      verdictSummary:
        "Strong 91% match exceeds the 70% threshold. Candidate cleared automated resume screening and unlocked the tailored AI Skill Assessment.",
      analyzedAt: "2026-12-03T11:10:00.000Z",
    },
    evaluation: {
      totalScore: 88,
      mcqScore: 100,
      practicalScore: 80,
      passed: true,
      passingScore: 70,
      engineUsed: "verihire-nlp",
      mcqResults: [],
      rubricBreakdown: [
        {
          criterion: "Architecture & Data Flow",
          maxScore: 35,
          awardedScore: 30,
          feedback: "Clear separation of Next.js API gateway, Redis rate-limiter, and Postgres persistence.",
        },
        {
          criterion: "LLM Reliability & Guardrails",
          maxScore: 35,
          awardedScore: 28,
          feedback: "Addressed schema validation, fallback model routing, and token latency budgets.",
        },
        {
          criterion: "Scalability & Observability",
          maxScore: 30,
          awardedScore: 22,
          feedback: "Good queue/cache strategy; could expand on dead-letter queue alerting.",
        },
      ],
      overallFeedback:
        "Passed with 88% overall score. Strong production system design and 100% accuracy on core technical MCQs.",
      nextStepRecommendation: "Approved for Actual Job Screening Test (Live Engineering Screen).",
      evaluatedAt: "2026-12-03T11:35:00.000Z",
    },
    screeningSlot: {
      scheduledDate: "2026-12-08",
      scheduledTime: "10:30 AM PST",
      format: "45-min Live Technical Screening Test",
      interviewer: "Marcus Chen (Staff Platform Engineer)",
      passCode: "VH-SCR-8842",
      bookedAt: "2026-12-03T11:40:00.000Z",
    },
    createdAt: "2026-12-03T11:10:00.000Z",
    updatedAt: "2026-12-03T11:40:00.000Z",
  },
  {
    id: "app-demo-rejected",
    jobId: "job-ml-engineer",
    jobTitle: "Applied ML & NLP Engineer",
    company: "QuantPulse AI",
    candidateName: "Jordan Lee",
    candidateEmail: "jordan.lee@example.dev",
    resumeFileName: "Jordan_Lee_CV.docx",
    resumeText:
      "Frontend UI developer with 2 years experience in HTML, CSS, JavaScript, React, and basic Python scripting.",
    status: "REJECTED_LOW_MATCH",
    resumeAnalysis: {
      overallScore: 34,
      passedThreshold: false,
      thresholdScore: 70,
      engineUsed: "verihire-nlp",
      breakdown: {
        requiredSkillsScore: 13,
        preferredSkillsScore: 0,
        experienceScore: 67,
        roleAlignmentScore: 30,
      },
      detectedExperienceYears: 2,
      matchedSkills: [
        { skill: "Python", matched: true, weight: "required", evidence: "basic Python scripting." },
      ],
      missingSkills: ["PyTorch", "NLP", "LLMs", "RAG", "FastAPI", "Vector Databases", "Docker"],
      strengths: ["Foundational Python exposure and 2 years of software development experience."],
      gaps: [
        "Missing 7 of 8 required ML/NLP skills: PyTorch, NLP, LLMs, RAG, FastAPI, Vector Databases, Docker.",
        "Experience (2 yrs) is below the 3-year minimum for Applied ML & NLP Engineer.",
      ],
      improvementTips: [
        "Build and containerize a FastAPI + RAG service with a vector database (pgvector or Qdrant) and PyTorch evaluation metrics.",
        "Add concrete NLP benchmarks (precision/recall, latency) to your resume before re-applying.",
      ],
      verdictSummary:
        "34% match is below the required 70% threshold. Rather than leaving you without a reply, here is the exact skill gap breakdown so you know what to build next.",
      analyzedAt: "2026-12-03T15:20:00.000Z",
    },
    createdAt: "2026-12-03T15:20:00.000Z",
    updatedAt: "2026-12-03T15:20:00.000Z",
  },
];
