/**
 * Everything the site says lives here. Edit freely — components only render it.
 * Git numbers (commits, repos, streaks…) are live: they come from signal.json and refresh
 * on their own (src/lib/signal.js, scripts/publish-stats.mjs), so they aren't typed here.
 */

export const PROFILE = {
  name: 'Manisha Rai',
  first: 'Manisha',
  last: 'Rai',
  role: 'Full-stack engineer',
  title: 'Junior Software Developer',
  company: 'Sheeraj Codeworks',
  email: 'manisharai.dev@gmail.com',
  github: 'https://github.com/manisharai01',
  githubHandle: 'manisharai01',
  linkedin: 'https://www.linkedin.com/in/manisha-rai-dev/',
  linkedinHandle: 'manisha-rai-dev',
  location: 'Gurugram, India',
  status: 'Open to new roles',
  tagline: 'From the socket to the screen.',
  lede: 'Full-stack engineer building real-time systems, mobile apps and the backends underneath them.',
}

const fmt = (n) => n.toLocaleString('en-IN')
const shareOf = (s, lang) => `${Math.round((s.langs.find((l) => l.name === lang)?.share ?? 0) * 100)}%`

/**
 * The tape under the hero. `s` is the live git stats (useSignal()).
 * Counts that git can't give are typed here with the month they were taken: update both together.
 */
export const ticker = (s) => [
  { k: 'Commits', v: fmt(s.commits), d: 'up' },
  { k: 'PRs merged', v: '230+', d: 'up', asOf: 'Nov 2026' },
  { k: 'Repositories', v: String(s.repos) },
  { k: 'Endpoints in one API', v: '220+' },
  { k: 'Automated tests', v: '1,300+', d: 'up', asOf: 'Nov 2026' },
  { k: 'Live store apps', v: '2' },
  { k: 'Active days', v: String(s.activeDays) },
  { k: 'Peak hour', v: `${String(s.peakHour).padStart(2, '0')}:00 IST` },
  { k: 'Best streak', v: `${s.bestStreak} days` },
  { k: 'Status', v: 'Open to work', live: true },
]

/* ------------------------------------------------------------------ */
/*  Manifesto — `chip` tokens render tiny live visuals inside the text  */
/* ------------------------------------------------------------------ */
export const MANIFESTO = [
  "I'm Manisha — a full-stack engineer drawn to the hard,",
  { chip: 'live', say: 'live' }, // `say` = what screen readers hear in place of the chip
  'parts of software: five judges’ marks landing on one leaderboard',
  { chip: 'score' },
  'a bill paid in two taps',
  { chip: 'pay' },
  'a ferry ticket that can’t be scanned twice.',
  { chip: 'qr' },
  'I start projects from an empty repo and stay until they’re',
  { em: 'boringly reliable.' },
]

export const FACTS = [
  { k: 'Now', v: 'Junior Software Developer at Sheeraj Codeworks — fintech, sports-tech and travel products, from the database to the app store.' },
  { k: 'Based', v: 'Gurugram, India · IST (UTC+5:30) · open to remote' },
  { k: 'Studied', v: 'B.Tech, Computer Science (Data Science) — MDU Rohtak, 2022–26 · CGPA 8.3' },
  { k: 'Obsessed with', v: 'Real-time systems, race conditions, offline-first apps and running AI on a laptop GPU.' },
  { k: 'Off the clock', v: 'Writing poetry, scripting psychology explainers, and building tools I wish existed.' },
]

