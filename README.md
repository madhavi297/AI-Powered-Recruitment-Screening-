# VeriHire AI — Zero-Ghosting AI Resume Screening & Skill Assessment Platform

**VeriHire AI** solves one of the biggest frustrations in modern job hunting: applying to career portals over and over and getting **zero replies**.

Instead of leaving candidates in an application black hole, VeriHire AI evaluates every resume immediately against the Job Description using a **70% Match Threshold Gate**:
- **Score < 70% (`REJECTED_LOW_MATCH`)**: Immediate, transparent rejection showing exact matched vs. missing skills, experience gaps, and actionable improvement tips.
- **Score >= 70% (`ACCEPTED_FOR_ASSESSMENT`)**: Application is immediately accepted and unlocks a **tailored AI Skill Assessment** (role-specific MCQs + practical architecture assignment).
- **Assessment Passed (>= 70%) (`ADVANCED_TO_SCREENING`)**: Candidate is promoted to the **Actual Job Screening Test** and can book a live screening slot with a verified Pass Code.

---

## Two Separate Portals (Students vs. Recruiters)

- **Student & Applicant Portal (`/`)**: Students browse open roles, upload their resume (PDF/DOCX/TXT), get an instant 70% AI fit verdict + skill-gap feedback, take tailored AI assessments, and view **only their own** application history (`My Applications`).
- **Direct Shareable Job Links (`/jobs/[id]`)**: Every job posted by a recruiter has a unique shareable link (e.g. `https://your-app.vercel.app/jobs/job-fullstack-ai`) that goes straight to that role's application & AI fit check.
- **Recruiter Portal (`/recruiter`)**: Protected by an access passcode (`RECRUITER_ACCESS_CODE`, default demo code `RECRUITER-2026`). Recruiters post new jobs, copy shareable student apply links, and inspect all student evaluations & screening schedules.

### Enabling Real Multi-User Sync on Vercel (Recommended)
To make jobs posted by a recruiter on their laptop immediately visible to students on their phones:
1. In **Vercel Dashboard -> Your Project -> Storage**, create a free **Upstash Redis** database (Vercel automatically adds `UPSTASH_REDIS_REST_URL` / `KV_REST_API_URL` and tokens).
2. In **Settings -> Environment Variables**, set `RECRUITER_ACCESS_CODE` to a private passcode for your recruiters.
3. Redeploy!

## Architecture

```
Candidate Portal (PDF / DOCX / TXT Upload or Demo Presets)
        │
        ▼
  POST /api/parse-resume (unpdf + mammoth)
        │
        ▼
  POST /api/applications ──► AI Engine (Gemini 2.5 Flash or Built-in Deterministic Skill-Ontology NLP)
        │
        ├── Fit < 70%  ──► Transparent Gap Report & Improvement Tips (No Ghosting)
        │
        └── Fit >= 70% ──► Accepted + Tailored AI Skill Assessment Unlocked
                                │
                                ▼
                        POST /api/assessment/submit
                                │
                                ├── Score < 70%  ──► Rubric Feedback Report
                                └── Score >= 70% ──► Promoted to Actual Job Screening Test + Slot Booking
```

## Tech Stack
- **Framework**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **AI Layer**: Google Gemini (`@google/genai`) with structured JSON outputs + automatic **Deterministic Skill-Ontology NLP Fallback Engine** (works 100% reliably with zero external keys required)
- **Document Parsing**: `unpdf` (PDF) + `mammoth` (DOCX) + TXT/MD
- **Validation**: Zod

## Local Development

```bash
npm install
cp .env.example .env.local   # Optional: add GEMINI_API_KEY
npm run dev
```

Open `http://localhost:3000`.

## Running Tests & Build Verification

```bash
npm test
npm run build
```

## Deploy to Vercel (1-Click / CLI)

```bash
npx vercel --prod
```

*(Optionally add `GEMINI_API_KEY` in Vercel Project Settings -> Environment Variables to enable live Gemini 2.5 Flash evaluation; without it, the built-in Deterministic NLP Engine runs seamlessly.)*

---

## Ready-to-Post LinkedIn Showcase Draft

> Tired of applying to 50+ career portals and getting **zero replies**? I built **VeriHire AI** to fix the hiring black hole.
>
> How it works:
> 1. Candidates upload their resume (PDF/DOCX) to a job posting.
> 2. AI analyzes the resume against the exact JD requirements against a **70% fit gate**.
> 3. **Below 70%?** Instead of ghosting, candidates get an instant transparent breakdown of missing skills and how to close the gap.
> 4. **70% or above?** The application is accepted immediately and unlocks a **tailored AI skill assessment** matched to the job's stack.
> 5. Pass the assessment -> automatically advance to the **Actual Job Screening Test** and book your slot!
>
> Built with Next.js, TypeScript, Tailwind CSS, Gemini AI + a deterministic skill-ontology NLP fallback engine.
>
> #AI #SoftwareEngineering #BuildInPublic #HiringTech #NextJS #TypeScript
