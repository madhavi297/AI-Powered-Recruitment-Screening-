import assert from "node:assert/strict";
import test from "node:test";
import {
  analyzeResumeDeterministic,
  evaluateAssessmentDeterministic,
  extractExperienceYears,
  generateAssessmentDeterministic,
} from "../src/lib/ai/deterministicEngine.ts";
import type { JobPosting } from "../src/types/recruitment.ts";

const SAMPLE_JOB: JobPosting = {
  id: "job-test",
  title: "Senior Full-Stack AI Engineer",
  company: "NexaCloud Labs",
  department: "Platform & AI",
  location: "Remote",
  workMode: "Remote",
  employmentType: "Full-time",
  salaryRange: "$155,000 – $195,000",
  minExperienceYears: 4,
  thresholdScore: 70,
  summary: "Build Next.js, TypeScript, Node.js, PostgreSQL, and LLM systems on AWS.",
  responsibilities: [
    "Build scalable Next.js and React applications.",
    "Design PostgreSQL schemas and Node.js REST APIs.",
  ],
  requiredSkills: ["TypeScript", "React", "Next.js", "Node.js", "PostgreSQL", "REST APIs", "LLMs", "AWS"],
  preferredSkills: ["Docker", "Redis", "RAG"],
  createdAt: "2026-12-01T00:00:00.000Z",
};

test("accepts strong resume >= 70% and extracts skill evidence", () => {
  const strongResume = `
    Senior Full-Stack Engineer with 5+ years of experience.
    Built production SaaS platforms with TypeScript, React, Next.js, Node.js, and PostgreSQL.
    Designed REST APIs, LLM and RAG orchestration pipelines, Redis caching, Docker containers, and AWS ECS deployments.
  `;
  const analysis = analyzeResumeDeterministic(strongResume, SAMPLE_JOB);
  assert.ok(analysis.overallScore >= 70, `Expected >= 70, got ${analysis.overallScore}`);
  assert.equal(analysis.passedThreshold, true);
  assert.ok(analysis.matchedSkills.length >= 8);
  assert.equal(analysis.detectedExperienceYears, 5);
});

test("rejects mismatched resume < 70% with missing skill breakdown", () => {
  const weakResume = `
    Manual QA Tester with 1 year of experience.
    Executed Excel test sheets and WordPress content updates using HTML and CSS.
  `;
  const analysis = analyzeResumeDeterministic(weakResume, SAMPLE_JOB);
  assert.ok(analysis.overallScore < 70, `Expected < 70, got ${analysis.overallScore}`);
  assert.equal(analysis.passedThreshold, false);
  assert.ok(analysis.missingSkills.includes("TypeScript"));
  assert.ok(analysis.gaps.length > 0);
  assert.ok(analysis.improvementTips.length > 0);
});

test("boundary-safe skill matcher does not match 'Go' inside 'Google'", () => {
  const goJob: JobPosting = {
    ...SAMPLE_JOB,
    id: "job-go",
    title: "Backend Go Engineer",
    requiredSkills: ["Go", "Kafka", "Kubernetes", "PostgreSQL"],
    preferredSkills: [],
  };
  const nonGoResume = "Marketing coordinator at Google managing spreadsheets and customer outreach for 4 years.";
  const analysis = analyzeResumeDeterministic(nonGoResume, goJob);
  assert.equal(analysis.passedThreshold, false);
  assert.ok(analysis.missingSkills.includes("Go"));
});

test("extracts experience from date ranges when explicit years not stated", () => {
  const resume = "Software Engineer at Acme (2020 - 2025)\nBuilt APIs.";
  assert.equal(extractExperienceYears(resume), 5);
});

test("generates tailored assessment and accurately grades strong vs weak submissions", () => {
  const assessment = generateAssessmentDeterministic(SAMPLE_JOB, "app-1", ["TypeScript", "Next.js", "PostgreSQL"]);
  assert.equal(assessment.mcqs.length, 4);
  assert.ok(assessment.practical.rubric.length === 3);

  const correctAnswers: Record<string, number> = {};
  assessment.mcqs.forEach((q) => {
    correctAnswers[q.id] = q.correctIndex;
  });

  const strongEvaluation = evaluateAssessmentDeterministic(assessment, {
    mcqAnswers: correctAnswers,
    practicalResponse:
      "Architecture uses TypeScript, Next.js API routes, Node.js workers, and PostgreSQL schema with composite indexes. " +
      "Validation runs with Zod schemas, rate limiting via Redis, retry and timeout fallbacks for LLM calls, and auth checks. " +
      "Testing includes unit and integration tests plus structured logging, latency metrics, and monitoring alerts for production scale.",
    submittedAt: new Date().toISOString(),
    timeSpentSeconds: 300,
  });
  assert.ok(strongEvaluation.totalScore >= 70, `Expected >= 70, got ${strongEvaluation.totalScore}`);
  assert.equal(strongEvaluation.passed, true);

  const weakAnswers: Record<string, number> = {};
  assessment.mcqs.forEach((q) => {
    weakAnswers[q.id] = (q.correctIndex + 1) % 4;
  });

  const weakEvaluation = evaluateAssessmentDeterministic(assessment, {
    mcqAnswers: weakAnswers,
    practicalResponse: "ok done",
    submittedAt: new Date().toISOString(),
    timeSpentSeconds: 10,
  });
  assert.ok(weakEvaluation.totalScore < 70, `Expected < 70, got ${weakEvaluation.totalScore}`);
  assert.equal(weakEvaluation.passed, false);
});