/* ------------------------------------------------------------------ */
/*  Work — live first, never launched last (tests/order.test.mjs)      */
/*  shots: real screens with made-up data, the first ones on the card. */
/*  `img` is a file in src/assets/shots (sizes: see Shots.jsx),        */
/*  `say` is what it shows, for the enlarged view and screen readers,  */
/*  `start` where a phone begins in a wide one (0 left, 1 right).      */
/* ------------------------------------------------------------------ */
export const WORK = [
  {
    id: 'equiebook',
    name: 'EquiEbook',
    kicker: 'Equestrian competitions, scored live',
    years: '2025 — 26',
    status: 'Live on both stores',
    role: 'Started the backend & admin from an empty repo; built dressage scoring in the API, the judge console and the app',
    headline: 'Five judges. One leaderboard. No lag.',
    summary:
      'Clubs publish competitions, riders enter with their horses, officials score from a web console and results stream to every phone in real time. I bootstrapped the NestJS backend and the React admin, then built multi-judge FEI dressage scoring end to end in about four weeks.',
    highlights: [
      'Dressage scoring over Socket.IO: every judge’s marks become one average on a live leaderboard, with each judge’s full history kept in PostgreSQL and Redis.',
      'FEI dressage catalogue — 12 tests from Training Level to Grand Prix with coefficients, collective marks, error deductions and tie-breaks — plus Freestyle, Para and Young Horse.',
      'Judge console with SPLIT and presiding-judge modes, plus the app’s live dressage scoring screen, which I created.',
      'Club side of the app: onboarding, the class and course builders, and the identity checks a club passes before it can be paid.',
    ],
    metrics: [
      { v: '12', k: 'FEI tests encoded' },
      { v: '1–7', k: 'judges per class' },
      { v: '60', k: 'scoring & perf tests' },
      { v: '~4 wks', k: 'idea → live scoring' },
    ],
    stack: ['React Native', 'NestJS', 'Prisma', 'PostgreSQL', 'Redis', 'Socket.IO', 'React', 'Ant Design', 'Razorpay'],
    links: [
      { label: 'App Store', href: 'https://apps.apple.com/us/app/equiebook/id6759237974' },
      { label: 'Google Play', href: 'https://play.google.com/store/apps/details?id=com.equiebook' },
      { label: 'Website', href: 'https://www.equiebook.com/' },
    ],
    accent: '#d4ff3f',
    tint: '#10140a',
    shots: [
      { img: 'equiebook-live', say: 'The arena’s big screen during a round: the clock, the faults and who rides next' },
      { img: 'equiebook-judge', phone: true, say: 'The judge’s console: a mark for every movement, added up as the rider goes' },
      { img: 'equiebook-rider', phone: true, say: 'The rider’s app: competitions taking entries, by date, venue and discipline' },
      { img: 'equiebook-results', say: 'The podium, and every rider’s result below it' },
    ],
  },
  {
    id: 'tfm',
    name: 'The Fat Money',
    kicker: 'AI-assisted personal finance for India',
    years: '2025 — 26',
    status: 'Live on both stores',
    role: 'Main developer of bill payments and the help desk, plus screens and features in trading and loans',
    headline: 'Feature modules for a fintech app that’s live on both stores.',
    summary:
      'TFM builds your financial picture from bank SMS, email alerts and statements. In its Flutter app I was the main developer of bill payments — finished, not launched yet — built most of the help desk, and added to trading and loans with the team.',
    highlights: [
      'Bill payments, where 190 of the 257 commits are mine: BBPS bills in 7 categories, prepaid & postpaid recharge with operator detection, credit-card bills, server-driven biller forms.',
      'Two-step Razorpay flow — record, pay, then fulfil — so money never moves without a transaction on file.',
      'Trading, built with the team: my part was stock search, watchlist and single-stock screens, and the performance widget with day and 52-week ranges.',
      'Started the app’s light/dark theme system, a ThemeExtension across 138 files, and set up its staging and production versions with separate Firebase projects and a release guard.',
    ],
    metrics: [
      { v: '447', k: 'commits' },
      { v: '190', k: 'of 257 bill-pay commits' },
      { v: '7', k: 'bill categories' },
      { v: '138', k: 'files re-themed' },
    ],
    stack: ['Flutter', 'Dart', 'GetX', 'Dio', 'Socket.IO', 'Firebase', 'Razorpay', 'Syncfusion'],
    links: [
      { label: 'App Store', href: 'https://apps.apple.com/in/app/the-fat-money/id6741164147' },
      { label: 'Google Play', href: 'https://play.google.com/store/apps/details?id=com.thefatmoney' },
      { label: 'Website', href: 'https://www.thefatmoney.com' },
    ],
    accent: '#ffb547',
    tint: '#16110a',
    shots: [
      { img: 'tfm-stock', phone: true, say: 'A stock’s page: performance with day and 52-week ranges, buy and sell' },
      { img: 'tfm-bills', phone: true, say: 'Bill payments: every category, and what is due' },
      { img: 'tfm-pay', phone: true, say: 'A bill’s details, checked before anything is paid' },
    ],
  },
  {
    id: 'gamification',
    name: 'Gamification Engine',
    kicker: 'Points, streaks & levels for The Fat Money',
    years: '2026',
    status: 'Sole author',
    role: 'Wrote the entire backend, wired it into the app, built the admin controls',
    headline: 'Turning good money habits into a game people keep playing.',
    summary:
      'A ~3,300-line engine that rewards daily check-ins, categorising transactions and sticking to budgets — with streaks, freeze cards, six levels and leaderboards. Every slab, multiplier and level is tunable from an admin console I also built.',
    highlights: [
      '~27 documented endpoints: points, streaks with freeze cards, badges at 10 / 30 / 90 / 180 / 365 days, celebration queues.',
      'Six levels from “Ledger Rookie” to “Capital Imperium”, each with its own profile frame.',
      'Weekly, monthly and all-time leaderboards with tie-breaks and “my rank”; scheduled period resets.',
      'Budget-compliance rewards deduplicated per category per month, so nobody can farm points.',
    ],
    metrics: [
      { v: '~27', k: 'endpoints' },
      { v: '6', k: 'levels' },
      { v: '5', k: 'streak badges' },
      { v: '3', k: 'leaderboards' },
    ],
    stack: ['Node.js', 'TypeScript', 'Express', 'MongoDB', 'Zod', 'OpenAPI', 'Flutter', 'React'],
    links: [
      { label: 'In the app — Google Play', href: 'https://play.google.com/store/apps/details?id=com.thefatmoney' },
      { label: 'App Store', href: 'https://apps.apple.com/in/app/the-fat-money/id6741164147' },
    ],
    accent: '#ff7ab6',
    tint: '#170b11',
    shots: [
      { img: 'gamification-config', say: 'The admin console: every slab, multiplier and level can be changed here' },
      { img: 'gamification-board', phone: true, say: 'The leaderboard, with your own rank and level' },
      { img: 'gamification-rewards', phone: true, say: 'The levels and their badges, from Ledger Rookie up' },
      { img: 'gamification-streaks', phone: true, say: 'A streak, day by day' },
    ],
  },
  {
    id: 'health',
    name: 'Fleet Health Monitor',
    kicker: 'Observability for a microservice fleet',
    years: '2026',
    status: 'Sole author',
    role: 'Designed, built and deployed solo — plus the live dashboard and the release pipelines',
    headline: 'A heartbeat for every microservice.',
    summary:
      'A new service that polls the TFM fleet every 30 seconds, scores each service 0–100 and pushes status changes over WebSockets to a live admin dashboard — with a drop-in middleware that gives any service p50 / p95 / p99 latency.',
    highlights: [
      'Weighted health score — availability 35%, error rate 25%, p95 latency 20%, CPU & memory 10%, dependencies 10% — mapped to UP / DEGRADED / DOWN.',
      'Live dashboard over WebSocket with a polling fallback, alerts and per-service history.',
      'Cold-start-aware timeouts and session affinity, tuned for Cloud Run.',
      'Wrote the staging → production Cloud Run pipelines for six services.',
    ],
    metrics: [
      { v: '30 s', k: 'poll interval' },
      { v: '5', k: 'weighted signals' },
      { v: 'p99', k: 'latency tracked' },
      { v: '6', k: 'services with my pipelines' },
    ],
    stack: ['Node.js', 'TypeScript', 'WebSocket', 'node-cron', 'Docker', 'Cloud Run', 'GitHub Actions', 'React'],
    accent: '#8ecfff',
    tint: '#0a1018',
    shots: [{ img: 'health-monitor', say: 'The live dashboard: services sorted by health, each with its score and latency, and the open alerts' }],
  },
  {
    id: 'islands',
    name: 'Andaman Tourism Platform',
    kicker: 'Ticketing, ferries & gates for an island chain',
    years: '2026',
    status: 'Full build — not launched',
    role: 'Backend lead — wrote 145 of 152 commits on the API, founded the production backend',
    headline: 'Tickets, ferries and gate scans for 19 islands — on one backbone.',
    summary:
      'A complete tourism platform: a traveller app, an operator portal and gate scanners for museums, water sports, ferries and boat rides across the Andaman & Nicobar Islands. I wrote nearly the entire NestJS API and founded the production backend. It never launched, but it was complete, tested and demo-ready.',
    highlights: [
      'Marine-operations engine: 19 islands, 34 crossings, per-jetty daily boat rosters with auto-generation, turnaround checks and all-or-nothing Excel import.',
      'Race-safe ticketing — HMAC-signed QR passes, single-statement gate admission so two scanners can never admit one ticket, Postgres advisory locks against touting.',
      'Google & Apple Wallet passes with hand-rolled RS256 signing, plus native Kotlin and Swift modules in the app.',
      'Production identity: passkeys, TOTP step-up, KMS-signed JWKS, field-level encryption for India’s DPDP Act and a broker-less outbox on LISTEN/NOTIFY.',
    ],
    metrics: [
      { v: '220+', k: 'API endpoints' },
      { v: '43', k: 'data models' },
      { v: '835+', k: 'test cases' },
      { v: '53/55', k: 'migrations by me' },
    ],
    stack: ['NestJS', 'Prisma', 'PostgreSQL', 'React Native', 'React', 'Fastify', 'GCP KMS', 'Docker', 'GitHub Actions'],
    accent: '#5ee0d0',
    tint: '#0a1615',
    shots: [
      { img: 'islands-roster', say: 'The control room’s ferry roster: every jetty, boat and crossing of the day' },
      { img: 'islands-home', phone: true, say: 'The traveller app: plan the days, then book rides, water sports and tickets' },
      { img: 'islands-ticket', phone: true, say: 'A ticket with its signed QR code, ready for the gate' },
      { img: 'islands-ferry', phone: true, say: 'Choosing a crossing: departure times, boats and seats left' },
      { img: 'islands-dashboard', say: 'The admin dashboard: this month’s bookings, and what is waiting for an answer' },
      { img: 'islands-bookings', say: 'Group bookings, each one approved or declined by the desk' },
    ],
  },
]

