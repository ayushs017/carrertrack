function isoDaysOffset(days, hour = 10, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function dateOnlyOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function seedIfEmpty(db) {
  const companyCount = db.prepare('SELECT COUNT(*) AS count FROM companies').get().count;
  const appCount = db.prepare('SELECT COUNT(*) AS count FROM applications').get().count;
  if (companyCount > 0 || appCount > 0) {
    return false;
  }

  const now = new Date().toISOString();

  const insertCompany = db.prepare(`
    INSERT INTO companies (name, industry, website, location, recruiter_name, recruiter_email, tech_stack, notes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const c1 = insertCompany.run(
    'Razorpay',
    'FinTech',
    'https://razorpay.com',
    'Bengaluru, India',
    'Ananya Sharma',
    'ananya.sharma@razorpay.com',
    'Go, React, TypeScript, Kubernetes, PostgreSQL',
    'Strong engineering culture focused on high-throughput payment gateways and distributed reliability.',
    now,
    now
  ).lastInsertRowid;

  const c2 = insertCompany.run(
    'Atlassian',
    'Developer Tools & SaaS',
    'https://atlassian.com',
    'Bengaluru, India',
    'Rohan Verma',
    'rverma@atlassian.com',
    'Java, Spring Boot, React, GraphQL, AWS',
    'Values collaborative problem solving, clean system design, and strong behavioral examples (Atlassian Values round).',
    now,
    now
  ).lastInsertRowid;

  const c3 = insertCompany.run(
    'Stripe',
    'Payments Infrastructure',
    'https://stripe.com',
    'Remote / Bengaluru',
    'Meera Nair',
    'meera@stripe.com',
    'Ruby, Go, TypeScript, React, Distributed Systems',
    'Interviews emphasize practical debugging, API integration quality, and clear communication.',
    now,
    now
  ).lastInsertRowid;

  const c4 = insertCompany.run(
    'Zerodha',
    'FinTech & Brokerage',
    'https://zerodha.com',
    'Bengaluru, India',
    'Karthik Rao',
    'careers@zerodha.com',
    'Go, Python, PostgreSQL, Vue/React, Redis',
    'Lean engineering teams; prioritizes fundamentals, SQL performance, and real-world projects.',
    now,
    now
  ).lastInsertRowid;

  const c5 = insertCompany.run(
    'Google',
    'Cloud & AI',
    'https://careers.google.com',
    'Hyderabad, India',
    'Priya Kulkarni',
    'priyak@google.com',
    'C++, Go, Python, Distributed Systems, ML',
    'Focus on algorithmic complexity, edge-case testing, and Googleyness behavioral signals.',
    now,
    now
  ).lastInsertRowid;

  const insertApp = db.prepare(`
    INSERT INTO applications (
      company_id, company_name, role, status, work_mode, location, compensation,
      job_url, source, priority, applied_date, deadline, notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertHistory = db.prepare(`
    INSERT INTO status_history (application_id, from_status, to_status, note, changed_at)
    VALUES (?, ?, ?, ?, ?)
  `);

  const a1 = insertApp.run(
    c1, 'Razorpay', 'Software Engineer - Backend', 'Interviewing', 'Hybrid', 'Bengaluru', '24 LPA',
    'https://razorpay.com/jobs/backend-sde', 'Campus Placement', 'High', dateOnlyOffset(-18), dateOnlyOffset(5),
    'Cleared OA and Technical Round 1. Preparing LLD for payment ledger idempotency.',
    isoDaysOffset(-18), isoDaysOffset(-1)
  ).lastInsertRowid;
  insertHistory.run(a1, null, 'Applied', 'Submitted via campus placement portal', isoDaysOffset(-18));
  insertHistory.run(a1, 'Applied', 'Assessment', 'Received HackerRank OA invite', isoDaysOffset(-14));
  insertHistory.run(a1, 'Assessment', 'Interviewing', 'Scored 100% on 2/2 DSA problems', isoDaysOffset(-9));

  const a2 = insertApp.run(
    c2, 'Atlassian', 'Software Development Engineer I', 'Offer', 'Hybrid', 'Bengaluru', '28 LPA',
    'https://atlassian.com/company/careers', 'Referral', 'High', dateOnlyOffset(-28), '',
    'Received verbal and written offer! Reviewing compensation breakdown and joining timeline.',
    isoDaysOffset(-28), isoDaysOffset(-2)
  ).lastInsertRowid;
  insertHistory.run(a2, null, 'Applied', 'Referred by senior alumni', isoDaysOffset(-28));
  insertHistory.run(a2, 'Applied', 'Assessment', 'Completed Karat coding test', isoDaysOffset(-22));
  insertHistory.run(a2, 'Assessment', 'Interviewing', 'Shortlisted for Code Design + Values rounds', isoDaysOffset(-15));
  insertHistory.run(a2, 'Interviewing', 'Offer', 'Offer letter received from HR', isoDaysOffset(-2));

  const a3 = insertApp.run(
    c3, 'Stripe', 'New Grad Software Engineer', 'Interviewing', 'Remote', 'Remote (India)', '34 LPA',
    'https://stripe.com/jobs', 'LinkedIn', 'High', dateOnlyOffset(-12), dateOnlyOffset(3),
    'Integration & Debugging round scheduled soon. Review HTTP client handling and retries.',
    isoDaysOffset(-12), isoDaysOffset(0)
  ).lastInsertRowid;
  insertHistory.run(a3, null, 'Applied', 'Applied with updated portfolio', isoDaysOffset(-12));
  insertHistory.run(a3, 'Applied', 'Interviewing', 'Recruiter screen passed; technical round booked', isoDaysOffset(-5));

  const a4 = insertApp.run(
    c4, 'Zerodha', 'Full Stack Engineer', 'Assessment', 'On-site', 'Bengaluru', '20 LPA',
    'https://zerodha.com/careers', 'Direct Website', 'Medium', dateOnlyOffset(-7), dateOnlyOffset(2),
    'Take-home assignment: build a high-performance order book visualizer.',
    isoDaysOffset(-7), isoDaysOffset(-3)
  ).lastInsertRowid;
  insertHistory.run(a4, null, 'Applied', 'Applied directly via careers page', isoDaysOffset(-7));
  insertHistory.run(a4, 'Applied', 'Assessment', 'Received take-home assignment brief', isoDaysOffset(-3));

  const a5 = insertApp.run(
    c5, 'Google', 'Software Engineer, University Grad', 'Applied', 'Hybrid', 'Hyderabad', '32 LPA',
    'https://careers.google.com', 'Campus Placement', 'High', dateOnlyOffset(-4), dateOnlyOffset(10),
    'Resume shortlisted for initial screening; awaiting OA link.',
    isoDaysOffset(-4), isoDaysOffset(-4)
  ).lastInsertRowid;
  insertHistory.run(a5, null, 'Applied', 'Applied through placement cell', isoDaysOffset(-4));

  const a6 = insertApp.run(
    null, 'Postman', 'Backend Engineer I', 'Rejected', 'Remote', 'Bengaluru', '22 LPA',
    'https://postman.com/company/careers', 'LinkedIn', 'Medium', dateOnlyOffset(-25), '',
    'Reached final round; feedback noted need for deeper concurrency patterns.',
    isoDaysOffset(-25), isoDaysOffset(-8)
  ).lastInsertRowid;
  insertHistory.run(a6, null, 'Applied', 'Applied online', isoDaysOffset(-25));
  insertHistory.run(a6, 'Applied', 'Interviewing', 'Invited directly to technical screen', isoDaysOffset(-16));
  insertHistory.run(a6, 'Interviewing', 'Rejected', 'Did not advance after HM round', isoDaysOffset(-8));

  const a7 = insertApp.run(
    null, 'Linear', 'Product Engineer', 'Wishlist', 'Remote', 'Remote', '30 LPA',
    'https://linear.app/careers', 'Direct Website', 'Low', '', dateOnlyOffset(14),
    'Polish side project demo video before submitting application.',
    isoDaysOffset(-2), isoDaysOffset(-2)
  ).lastInsertRowid;
  insertHistory.run(a7, null, 'Wishlist', 'Saved to target list', isoDaysOffset(-2));

  const insertInterview = db.prepare(`
    INSERT INTO interviews (
      application_id, round_name, scheduled_at, duration_minutes, mode,
      location_or_link, interviewer_name, interviewer_role, outcome, feedback, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertInterview.run(
    a1, 'Technical Round 1 (DSA & Problem Solving)', isoDaysOffset(-6, 15, 0), 60, 'Video',
    'https://meet.google.com/rzp-tr1', 'Siddharth Menon', 'Senior SDE', 'Passed',
    'Solved tree serialization and rate-limiter sliding window cleanly with O(1) amortized lookup.',
    now, now
  );

  insertInterview.run(
    a1, 'System Design & LLD Round', isoDaysOffset(2, 11, 0), 60, 'Video',
    'https://meet.google.com/rzp-lld', 'Kavita Joshi', 'Staff Engineer', 'Upcoming',
    'Focus on idempotency keys, webhook retries, and database transactions.',
    now, now
  );

  insertInterview.run(
    a3, 'Bug Squash & API Integration', isoDaysOffset(1, 16, 30), 60, 'Video',
    'https://zoom.us/j/stripe-prep', 'Daniel Lee', 'Engineering Manager', 'Upcoming',
    'Bring clean local dev environment; prepare curl/fetch debugging workflow.',
    now, now
  );

  insertInterview.run(
    a4, 'Take-home Project Submission Deadline', isoDaysOffset(2, 23, 0), 90, 'Online Test',
    'https://github.com/zerodha-task', 'Engineering Hiring Team', 'Reviewer', 'Upcoming',
    'Include README benchmarks and unit tests.',
    now, now
  );

  insertInterview.run(
    a2, 'Atlassian Values & Management', isoDaysOffset(-5, 14, 0), 45, 'Video',
    'https://zoom.us/j/atl-values', 'Neha Kapoor', 'Engineering Manager', 'Passed',
    'Strong alignment on "Open company, no bullshit" and collaborative conflict resolution.',
    now, now
  );

  const insertNote = db.prepare(`
    INSERT INTO prep_notes (title, category, company_id, application_id, content, checklist_json, is_pinned, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertNote.run(
    'Razorpay Payment Ledger & Idempotency LLD',
    'System Design',
    c1,
    a1,
    'Key concepts to cover in LLD:\n1. Idempotency-Key header stored with request hash + response payload.\n2. Double-entry bookkeeping ledger tables (debit/credit immutable entries).\n3. Outbox pattern for reliable webhook delivery with exponential backoff.',
    JSON.stringify([
      { id: '1', text: 'Draw ER diagram for payments & ledger entries', done: true },
      { id: '2', text: 'Review optimistic vs pessimistic locking in PostgreSQL', done: true },
      { id: '3', text: 'Practice webhook retry state machine', done: false },
    ]),
    1,
    now,
    now
  );

  insertNote.run(
    'Stripe Debugging & Clean Code Checklist',
    'Role-Specific',
    c3,
    a3,
    'Stripe tests practical engineering speed and clarity:\n- Read error logs carefully before changing code.\n- Write small helper functions and validate edge cases (empty responses, pagination, timeouts).\n- Communicate assumptions out loud while debugging.',
    JSON.stringify([
      { id: '1', text: 'Review HTTP status codes & retryable errors (429, 502, 503)', done: true },
      { id: '2', text: 'Practice parsing nested JSON & pagination cursors', done: false },
    ]),
    1,
    now,
    now
  );

  insertNote.run(
    'Core DSA Patterns — High-Frequency Revision',
    'DSA & Coding',
    null,
    null,
    'Priority topics before technical rounds:\n- Sliding window & two pointers\n- Monotonic stack / queue\n- Graph BFS/DFS + Topological sort + Dijkstra\n- Dynamic programming on intervals & trees',
    JSON.stringify([
      { id: '1', text: 'Revise LRU Cache & LFU Cache implementation', done: true },
      { id: '2', text: 'Solve 5 topological sort problems', done: true },
      { id: '3', text: 'Revise Trie & Union-Find templates', done: false },
    ]),
    0,
    now,
    now
  );

  insertNote.run(
    'STAR Stories for Behavioral & HR Rounds',
    'Behavioral / HR',
    c2,
    a2,
    'Prepared 5 STAR stories:\n1. Production outage debugging under time pressure.\n2. Disagreement on API schema resolved with benchmark data.\n3. Mentoring junior teammates during hackathon.',
    JSON.stringify([
      { id: '1', text: 'Refine metrics & impact numbers for all 5 stories', done: true },
      { id: '2', text: 'Prepare 3 thoughtful questions for engineering managers', done: true },
    ]),
    0,
    now,
    now
  );

  return true;
}
