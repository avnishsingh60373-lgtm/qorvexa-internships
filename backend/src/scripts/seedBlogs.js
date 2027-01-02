const connectDB = require('../config/db');
const BlogPost = require('../models/BlogPost');

const BLOG_POSTS = [
  {
    title: 'How to Build a Standout GitHub Portfolio During College',
    slug: 'build-standout-github-portfolio-college',
    metaDescription:
      'Step-by-step guide to turning 3-phase internship projects into a clean, recruiter-ready GitHub portfolio with READMEs and live demos.',
    author: 'Qorvexa Team',
    content: `A strong GitHub profile speaks louder than a list of buzzwords on a resume. Recruiters and hiring engineers want to see working code, clear thinking, and steady progress.

1. Keep Every Project Repository Organized
Use descriptive names like expense-tracker-api or student-analytics-dashboard instead of test1 or final-project. Keep source files inside clean folders such as src/, tests/, and docs/, and always include a .gitignore so node_modules or .env files are never pushed.

2. Write a Practical README.md
Every repository should answer four questions in under 30 seconds:
- What problem does this project solve?
- What tech stack did you use?
- How can someone run it locally in 3 commands?
- What key features are working right now?

3. Commit in Small, Meaningful Steps
Instead of uploading 40 files in one giant commit, commit each milestone separately—for example: architecture setup, core API routes, input validation, and final tests. That mirrors real engineering workflows.

4. Pair Projects with Verified Credentials
When you finish all 3 sequential phases of a Qorvexa internship track, your QR-verified certificate links straight to the verified record alongside your public GitHub repositories—giving interviewers instant proof of hands-on execution.`,
  },
  {
    title: 'How Qorvexa 3-Phase Virtual Internships Work',
    slug: 'how-qorvexa-3-phase-virtual-internships-work',
    metaDescription:
      'Understand the free enrollment flow, instant Offer Letter PDF, 3 sequential GitHub project phases, and QR-verified certificate process.',
    author: 'Qorvexa Team',
    content: `Qorvexa Internships are designed around real project milestones instead of passive video watching.

Step 1: Enroll for Free & Download Your Offer Letter
Pick any of our 230+ tracks across 12 tech domains—Web Dev, Python, Java, C/DSA, Data Science, ML, Flutter, Android, AWS/Cloud, Cyber Security, UI/UX, or Digital Marketing. Enrollment is free and unlocks your instant Offer Letter PDF.

Step 2: Complete 3 Sequential GitHub Phases
Each track is split into three focused milestones:
- Phase 1: Foundation & Architecture Setup
- Phase 2: Core Feature Implementation & Validation
- Phase 3: Testing, Optimization & Final Deployment

Every phase includes curated Hindi and English YouTube tutorial guides. Build the project, push it to a public GitHub repository with a clear README, and submit the repository URL.

Step 3: Unlock Your QR & Barcode-Verified Certificate
Only after passing all 3 phases does certificate issuance unlock. You can claim it free with a 340-day Daily Coin Vault streak or pay the small transparent certification fee—no hidden charges ever.`,
  },
  {
    title: 'Beginner Roadmap: Full Stack Web Development in 2027',
    slug: 'beginner-roadmap-full-stack-web-development',
    metaDescription:
      'A practical 4-step roadmap covering HTML, CSS, JavaScript, React, Next.js, Node.js APIs, MongoDB, and deployment for students.',
    author: 'Qorvexa Team',
    content: `Full stack web development remains one of the most versatile skills for internships and freelance projects. Focus on shipping small working apps at each stage instead of getting stuck in tutorial loops.

Stage 1: Web Fundamentals
Master semantic HTML5, responsive CSS (Flexbox & Grid), and modern JavaScript (ES6+, async/await, fetch, array methods). Build a responsive landing page and an interactive to-do app.

Stage 2: Frontend Framework
Learn React component state, props, hooks, and Next.js App Router. Practice fetching real API data with proper loading and error states.

Stage 3: Backend APIs & Database
Build REST endpoints with Node.js and Express, add input validation (e.g., Zod), secure passwords with bcrypt, and persist structured data in MongoDB or PostgreSQL.

Stage 4: Security & Deployment
Understand CORS, rate limiting, environment variables (.env), and HTTPS. Deploy your frontend to Vercel and backend to Render or Railway, then document your setup cleanly on GitHub.`,
  },
  {
    title: 'How to Write a README That Passes Project Reviews Quickly',
    slug: 'write-readme-passes-project-reviews',
    metaDescription:
      'Learn the exact README.md structure that makes internship reviewers and recruiters immediately understand your GitHub project.',
    author: 'Qorvexa Team',
    content: `A blank or one-line README is the #1 reason strong student projects get overlooked. Spending 10 minutes on a clean README makes your work look professional immediately.

Include These 6 Sections:
1. Project Title & One-Line Summary: State clearly what the app does.
2. Features Built: A concise bullet list of working capabilities.
3. Tech Stack: Languages, frameworks, database, and key libraries.
4. Folder Structure: A short tree showing where core logic lives.
5. Local Setup Steps: Copy-pasteable install, .env.example, and start commands.
6. What I Learned: 2–3 lines noting real challenges you solved.

Never commit real API keys, passwords, or private .env files—always include a safe .env.example file with placeholder keys instead.`,
  },
  {
    title: 'Top 5 Mistakes Students Make on Virtual Internships',
    slug: 'top-5-mistakes-students-virtual-internships',
    metaDescription:
      'Avoid these common mistakes—private GitHub repos, copied code, skipped READMEs, missing .gitignore, and unfinished final phases.',
    author: 'Qorvexa Team',
    content: `Most setbacks during virtual internships are completely avoidable. Watch out for these five mistakes:

1. Submitting a Private GitHub Repository
Always verify your repository opens cleanly in an Incognito browser window before submitting the link.

2. Skipping the README and Run Instructions
Working code without setup instructions forces reviewers to guess how to run your project.

3. Pushing node_modules or Secret .env Files
Add a proper .gitignore from day one. Leaked secrets should be rotated immediately.

4. Copying Tutorial Code Without Understanding It
Interviewers will ask why you chose a data structure, route, or validation rule. Always tweak at least one feature and explain it in your own words.

5. Stopping After Phase 1
Completing all 3 phases—from setup through validation, testing, and deployment—is what turns a basic starter into a portfolio-worthy project.`,
  },
  {
    title: 'How QR & Barcode Certificate Verification Protects Your Credential',
    slug: 'how-qr-barcode-certificate-verification-works',
    metaDescription:
      'See how unique Qorvexa serial IDs (QRX-YYYY-XXXXXX), Code128 barcodes, and QR codes let recruiters verify certificates instantly.',
    author: 'Qorvexa Team',
    content: `PDF certificates are easy to edit—which is why recruiters increasingly look for verifiable digital credentials instead of plain static images.

How Qorvexa Verification Works:
- Unique Serial Number: Every issued certificate receives a unique ID such as QRX-2027-000001.
- Embedded QR Code: Scanning the QR with any phone camera opens the public verification page directly.
- Code128 Barcode: Encodes the serial ID for quick structured lookup.
- Privacy-First Display: The public Verify page confirms the student name, internship track, dates, and Valid/Revoked status—without ever exposing private emails or phone numbers.

Add your verification link right next to your GitHub portfolio on LinkedIn and your resume so employers can verify your achievement in one click.`,
  },
  {
    title: 'Python & Data Science Internship Projects That Actually Impress Recruiters',
    slug: 'python-data-science-internship-projects-recruiters',
    metaDescription:
      'Discover practical Python and Data Science project ideas—EDA dashboards, price predictors, and API pipelines—that stand out on resumes.',
    author: 'Qorvexa Team',
    content: `Generic Titanic or Iris notebooks rarely stand out anymore. Hiring teams prefer compact, end-to-end Python projects that solve a recognizable problem.

1. Clean Real-World Data First
Show how you handle missing values, duplicate rows, inconsistent date formats, and outlier checks using Pandas—not just pre-cleaned CSVs.

2. Build a Clear Visual Story
Use Matplotlib or Seaborn charts with proper titles, axis labels, and a 3-bullet takeaway under each chart explaining what the numbers actually mean.

3. Package Your Code Like a Developer
Split logic into readable modules, pin dependencies inside requirements.txt, and add basic pytest unit checks for key data-cleaning functions.

4. Share Results Publicly
Push the complete notebook/scripts, sample screenshots, and run instructions to GitHub so anyone reviewing your internship certificate can inspect your actual engineering work in seconds.`,
  },
  {
    title: 'Cyber Security & Cloud Basics Every CS Student Should Practice',
    slug: 'cyber-security-cloud-basics-cs-students',
    metaDescription:
      'Essential security and cloud habits for students: .env secrets, HTTPS, rate limiting, password hashing, CORS, and clean deployments.',
    author: 'Qorvexa Team',
    content: `Security isn't only for dedicated security engineers—every web, mobile, and backend developer needs core defensive habits from day one.

1. Never Hardcode Secrets
Store API keys, database URIs, and JWT secrets inside environment variables (.env), keep .env in .gitignore, and rotate any credential that is ever accidentally pasted or committed.

2. Hash Passwords Properly
Always store one-way password hashes using bcrypt or Argon2—never plain text or reversible encryption.

3. Protect APIs Against Abuse
Add server-side input validation (e.g., Zod), strict CORS allow-lists, CSRF protection for cookie sessions, and rate limiting on login, OTP, and contact endpoints.

4. Deploy Over HTTPS
Use trusted managed platforms with automatic TLS certificates, secure cookies, and separate development and production databases so student experiments never touch real production records.`,
  },
];

async function seedBlogs() {
  await connectDB();
  let inserted = 0;
  for (const post of BLOG_POSTS) {
    const exists = await BlogPost.findOne({ slug: post.slug });
    if (!exists) {
      await BlogPost.create({
        ...post,
        isPublished: true,
        publishedAt: new Date(),
      });
      inserted += 1;
    }
  }
  const total = await BlogPost.countDocuments({ isPublished: true });
  console.log(`Blog seed complete: ${inserted} new posts added (${total} published total).`);
  process.exit(0);
}

if (require.main === module) {
  seedBlogs().catch((err) => {
    console.error('Blog seed failed:', err);
    process.exit(1);
  });
}

module.exports = { BLOG_POSTS };