/** Problems worth a story: each one can be checked in the project's code. Live work first. */
export const HARD = [
  {
    of: 'EquiEbook',
    title: 'Every mark has to survive.',
    problem: 'Up to seven judges mark the same ride at once. If a tablet reloads or a cache empties halfway through, no mark may be lost.',
    did: 'Each mark is saved to PostgreSQL as it’s given, and copied to Redis for speed. Reads try Redis first and rebuild it from the database when it’s empty.',
    result: 'The cache can vanish mid-ride and the scores are still there.',
  },
  {
    of: 'Fleet Health Monitor',
    title: 'One slow reply isn’t an outage.',
    problem: 'Checking every service every 30 seconds means some checks fail by chance. Alarms that cry wolf soon get ignored.',
    did: 'One failed check only marks a service as degraded. It counts as down after two in a row, and how many it takes is a setting.',
    result: 'A single hiccup shows on the dashboard without being called an outage.',
  },
  {
    of: 'Andaman Tourism Platform',
    title: 'Two scanners, one ticket.',
    problem: 'Two gate staff scan the same code in the same second. If each scanner checks first and writes after, both see an unused ticket and let someone in.',
    did: 'Check and write are one database update: mark the ticket as used only while it’s still unused. PostgreSQL puts the two scans in order.',
    result: 'One scan wins. The other changes nothing, and that scanner says when the ticket was used.',
  },
]

