# CareerOS

An AI-powered personal career companion for college students.

## The 8 Connected Blocks
1. **Discover** — AI career recommendations tailored to your student profile.
2. **Roadmap** — Weekly/monthly learning milestones tied to your target career.
3. **Learn & Upskill** — Skill-gap analysis, study suggestions, and progress tracking.
4. **Build & Showcase** — AI project ideas, build tracker, and printable portfolio showcase.
5. **Opportunities** — Curated sample hackathons, scholarships, and student programmes.
6. **Professional Identity** — Auto-populated resume builder, AI resume analyzer, and LinkedIn tips.
7. **Internships & Jobs** — Sample role matches, application tracker, readiness checklist, and AI interview prep.
8. **Your AI Career Agent** — Context-aware assistant grounded in your live CareerOS state.

## Run Locally (Simplest Way)
1. Ensure `.env` exists with your `GROQ_API_KEY` (see `.env.example`).
2. **Double-click `start-careeros.bat`**, or run in terminal:
   ```powershell
   node server/index.js
   ```
3. Open **http://localhost:8080** in your browser.

*(For frontend hot-reload development, run `npm.cmd run dev` and open **http://localhost:5173**.)*

## Deploy to Google Cloud Run
```bash
gcloud run deploy careeros --source . --region us-central1 --allow-unauthenticated --set-env-vars GROQ_API_KEY=your_key,GROQ_MODEL=openai/gpt-oss-120b
```
