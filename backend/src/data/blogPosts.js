const BLOG_POSTS = [
  {
    title: 'How to Build a GitHub Portfolio That Gets Recruiters to Click',
    slug: 'github-portfolio-that-gets-recruiters-to-click',
    metaDescription:
      'Practical tips to turn college projects into recruiter-ready GitHub repositories with clean READMEs, live demos, and clear commit history.',
    author: 'Qorvexa Team',
    isPublished: true,
    content: `Most student GitHub profiles look empty or messy — not because students lack skills, but because they skip presentation. Recruiters spend less than 30 seconds scanning a repository. Here is how to make those 30 seconds count.

1. Pin your 3–4 strongest projects
Pick repositories that show real engineering variety (for example: a full-stack web app, an API backend, and a data/ML or systems project). Avoid pinning tiny tutorial copies or half-finished forks.

2. Write a scannable README.md
Every pinned repo should answer four questions at the top:
- What problem does this solve? (2 lines)
- Tech stack used
- Live demo link or 1–2 screenshots / GIFs
- Exact commands to run it locally

3. Keep commits clean and meaningful
Instead of one giant "final code" upload, commit as you build each feature ("add JWT auth middleware", "handle duplicate UTR errors", "add responsive mobile layout"). It immediately proves you actually engineered the project.

4. Hide secrets before pushing
Never commit .env files, API keys, or database passwords. Always include a .env.example file with placeholder values and add .env to .gitignore.

5. Ship a working link
A live preview URL on Vercel, Render, or GitHub Pages increases recruiter engagement dramatically compared to code alone. Even a 60-second demo video link in the README helps when a free-tier backend sleeps.`,
  },
  {
    title: 'Why Project-Based Internships Beat Watching Passive Courses',
    slug: 'project-based-internships-vs-passive-courses',
    metaDescription:
      'Learn why shipping 3 structured project milestones with GitHub submissions prepares students for real tech jobs faster than endless video playlists.',
    author: 'Qorvexa Team',
    isPublished: true,
    content: `Watching 40 hours of coding tutorials feels productive — until you open a blank editor during an interview and freeze. That gap is known as tutorial hell, and the fastest way out is building real deliverables under structured milestones.

Passive learning vs. project-based execution:
- Courses show the happy path where nothing breaks. Real projects force you to read error messages, debug state, validate input, and design edge cases.
- Employers do not hire you for how many videos you finished; they hire you for proof you can ship working code.
- Breaking a project into 3 sequential phases (Architecture Setup → Core Features → Production Polish) mirrors how real engineering teams work in sprints.

How to get maximum value from every internship track:
1. Watch the phase tutorial to grasp the concept, then close the tab and write your own code.
2. Push each phase to a clean public GitHub repository with setup instructions.
3. Add one feature beyond the minimum brief — like dark mode, search filtering, input validation, or rate limiting.
4. Link your verified portfolio and GitHub repositories directly on your resume and LinkedIn profile.

After three completed projects, you won't just claim you know React, Python, Java, or Cloud — you will have verifiable code that proves it.`,
  },
  {
    title: '7 Resume Mistakes Freshers Make (And How to Fix Them Fast)',
    slug: 'resume-mistakes-freshers-make-and-fixes',
    metaDescription:
      'Fix the most common fresher resume mistakes — from missing project impact metrics to cluttered layouts — so your CV passes ATS scans.',
    author: 'Qorvexa Team',
    isPublished: true,
    content: `Strong engineering students often get rejected before a human ever reads their resume simply because of formatting or vague bullet points. Fix these seven mistakes in under an hour:

1. Writing duties instead of results
Weak: "Worked on a web application using React."
Strong: "Built a responsive React storefront with cart persistence, search filtering, and Stripe test checkout."

2. Keeping a two-page resume as a fresher
Stick to one clean, single-column page. Multi-column graphic templates frequently scramble text inside Applicant Tracking Systems (ATS).

3. Skipping live links
Make your GitHub, LinkedIn, deployed project URLs, and QR-verified portfolio clickable. Recruiters rarely copy-paste URLs.

4. Listing every language you touched once
Only list skills you can comfortably discuss for 10 minutes in an interview. Group them cleanly: Languages, Frameworks, Databases, Tools.

5. Using generic objectives
Skip "Looking for a challenging role in a reputed organization." Replace it with a 1-line summary: "Final-year B.Tech CSE student focused on Node.js APIs, React, and PostgreSQL with 4 deployed projects."

6. Ignoring spelling and inconsistent dates
Small typos signal carelessness. Align date formats (e.g. Jan 2026 – Feb 2026) and keep bullet tenses consistent.

7. Sending the same resume everywhere
Tailor your top 3 projects and skills line to match the keywords in each internship or fresher job description.`,
  },
  {
    title: 'How QR-Verified Certificates Protect Students and Recruiters',
    slug: 'how-qr-verified-certificates-work',
    metaDescription:
      'See how instant QR code and certificate ID verification replaces easily forged PDFs with trusted, tamper-proof credentials on your resume.',
    author: 'Qorvexa Team',
    isPublished: true,
    content: `Anyone can edit a static PDF certificate in two minutes — which is why recruiters increasingly ignore plain image certificates attached to LinkedIn posts.

Verification changes the trust equation completely:
- Every Qorvexa certificate carries a unique ID (such as QRX-2026-000042) paired with an embedded QR code and barcode.
- Scanning the QR code opens the live public verification page showing the student name, completed internship track, 3 project phase milestones, issue date, and real-time Valid or Revoked status.
- If a credential is ever reissued or revoked due to misconduct, the verification page updates immediately — PDFs alone can never do that.

How to showcase your verified credential:
1. Add your Certificate ID under "Licenses & Certifications" on LinkedIn with the verification link as the Credential URL.
2. Put a clickable "Verify" link right beside your internship title on your resume.
3. Share your public Qorvexa student portfolio link so recruiters can browse both your verified certificates and your GitHub projects in one place.

Trust takes seconds to verify when the credential points straight to a live record.`,
  },
  {
    title: 'Beginner Security Checklist Before Deploying Any Student Project',
    slug: 'security-checklist-before-deploying-student-projects',
    metaDescription:
      'A short, practical 8-point security checklist covering .env secrets, bcrypt hashing, rate limits, CORS, and input validation for student web apps.',
    author: 'Qorvexa Team',
    isPublished: true,
    content: `Deploying your first full-stack project is exciting — and a great chance to stand out by shipping it securely. Run through this quick 8-point checklist before sharing your live link:

1. Never commit .env files
Put .env, backups/, and local uploads in .gitignore. Only commit .env.example with empty placeholders.

2. Hash passwords properly
Always use bcrypt (cost 10–12) or Argon2. Never store plain-text passwords or send passwordHash back in API responses.

3. Use separate strong JWT secrets
Generate long random secrets (32–64+ characters) in production and verify tokens with an explicit algorithm (such as HS256).

4. Enforce authorization on the server
Hiding an admin button in React is not security. Always verify user role and resource ownership (studentId === req.user._id) inside every API route.

5. Validate and sanitize every input
Use Zod or Joi to reject unexpected object payloads (preventing NoSQL injection like {"$ne": null}), escape regex searches, and never render raw untrusted HTML.

6. Compute prices server-side
Never accept an amount field from the frontend checkout request. Always calculate totals from the database and verify payment gateway signatures with HMAC-SHA256.

7. Add rate limiting & security headers
Protect login, OTP, and public endpoints with express-rate-limit. Enable Helmet on Express and CSP / X-Frame-Options headers on your frontend.

8. Protect file uploads
Allowlist exact extensions and MIME types, block executable SVGs, enforce file size caps, and verify file magic bytes.`,
  },
  {
    title: 'A 4-Week Roadmap to Crack Your First Backend or Full-Stack Role',
    slug: '4-week-roadmap-first-backend-full-stack-role',
    metaDescription:
      'A focused 4-week execution plan combining DSA fundamentals, SQL, REST API engineering, and deployment to prepare for fresher developer interviews.',
    author: 'Qorvexa Team',
    isPublished: true,
    content: `When placements or internship drives are a month away, random studying burns energy fast. Follow this focused 4-week sprint instead:

Week 1 — Core Foundations & SQL
- Pick one primary language (JavaScript, Python, Java, or C++) and stick with it.
- Practice arrays, hash maps, strings, two pointers, and sliding window (2 problems/day).
- Master SQL essentials: SELECT, JOINs, GROUP BY, indexing, and transactions.

Week 2 — Build & Secure a Real REST API
- Design CRUD endpoints with clean status codes (200, 201, 400, 401, 403, 404, 409).
- Add authentication (JWT in httpOnly cookies or OAuth), validation (Zod), and rate limiting.
- Document your API routes clearly in your README.

Week 3 — Connect Frontend & Deploy Live
- Build a clean dashboard UI with proper loading, empty, and error states.
- Deploy backend + database + frontend (e.g. Render + MongoDB Atlas / Supabase + Vercel).
- Verify environment variables, CORS origins, and HTTPS redirects.

Week 4 — Polish & Mock Interviews
- Finalize your 1-page ATS-friendly resume with clickable GitHub and live demo links.
- Practice explaining your architecture out loud: Why this database? How does auth work? How would you handle 10x traffic?
- Apply consistently with tailored notes rather than blind mass-applying.

Consistency over 28 focused days beats cramming the night before every single time.`,
  },
];

module.exports = { BLOG_POSTS };