/** status: 'live' | 'internal' | 'unlaunched'  ·  href: where the live thing can be seen */
export const ALSO = [
  {
    name: 'TFM AI',
    what: 'Guardrails for The Fat Money’s multilingual LangGraph + Gemini assistant: off-topic routing, prompt hardening, auth and health checks.',
    stack: 'LangGraph · Gemini · Node',
    year: '2026',
    status: 'live',
    href: 'https://www.thefatmoney.com',
    linkLabel: 'thefatmoney.com',
    shots: [{ img: 'tfm-ai', phone: true, say: 'The assistant answers a question about this month’s spending' }],
  },
  {
    name: 'The Fat Money website',
    what: 'The app’s website, built with the team. My part: landing sections with GSAP scroll effects, reCAPTCHA on the contact form, and formatting tools in the blog editor.',
    stack: 'Tailwind v4 · GSAP · Express',
    year: '2025 — 26',
    status: 'live',
    href: 'https://www.thefatmoney.com',
    linkLabel: 'thefatmoney.com',
    shots: [{ img: 'tfm-web', say: 'The website’s landing page' }],
  },
  {
    name: 'Sheeraj Codeworks site',
    what: 'The company website. I reworked its header and footer on every page, and added the newsletter and reCAPTCHA on its forms.',
    stack: 'Tailwind v4 · Vanilla JS',
    year: '2025 — 26',
    status: 'live',
    href: 'https://www.sheerajcodeworks.com/',
    linkLabel: 'sheerajcodeworks.com',
    shots: [{ img: 'scw-site', say: 'The company website’s home page' }],
  },
  {
    name: 'Jira lead pipeline',
    what: 'I wrote the service that turns the company site’s contact and careers forms into Jira issues in the active sprint, with attachments and labels.',
    stack: 'Jira REST v3 · Agile API · Express',
    year: '2026',
    status: 'live',
    href: 'https://www.sheerajcodeworks.com/careers.html',
    linkLabel: 'careers form',
    shots: [{ img: 'careers', say: 'The careers page: every application sent here becomes a Jira issue' }],
  },
  {
    name: 'Astra Designs site',
    what: 'An interior-design studio’s website. I updated its process and commercial pages.',
    stack: 'HTML · CSS · JS',
    year: '2025',
    status: 'live',
    href: 'https://astradesignsofficial.com/',
    linkLabel: 'astradesignsofficial.com',
    shots: [{ img: 'astra', say: 'A page of the interior-design studio’s site' }],
  },
  {
    name: 'LilByte app',
    what: 'An 11-screen Expo Router companion app for a SaaS studio, wired to its website’s API.',
    stack: 'Expo Router · TypeScript',
    year: '2026',
    status: 'live',
    href: 'https://lilbyte.vercel.app',
    linkLabel: 'lilbyte.vercel.app',
    shots: [{ img: 'lilbyte', phone: true, say: 'The companion app’s home screen' }],
  },
  {
    name: 'IT asset portal',
    what: 'Inventory and approvals for the company’s IT equipment. I built its users page: admins can edit anyone, everyone else asks for approval.',
    stack: 'Express · Prisma · PostgreSQL',
    year: '2025',
    status: 'internal',
    shots: [{ img: 'it-assets', say: 'The inventory with its approvals queue' }],
  },
  {
    name: 'DEEP — Move',
    what: 'Ferries, flights, eco-bikes, heli tours & cargo in one travel module. I wrote more than half of it: about 19,000 lines in five weeks.',
    stack: 'Expo · Reanimated · Google Maps',
    year: '2026',
    status: 'unlaunched',
    shots: [{ img: 'deep', phone: true, say: 'The Move screen: rides, ferries, flights, bikes, heli tours and cargo' }],
  },
  {
    name: 'Kamangaari',
    what: 'A freelance project: a store for Rajasthani aangis. I built its clothes rail, where pieces hang on brass and you take one down to see it up close.',
    stack: 'Next.js · Prisma',
    year: '2026',
    status: 'unlaunched',
    shots: [
      { img: 'kamangaari', say: 'The clothes rail: a piece turns to face you when you point at it' },
      { img: 'kamangaari-close', say: 'A piece taken off the rail: front and back, price and sizes' },
    ],
  },
]

