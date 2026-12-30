const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const env = require('../config/env');
const Admin = require('../models/Admin');
const Settings = require('../models/Settings');
const Internship = require('../models/Internship');
const { EXTRA_INTERNSHIPS } = require('../data/extraInternships');

function slugify(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const CATALOG = [
  // Single-Subject Core Tracks
  ['C Programming', 'C/DSA', 'Beginner'],
  ['Python Programming', 'Python', 'Beginner'],
  ['Java Programming', 'Java', 'Beginner'],
  ['C++ Programming', 'C/DSA', 'Beginner'],
  ['JavaScript', 'Web Dev', 'Beginner'],
  ['HTML & CSS', 'Web Dev', 'Beginner'],
  ['React JS', 'Web Dev', 'Intermediate'],
  ['Node.js', 'Web Dev', 'Intermediate'],
  ['SQL & Databases', 'Data Science', 'Beginner'],

  // Web Dev (5)
  ['Full-Stack Next.js & Express SaaS', 'Web Dev', 'Intermediate'],
  ['React TypeScript Component System', 'Web Dev', 'Beginner'],
  ['Node.js REST API & MongoDB Architecture', 'Web Dev', 'Intermediate'],
  ['E-Commerce Storefront with Cart & Checkout', 'Web Dev', 'Intermediate'],
  ['Real-Time Collaborative Board with WebSockets', 'Web Dev', 'Advanced'],

  // Python (5)
  ['Python Automation & CLI Tooling', 'Python', 'Beginner'],
  ['FastAPI Microservices & PostgreSQL', 'Python', 'Intermediate'],
  ['Django Multi-Tenant Web Application', 'Python', 'Intermediate'],
  ['Web Scraping & ETL Data Pipeline', 'Python', 'Beginner'],
  ['Async Python Task Queue & Scheduler', 'Python', 'Advanced'],

  // Java (4)
  ['Spring Boot RESTful Microservices', 'Java', 'Intermediate'],
  ['Java Core & Multithreading Engine', 'Java', 'Beginner'],
  ['Enterprise Inventory System with Spring Data JPA', 'Java', 'Intermediate'],
  ['Java Banking Ledger & Transaction Service', 'Java', 'Advanced'],

  // C/DSA (4)
  ['Data Structures & Algorithms Library in C++', 'C/DSA', 'Beginner'],
  ['Graph & Shortest-Path Routing Engine in C', 'C/DSA', 'Intermediate'],
  ['Memory Allocator & Custom Shell in C', 'C/DSA', 'Advanced'],
  ['Competitive Programming Problem Solver Suite', 'C/DSA', 'Intermediate'],

  // Data Science (5)
  ['Exploratory Data Analysis & Visualization', 'Data Science', 'Beginner'],
  ['Customer Churn Analytics & Dashboard', 'Data Science', 'Intermediate'],
  ['SQL & Pandas Business Intelligence Pipeline', 'Data Science', 'Beginner'],
  ['Time-Series Sales Forecasting', 'Data Science', 'Intermediate'],
  ['A/B Testing & Statistical Experimentation', 'Data Science', 'Advanced'],

  // ML (5)
  ['Scikit-Learn Predictive Modeling Suite', 'ML', 'Beginner'],
  ['NLP Sentiment & Text Classification Engine', 'ML', 'Intermediate'],
  ['Computer Vision Object Detection with PyTorch', 'ML', 'Advanced'],
  ['Recommendation System with Collaborative Filtering', 'ML', 'Intermediate'],
  ['End-to-End MLOps Model Serving API', 'ML', 'Advanced'],

  // Flutter (4)
  ['Cross-Platform Expense Tracker in Flutter', 'Flutter', 'Beginner'],
  ['Flutter Offline-First Notes & Sync App', 'Flutter', 'Intermediate'],
  ['E-Learning Mobile App with Flutter & REST API', 'Flutter', 'Intermediate'],
  ['Real-Time Chat App with Flutter & State Management', 'Flutter', 'Advanced'],

  // Android (4)
  ['Kotlin Jetpack Compose Habit Tracker', 'Android', 'Beginner'],
  ['Android Room Database & Offline Sync App', 'Android', 'Intermediate'],
  ['News & Media Reader with Retrofit & Coroutines', 'Android', 'Intermediate'],
  ['Location-Aware Delivery Tracker in Kotlin', 'Android', 'Advanced'],

  // AWS/Cloud (5)
  ['Serverless REST API with AWS Lambda & DynamoDB', 'AWS/Cloud', 'Intermediate'],
  ['Docker & Kubernetes Container Orchestration', 'AWS/Cloud', 'Intermediate'],
  ['CI/CD Pipeline with GitHub Actions & Cloud Deploy', 'AWS/Cloud', 'Beginner'],
  ['Infrastructure as Code with Terraform on AWS', 'AWS/Cloud', 'Advanced'],
  ['Static & Media Hosting with S3 & CloudFront', 'AWS/Cloud', 'Beginner'],

  // Cyber Security (5)
  ['OWASP Top 10 Vulnerability Scanner', 'Cyber Security', 'Intermediate'],
  ['JWT & OAuth2 Security Audit Lab', 'Cyber Security', 'Intermediate'],
  ['Network Packet Analyzer & Port Monitor', 'Cyber Security', 'Beginner'],
  ['Password Strength & Hashing Benchmark Tool', 'Cyber Security', 'Beginner'],
  ['Log Forensics & Intrusion Detection Script', 'Cyber Security', 'Advanced'],

  // UI/UX (4)
  ['SaaS Dashboard Design System & Prototype', 'UI/UX', 'Beginner'],
  ['Mobile Fintech Onboarding Flow Redesign', 'UI/UX', 'Intermediate'],
  ['Accessible E-Commerce Checkout UX Study', 'UI/UX', 'Intermediate'],
  ['Design Tokens & Component Documentation', 'UI/UX', 'Beginner'],

  // Digital Marketing (4)
  ['Technical SEO Audit & Content Strategy', 'Digital Marketing', 'Beginner'],
  ['Performance Ad Funnel & Landing Page Optimization', 'Digital Marketing', 'Intermediate'],
  ['Email Lifecycle & Retention Campaign Plan', 'Digital Marketing', 'Beginner'],
  ['Analytics Attribution & Conversion Tracking', 'Digital Marketing', 'Intermediate'],
];

const PHASE_VIDEOS = {
  'Web Dev': [
    { hindi: 'https://www.youtube.com/watch?v=-mJFZp84TIY', english: 'https://www.youtube.com/watch?v=Oe421EPjeBE' },
    { hindi: 'https://www.youtube.com/watch?v=RGKi6LSPDLU', english: 'https://www.youtube.com/watch?v=R8_veQiYBjI' },
    { hindi: 'https://www.youtube.com/watch?v=Y0aKw5AfUj8', english: 'https://www.youtube.com/watch?v=pTFZFxd4hOI' },
  ],
  Python: [
    { hindi: 'https://www.youtube.com/watch?v=qHJjMvHLJdg', english: 'https://www.youtube.com/watch?v=rfscVS0vtbw' },
    { hindi: 'https://www.youtube.com/watch?v=UrsmFxEIp5k', english: 'https://www.youtube.com/watch?v=CMEWVn1uZpQ' },
    { hindi: 'https://www.youtube.com/watch?v=Y0aKw5AfUj8', english: 'https://www.youtube.com/watch?v=hDKCxebp88A' },
  ],
  Java: [
    { hindi: 'https://www.youtube.com/watch?v=yRpLlJmRo2w', english: 'https://www.youtube.com/watch?v=A74TOX803D0' },
    { hindi: 'https://www.youtube.com/watch?v=UmnCZ7-9yDY', english: 'https://www.youtube.com/watch?v=Oe421EPjeBE' },
    { hindi: 'https://www.youtube.com/watch?v=ntLJmHOJ0ME', english: 'https://www.youtube.com/watch?v=pTFZFxd4hOI' },
  ],
  'C/DSA': [
    { hindi: 'https://www.youtube.com/watch?v=aZb0iu4uGwA', english: 'https://www.youtube.com/watch?v=vLnPwxZdW4Y' },
    { hindi: 'https://www.youtube.com/watch?v=yRpLlJmRo2w', english: 'https://www.youtube.com/watch?v=A74TOX803D0' },
    { hindi: 'https://www.youtube.com/watch?v=ntLJmHOJ0ME', english: 'https://www.youtube.com/watch?v=rfscVS0vtbw' },
  ],
  'Data Science': [
    { hindi: 'https://www.youtube.com/watch?v=UrsmFxEIp5k', english: 'https://www.youtube.com/watch?v=rfscVS0vtbw' },
    { hindi: 'https://www.youtube.com/watch?v=qHJjMvHLJdg', english: 'https://www.youtube.com/watch?v=CMEWVn1uZpQ' },
    { hindi: 'https://www.youtube.com/watch?v=Y0aKw5AfUj8', english: 'https://www.youtube.com/watch?v=hDKCxebp88A' },
  ],
  ML: [
    { hindi: 'https://www.youtube.com/watch?v=UrsmFxEIp5k', english: 'https://www.youtube.com/watch?v=CMEWVn1uZpQ' },
    { hindi: 'https://www.youtube.com/watch?v=qHJjMvHLJdg', english: 'https://www.youtube.com/watch?v=hDKCxebp88A' },
    { hindi: 'https://www.youtube.com/watch?v=Y0aKw5AfUj8', english: 'https://www.youtube.com/watch?v=pTFZFxd4hOI' },
  ],
  Flutter: [
    { hindi: 'https://www.youtube.com/watch?v=56xvk6OHTpM', english: 'https://www.youtube.com/watch?v=VPvVD8t02U8' },
    { hindi: 'https://www.youtube.com/watch?v=-mJFZp84TIY', english: 'https://www.youtube.com/watch?v=Oe421EPjeBE' },
    { hindi: 'https://www.youtube.com/watch?v=RGKi6LSPDLU', english: 'https://www.youtube.com/watch?v=c9Wg6Cb_YlU' },
  ],
  Android: [
    { hindi: 'https://www.youtube.com/watch?v=56xvk6OHTpM', english: 'https://www.youtube.com/watch?v=VPvVD8t02U8' },
    { hindi: 'https://www.youtube.com/watch?v=UmnCZ7-9yDY', english: 'https://www.youtube.com/watch?v=A74TOX803D0' },
    { hindi: 'https://www.youtube.com/watch?v=ntLJmHOJ0ME', english: 'https://www.youtube.com/watch?v=c9Wg6Cb_YlU' },
  ],
  'AWS/Cloud': [
    { hindi: 'https://www.youtube.com/watch?v=Y0aKw5AfUj8', english: 'https://www.youtube.com/watch?v=WMT6-pnOD8Q' },
    { hindi: 'https://www.youtube.com/watch?v=RGKi6LSPDLU', english: 'https://www.youtube.com/watch?v=R8_veQiYBjI' },
    { hindi: 'https://www.youtube.com/watch?v=UrsmFxEIp5k', english: 'https://www.youtube.com/watch?v=pTFZFxd4hOI' },
  ],
  'Cyber Security': [
    { hindi: 'https://www.youtube.com/watch?v=D1D6V0v-jTQ', english: 'https://www.youtube.com/watch?v=EKdZutMkmTE' },
    { hindi: 'https://www.youtube.com/watch?v=Y0aKw5AfUj8', english: 'https://www.youtube.com/watch?v=R8_veQiYBjI' },
    { hindi: 'https://www.youtube.com/watch?v=UrsmFxEIp5k', english: 'https://www.youtube.com/watch?v=pTFZFxd4hOI' },
  ],
  'UI/UX': [
    { hindi: 'https://www.youtube.com/watch?v=7DnypQA1SK8', english: 'https://www.youtube.com/watch?v=c9Wg6Cb_YlU' },
    { hindi: 'https://www.youtube.com/watch?v=RGKi6LSPDLU', english: 'https://www.youtube.com/watch?v=2S0RtvdLiJg' },
    { hindi: 'https://www.youtube.com/watch?v=-mJFZp84TIY', english: 'https://www.youtube.com/watch?v=Oe421EPjeBE' },
  ],
  'Digital Marketing': [
    { hindi: 'https://www.youtube.com/watch?v=3_HSEAvEf2Q', english: 'https://www.youtube.com/watch?v=2S0RtvdLiJg' },
    { hindi: 'https://www.youtube.com/watch?v=7DnypQA1SK8', english: 'https://www.youtube.com/watch?v=c9Wg6Cb_YlU' },
    { hindi: 'https://www.youtube.com/watch?v=RGKi6LSPDLU', english: 'https://www.youtube.com/watch?v=WMT6-pnOD8Q' },
  ],
};

function buildPhases(title, category) {
  const list = PHASE_VIDEOS[category] || [{ hindi: '', english: '' }];
  const v1 = list[0] || { hindi: '', english: '' };
  const v2 = list[1] || v1;
  const v3 = list[2] || v1;
  return [
    {
      phaseNumber: 1,
      title: `Foundation & Architecture Setup (${title})`,
      question: `Q1: How do you initialize the core architecture and foundational modules for "${title}" (${category})? Answer by building the starter project in a public GitHub repo with a clean folder structure and README.`,
      taskDescription: `Set up the project repository, define the core architecture for "${title}" in ${category}, implement the foundational modules, and document setup instructions in README.md.`,
      deliverables: 'Public GitHub repository with clean commit history and README.md.',
      youtubeUrlHindi: v1.hindi,
      youtubeUrlEnglish: v1.english,
    },
    {
      phaseNumber: 2,
      title: `Core Feature Implementation & Validation`,
      question: `Q2: How do you implement the primary functional workflows, data validation, and edge-case handling for "${title}"? Answer by committing the working features and checks to your GitHub repo.`,
      taskDescription: `Build the primary functional workflows, data persistence/processing, and server-side or unit validation for "${title}". Include error handling and edge-case checks.`,
      deliverables: 'Updated GitHub repository with working core features.',
      youtubeUrlHindi: v2.hindi,
      youtubeUrlEnglish: v2.english,
    },
    {
      phaseNumber: 3,
      title: `Testing, Optimization & Final Deployment`,
      question: `Q3: How do you test, optimize, and prepare "${title}" for production deployment? Answer by pushing your final polished codebase, .env.example, and run guide to GitHub.`,
      taskDescription: `Add automated tests or verification scripts, optimize performance and security for "${title}", and prepare a complete end-to-end project.`,
      deliverables: 'Final GitHub release/branch with tests and documentation.',
      youtubeUrlHindi: v3.hindi,
      youtubeUrlEnglish: v3.english,
    },
  ];
}

async function seed() {
  await connectDB();

  // 1. Seed single Main Admin account from .env (sync if .env changed; never touches Co-Admin)
  if (!env.adminPassword) {
    throw new Error('ADMIN_PASSWORD must be set in .env before running seed.');
  }
  const passwordHash = await bcrypt.hash(env.adminPassword, 12);
  const existingAdmin =
    (await Admin.findOne({ role: 'main' })) || (await Admin.findOne({ userId: env.adminUserId }));
  if (!existingAdmin) {
    await Admin.create({
      userId: env.adminUserId,
      name: env.adminName,
      role: 'main',
      email: env.adminEmail || '',
      passwordHash,
    });
    console.log('Seeded single main admin account:', env.adminUserId);
  } else {
    const passwordChanged = !(await bcrypt.compare(env.adminPassword, existingAdmin.passwordHash));
    existingAdmin.userId = env.adminUserId;
    existingAdmin.name = env.adminName;
    existingAdmin.role = 'main';
    if (env.adminEmail && !existingAdmin.email) {
      existingAdmin.email = env.adminEmail;
    }
    if (passwordChanged) {
      existingAdmin.passwordHash = passwordHash;
      existingAdmin.tokenVersion = (existingAdmin.tokenVersion || 0) + 1;
    }
    await existingAdmin.save();
    await Admin.syncIndexes();
    console.log('Synced single admin account:', env.adminUserId);
  }

  // 2. Seed global settings
  const existingSettings = await Settings.findById('global');
  if (!existingSettings) {
    await Settings.create({
      _id: 'global',
      upiId: env.defaultUpiId,
      feeInr: env.defaultFeeInr,
      contactEmail: env.defaultContactEmail,
      manualReview: false,
      showComplimentaryPublicly: false,
      accreditationText: '',
    });
    console.log('Seeded default global settings.');
  }

  // 3. Seed 230+ internships across 12 categories (every track has 3 phases with videos & questions)
  const FULL_CATALOG = [...CATALOG, ...EXTRA_INTERNSHIPS];
  let inserted = 0;
  for (const [title, category, level] of FULL_CATALOG) {
    const slug = slugify(title);
    const exists = await Internship.findOne({ slug });
    if (!exists) {
      await Internship.create({
        title,
        slug,
        category,
        level,
        duration: level === 'Advanced' ? '6 Weeks' : '4 Weeks',
        description:
          'Hands-on 3-phase project internship in ' +
          category +
          ': ' +
          title +
          '. Complete all 3 real-world project milestones with GitHub repositories.',
        phases: buildPhases(title, category),
        isActive: true,
      });
      inserted += 1;
    }
  }

  const totalInternships = await Internship.countDocuments();
  console.log('Seed complete:', inserted, 'new internships added (' + totalInternships + ' total).');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