/* ------------------------------------------------------------------ */
/*  Journey — every role shipped as a release, oldest first.           */
/*  v: [major, minor] · at: 'YYYY-MM' start month on the commit track  */
/*  notes: [symbol, text] — '+' added · '~' improved · '→' next · '✓'  */
/* ------------------------------------------------------------------ */
export const RELEASES = [
  {
    v: [0, 0],
    code: 'init',
    at: null,
    when: '2022 — 2026',
    role: 'B.Tech, Computer Science',
    org: 'Maharshi Dayanand University · Rohtak',
    cmd: 'git init',
    notes: [
      ['+', 'Computer Science with a Data Science specialisation'],
      ['+', 'Capstone: Health Peek — a multilingual mental-health chat analyzer'],
      ['✓', 'Class of 2026 · CGPA 8.3'],
    ],
    tags: ['CGPA 8.3', 'Data Science'],
  },
  {
    v: [0, 1],
    code: 'tensor',
    at: '2024-06',
    when: 'Jun — Jul 2024',
    role: 'Data Science & ML Intern',
    org: 'YBI Foundation · Remote',
    cmd: 'git commit -m "first model"',
    notes: [
      ['+', 'Trained classification models with TensorFlow and Keras'],
      ['+', 'Prototyped and preprocessed data in Google Colab'],
    ],
    tags: ['Python', 'TensorFlow', 'Keras'],
  },
  {
    v: [0, 2],
    code: 'static',
    at: '2024-07',
    when: 'Jul — Aug 2024',
    role: 'Web Developer Intern',
    org: 'Webs Jyoti · Gurugram',
    cmd: 'git push origin gh-pages',
    notes: [
      ['+', 'Built and deployed three responsive websites'],
      ['~', 'Tuned front-end performance with lightweight design practices'],
    ],
    tags: ['HTML', 'CSS', 'JavaScript', 'Bootstrap'],
  },
  {
    v: [0, 5],
    code: 'realtime',
    at: '2025-01',
    when: 'Jan 2025 — Jun 2026',
    role: 'Developer Intern, Flutter & Full Stack',
    org: 'Sheeraj Codeworks · Gurugram',
    cmd: 'git checkout -b flutter',
    notes: [
      ['+', 'Began in IT: Microsoft 365, AWS EC2 and biometric attendance for 100+ staff'],
      ['+', 'From February 2025: The Fat Money’s Flutter app, mainly bill payments and the help desk'],
      ['+', 'Started EquiEbook’s backend and admin; built its multi-judge dressage scoring'],
      ['+', 'Sole author of TFM’s gamification engine and fleet health monitor'],
    ],
    tags: ['Flutter', 'NestJS', 'Socket.IO', 'Cloud Run', 'AWS EC2'],
  },
  {
    v: [1, 0],
    code: 'backend',
    at: '2026-07',
    when: 'Jul 2026 — Now',
    head: true,
    role: 'Junior Software Developer',
    org: 'Sheeraj Codeworks · Gurugram',
    cmd: 'git push origin main',
    notes: [
      ['✓', 'Moved up from intern to developer'],
      ['+', 'Wrote 145 of 152 commits on an island-tourism API with 220+ endpoints'],
      ['+', 'Started its production sign-in: passkeys, authenticator codes and tokens signed by Cloud KMS'],
    ],
    tags: ['NestJS', 'PostgreSQL', 'React Native', 'React', 'GCP KMS'],
  },
]

export const CERTS = ['TCS — Cybersecurity', 'Vodafone Idea — AI Design', 'YBI — Data Science & ML', 'Webs Jyoti — Web Development']

/* ------------------------------------------------------------------ */
/*  Toolbelt — `where` powers the hover cross-reference                */
/*  `s` is the live git stats, as for the tape                         */
/* ------------------------------------------------------------------ */
export const toolbelt = (s) => [
  {
    group: 'Mobile',
    items: [
      { n: 'Flutter', where: 'The Fat Money' },
      { n: 'React Native', where: 'EquiEbook · Health Peek · Andaman app' },
      { n: 'Expo', where: 'LilByte · DEEP' },
      { n: 'GetX', where: 'The Fat Money' },
      { n: 'Reanimated', where: 'DEEP · Andaman app' },
      { n: 'Kotlin', where: 'Wallet module · ScrollLess' },
      { n: 'Swift', where: 'Apple Wallet module' },
    ],
  },
  {
    group: 'Backend',
    items: [
      { n: 'NestJS', where: 'EquiEbook · Andaman API' },
      { n: 'Node.js', where: 'TFM microservices' },
      { n: 'Express', where: 'Gamification · Health monitor' },
      { n: 'Fastify', where: 'Andaman production platform' },
      { n: 'FastAPI', where: 'Health Peek · Video & Voice Studio' },
      { n: 'Zod', where: 'TFM services · contracts' },
    ],
  },
  {
    group: 'Real-time',
    items: [
      { n: 'Socket.IO', where: 'EquiEbook live scoring · TFM prices' },
      { n: 'WebSockets', where: 'Health monitor' },
      { n: 'Redis', where: 'Scoring history & standings' },
      { n: 'LISTEN/NOTIFY', where: 'Transactional outbox' },
    ],
  },
  {
    group: 'Data',
    items: [
      { n: 'PostgreSQL', where: 'EquiEbook · Andaman' },
      { n: 'Prisma', where: '55 migrations on one API' },
      { n: 'MongoDB', where: 'TFM fleet · Health Peek' },
      { n: 'SQLite', where: 'MenderBit · Video Studio' },
    ],
  },
  {
    group: 'Web',
    items: [
      { n: 'TypeScript', where: `${shareOf(s, 'TypeScript')} of the code I commit` },
      { n: 'React', where: 'Admin consoles · dashboards' },
      { n: 'Redux', where: 'TFM console' },
      { n: 'Ant Design', where: 'EquiEbook admin' },
      { n: 'Tailwind', where: 'Company sites · admin' },
      { n: 'GSAP', where: 'TFM website' },
    ],
  },
  {
    group: 'Cloud & Ops',
    items: [
      { n: 'Cloud Run', where: '6 pipelines · EquiEbook' },
      { n: 'Docker', where: 'Every service I ship' },
      { n: 'GitHub Actions', where: 'Staging → prod' },
      { n: 'Firebase', where: 'Push · flavours · hosting' },
      { n: 'GCP KMS', where: 'Signed JWKS' },
    ],
  },
  {
    group: 'Security',
    items: [
      { n: 'Passkeys', where: 'Andaman identity' },
      { n: 'TOTP', where: 'Step-up auth' },
      { n: 'JWT rotation', where: 'Hashed refresh tokens' },
      { n: 'HMAC', where: 'Signed QR tickets' },
      { n: 'Argon2', where: 'Password hashing' },
    ],
  },
  {
    group: 'AI',
    items: [
      { n: 'Ollama', where: 'MenderBit · Video Studio' },
      { n: 'LangGraph', where: 'TFM AI' },
      { n: 'Gemini', where: 'TFM AI' },
      { n: 'Whisper', where: 'Health Peek · Voice Studio' },
      { n: 'Transformers', where: 'Health Peek' },
      { n: 'ComfyUI', where: 'Video Studio' },
    ],
  },
  {
    group: 'Payments & APIs',
    items: [
      { n: 'Razorpay', where: 'TFM · EquiEbook' },
      { n: 'BBPS', where: 'TFM bill pay' },
      { n: 'Wallet passes', where: 'Google & Apple' },
      { n: 'Maps / Places', where: 'EquiEbook · DEEP' },
      { n: 'Jira API', where: 'Lead pipeline' },
    ],
  },
]

/* ------------------------------------------------------------------ */
/*  Lab — personal projects                                            */
/* ------------------------------------------------------------------ */
export const LAB = [
  {
    id: 'commits',
    name: 'CommitsTracker',
    what: 'Complete, de-duplicated reports of a developer’s GitHub work — every branch, fork and squash merge counted once.',
    stat: '163 s → 23 s after a GraphQL rewrite',
    stack: ['Python', 'asyncio', 'GraphQL', 'pandas'],
    status: 'Live',
    live: 'https://commitstracker.onrender.com/',
    shots: [
      { img: 'commits', say: 'Part of a report: a year of one developer’s commits, by day and by hour' },
      { img: 'commits-web', say: 'The web page: add accounts, pick a time range, get the report' },
    ],
  },
  {
    id: 'healthpeek',
    name: 'Health Peek',
    what: 'A multilingual mental-health chat analyzer: mood and emotion per person, red-flag detection, CBT-based suggestions and PDF reports. My B.Tech capstone.',
    stat: '20 languages + Hinglish',
    stack: ['FastAPI', 'Transformers', 'React', 'React Native', 'MongoDB'],
    status: 'Live MVP',
    href: 'https://github.com/manisharai01/health-peek',
    live: 'https://manisharai01.github.io/health-peek/',
    shots: [
      { img: 'health-peek', say: 'Thirty days of moods, read from someone’s chats' },
      { img: 'health-peek-chat', say: 'One chat analysed: the mood and feelings of each person in it' },
    ],
  },
  {
    id: 'menderbit',
    name: 'MenderBit',
    what: 'A local-first coding agent that plans, edits, runs your real tests — and only claims what the evidence proves. Runs on an 8 GB laptop GPU.',
    stat: '11 / 16 hidden-test tasks with a 4B local model',
    stack: ['TypeScript', 'Tauri 2', 'VS Code API', 'Ollama', 'SQLite FTS5'],
    status: 'Beta v0.6 · private source',
    shots: [{ img: 'menderbit', say: 'A finished task: the plan, the changed file and the tests that prove it' }],
  },
  {
    id: 'mystic',
    name: 'The Mystic Arts',
    what: 'Cast spells at your webcam. It reads your hands, and shields, portals and lightning follow them, all drawn live in the browser. A fan tribute to Doctor Strange.',
    stat: '22 spells, each with its own gesture',
    stack: ['TypeScript', 'Three.js', 'MediaPipe', 'GLSL', 'Web Audio'],
    status: 'Working · private source',
    shots: [
      { img: 'mystic-portal', say: 'A portal onto Mount Everest, opened by tracing a circle in the air (a drawn figure stands in for the webcam)', start: 0.9 },
      { img: 'mystic', say: 'Two shields of light that stay on the hands and fly off when you push', start: 0.5 },
      { img: 'mystic-runes', say: 'Rings of runes around the caster, started by circling both hands', start: 0.5 },
    ],
  },
  {
    id: 'video',
    name: 'Local AI Video Studio',
    what: 'One prompt in, a finished multi-shot video out — voices, music, captions. A chain of open-weight models choreographed inside 8 GB of VRAM.',
    stat: '1080×1920 video in 32 min, no cloud',
    stack: ['Python', 'FastAPI', 'ComfyUI', 'Wan 2.2', 'FFmpeg', 'React'],
    status: 'Working prototype · private source',
    shots: [{ img: 'video-studio', say: 'A finished video’s storyboard, shot by shot' }, { img: 'video-timeline', say: 'The same video on its timeline, with music, speech and ambience' }],
  },
  {
    id: 'ied',
    name: 'Invisible Errors Detector',
    what: 'Static analysis for the bugs linters miss — null after find(), a missing await, swallowed errors — across 12 language families.',
    stat: '101 rules · 432 tests · ~60 ms per 2K lines',
    stack: ['TypeScript', 'Tree-sitter', 'LSP', 'VS Code', 'SARIF'],
    status: 'v0.1 · private source',
    shots: [
      { img: 'errors', say: 'A report on a project: the missing await, shown in the code' },
      { img: 'errors-risk', say: 'The risk map: files that change often and have the most findings' },
    ],
  },
  {
    id: 'voice',
    name: 'Voice Studio',
    what: 'Clone your own voice from a few minutes of audio and turn scripts into voiceovers — fully offline, with Whisper checking every take.',
    stat: '−16 LUFS masters + SRT subtitles',
    stack: ['Electron', 'React 19', 'FastAPI', 'Chatterbox TTS', 'Whisper'],
    status: 'v1.0 · private source',
    shots: [{ img: 'voice-script', say: 'A script on its way to a voiceover, sentence by sentence' }],
  },
  {
    id: 'scrollless',
    name: 'ScrollLess',
    what: 'An Android app that closes just the Reels and Shorts feeds once your daily limit is up. The rest of each app keeps working.',
    stat: 'All on the phone: no account, no server',
    stack: ['Kotlin', 'Jetpack Compose', 'Accessibility API'],
    status: 'Working APK',
    shots: [
      { img: 'scrollless-1', phone: true, say: 'Today: the videos watched in each feed, against its limit' },
      { img: 'scrollless-2', phone: true, say: 'The last seven days, and the month as a calendar' },
    ],
  },
  {
    id: 'vibevault',
    name: 'VibeVault',
    what: 'Finds clothes that suit you and says when to buy them. Prices are recorded every day, and its forecasts are scored once their time is up.',
    stat: 'Buy now or wait, with the real hit rate',
    stack: ['React Native', 'Expo', 'Supabase', 'PostgreSQL'],
    status: 'Working build · private source',
    shots: [
      { img: 'vibevault-1', phone: true, say: 'The style report: how much each style is you, and why' },
      { img: 'vibevault-2', phone: true, say: 'When to buy: the advice, its odds and the price history behind it' },
      { img: 'vibevault-3', phone: true, say: 'A whole outfit put together from that style, with its price' },
    ],
  },
  {
    id: 'synch',
    name: 'Synch',
    what: 'To-dos, ideas, notes and a time tracker in one app. Every day gets a colour on a year-long heatmap: a commit calendar for the rest of life.',
    stat: 'All on the phone: no account, no server',
    stack: ['Java', 'Android', 'Room', 'Material'],
    status: 'Working APK',
    shots: [
      { img: 'synch-1', phone: true, say: 'The tracker: one timer per activity, and today against the goal' },
      { img: 'synch-2', phone: true, say: 'The year as a heatmap, with one day’s sessions under it' },
      { img: 'synch-3', phone: true, say: 'The to-do list, done items at the end' },
    ],
  },
  {
    id: 'bloom',
    name: 'Bloom Reminders',
    what: 'A pixel-art reminder app: reminders at fixed times and gentle nudges every few hours. The phone keeps them itself, so they ring with the app closed and offline.',
    stat: 'Pink, blocky and full of bows',
    stack: ['React Native', 'Expo', 'TypeScript'],
    status: 'Working APK',
    shots: [
      { img: 'bloom-1', phone: true, say: 'The day’s reminders' },
      { img: 'bloom-2', phone: true, say: 'A new nudge, repeated every three hours' },
    ],
  },
  {
    id: 'kivnoro',
    name: 'Kivnoro video tools',
    what: 'Give a silent science animation a voice, music and sound: my cloned voice reads the script, timed to what is on screen.',
    stat: '18 explainer videos finished with it',
    stack: ['Python', 'Chatterbox TTS', 'ACE-Step', 'Whisper', 'FFmpeg'],
    status: 'In use',
    shots: [
      { img: 'video-tools-plane', say: 'From the video about round airplane windows' },
      { img: 'video-tools', say: 'From the video about what makes the wind' },
    ],
  },
  {
    id: 'sign',
    name: 'Sign Language Translator',
    what: 'Real-time ASL alphabet recognition from a webcam, spelled on screen and spoken aloud. A college team project, and where the ML habit started.',
    stat: '29 classes · MobileNetV2',
    stack: ['TensorFlow', 'OpenCV', 'Python'],
    status: 'College project',
    href: 'https://github.com/manisharai01/sign-language-translator',
    signs: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'space', 'delete', 'nothing'], // no screen: the classes in its labels.txt
  },
]

export const NAV = [
  { href: '#work', label: 'Work', n: '01' },
  { href: '#signal', label: 'Signal', n: '02' },
  { href: '#journey', label: 'Journey', n: '03' },
  { href: '#lab', label: 'Lab', n: '04' },
  { href: '#contact', label: 'Contact', n: '05' },
]
