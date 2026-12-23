/**
 * Canonical Seeded Assignments & Submissions — Joineazy v2.0 Specification
 *
 * Reconciliation Matrix (23 total assigned slots → 15 Submitted / 6 Pending / 2 Overdue = 65.2%):
 * - SE-310 (Due Dec 12, 2026) | All 5        | 5/5 Submitted
 * - CS-405 (Due Dec 18, 2026) | All 5        | 3/5 Submitted, 2 Overdue (Liam, Sofia)
 * - CS-401 (Due Dec 24, 2026) | All 5        | 3/5 Submitted (Maya, Sofia, Noah), 2 Pending (Aarav, Liam)
 * - SE-302 (Due Dec 28, 2026) | All 5        | 2/5 Submitted (Maya, Liam), 3 Pending (Aarav, Sofia, Noah)
 * - CS-412 (Due Jan 05, 2027) | Selected (3) | 2/3 Submitted (Aarav, Maya), 1 Pending (Noah)
 */

const ALL_FIVE_STUDENT_IDS = Object.freeze([
  'ST-2026-01',
  'ST-2026-02',
  'ST-2026-03',
  'ST-2026-04',
  'ST-2026-05',
])

export const SEEDED_ASSIGNMENTS = Object.freeze([
  {
    id: 'SE-310',
    courseCode: 'SE-310',
    title: 'API Contract & OpenAPI Review',
    description:
      'Audit the provided microservice REST specification against OpenAPI 3.1 conventions. Document breaking changes, pagination rules, idempotency headers, and error payload consistency.',
    rubric: [
      'Validate schema completeness for all CRUD endpoints and status codes.',
      'Propose consistent error envelopes with machine-readable codes.',
      'Summarize versioning and backward-compatibility trade-offs.',
    ],
    instructorId: 'AD-02',
    dueDate: '2026-12-12T23:59:00+05:30',
    assignmentTarget: 'all',
    assignedStudentIds: ALL_FIVE_STUDENT_IDS,
    driveLinks: [
      {
        label: 'OpenAPI_Review_Rubric.pdf',
        url: 'https://docs.google.com/document/d/1RnnUXG72uv4-no0X4-_E9g2PXVczcFRnr-4VLPgkzC4/edit?usp=sharing',
        isDemoPlaceholder: false,
      },
    ],
  },
  {
    id: 'CS-405',
    courseCode: 'CS-405',
    title: 'B-Tree Indexing Performance Audit',
    description:
      'Run the synthetic query workload across unindexed tables, B-Tree composite indexes, and covering indexes. Compare p95 latency, page reads, and write amplification in a concise technical report.',
    rubric: [
      'Include EXPLAIN ANALYZE query plans before and after indexing.',
      'Chart p50 / p95 read latency versus insert throughput overhead.',
      'Justify final composite column order for range-filter queries.',
    ],
    instructorId: 'AD-01',
    dueDate: '2026-12-18T23:59:00+05:30',
    assignmentTarget: 'all',
    assignedStudentIds: ALL_FIVE_STUDENT_IDS,
    driveLinks: [
      {
        label: 'BTree_Benchmark_Guide.pdf',
        url: 'https://docs.google.com/document/d/12nPaw4oMdXNumW4eTwsHxmRnNrTtW80TRr5IJm4-X8A/edit?usp=sharing',
        isDemoPlaceholder: false,
      },
      {
        label: 'Workload_Trace.csv',
        url: 'https://docs.google.com/spreadsheets/d/1rO4V6G9q45ZXq7ICx0Kbgs7ThDUsVws3N1dH2jvDJSk/edit?usp=sharing',
        isDemoPlaceholder: false,
      },
    ],
  },
  {
    id: 'CS-401',
    courseCode: 'CS-401',
    title: 'Distributed Consensus Lab Report',
    description:
      'Implement a Raft leader election and log replication simulation, then benchmark failover latency across 3-node and 5-node clusters under simulated packet loss and leader crash scenarios.',
    rubric: [
      'Verify split-vote recovery and randomized election timeout bounds.',
      'Benchmark failover recovery latency across 3-node and 5-node topologies.',
      'Document safety invariants maintained during network partition heals.',
    ],
    instructorId: 'AD-01',
    dueDate: '2026-12-24T23:59:00+05:30',
    assignmentTarget: 'all',
    assignedStudentIds: ALL_FIVE_STUDENT_IDS,
    driveLinks: [
      {
        label: 'Raft_Lab_Spec_v2.pdf',
        url: 'https://docs.google.com/document/d/1qZ-l1CuOHB3KdZtcW-5yaoy9sEskGAmcSbWw9iOe93M/edit?usp=sharing',
        isDemoPlaceholder: false,
      },
      {
        label: 'Starter_Benchmarks.xlsx',
        url: 'https://docs.google.com/spreadsheets/d/1GMBkVRp2m4E1osjRSaGv0yBJRsgbsbALeooJ5Okf1LU/edit?usp=sharing',
        isDemoPlaceholder: false,
      },
    ],
  },
  {
    id: 'SE-302',
    courseCode: 'SE-302',
    title: 'System Architecture Design Document',
    description:
      'Author a production-ready architecture design document for a multi-tenant academic notification service, covering data modeling, queue partitioning, retry policies, and observability SLIs.',
    rubric: [
      'Provide a clear component diagram and request/event flow sequence.',
      'Define peak throughput estimates, back-pressure handling, and DLQ strategy.',
      'List at least three key architectural risks and concrete mitigations.',
    ],
    instructorId: 'AD-02',
    dueDate: '2026-12-28T23:59:00+05:30',
    assignmentTarget: 'all',
    assignedStudentIds: ALL_FIVE_STUDENT_IDS,
    driveLinks: [
      {
        label: 'Architecture_Template.docx',
        url: 'https://docs.google.com/document/d/1-3gXr2AusILLWd197u22-oNk9pfWXTytwJmaXpeamRg/edit?usp=sharing',
        isDemoPlaceholder: false,
      },
    ],
  },
  {
    id: 'CS-412',
    courseCode: 'CS-412',
    title: 'Graph Neural Networks Reading Reflection',
    description:
      'Analyze message-passing bottlenecks and over-smoothing phenomena in deep graph neural networks based on the assigned seminar paper, and submit a concise 500-word critical synthesis.',
    rubric: [
      'Summarize the core expressive limitation of standard MPNN architectures.',
      'Compare two mitigation strategies (residual connections, rewiring, or normalization).',
      'Propose one follow-up evaluation experiment on citation-graph benchmarks.',
    ],
    instructorId: 'AD-01',
    dueDate: '2027-01-05T23:59:00+05:30',
    assignmentTarget: 'selected',
    assignedStudentIds: Object.freeze([
      'ST-2026-01',
      'ST-2026-02',
      'ST-2026-05',
    ]),
    driveLinks: [
      {
        label: 'GNN_Paper.pdf',
        url: 'https://docs.google.com/document/d/1XWbImCEQogOfHjIyQsz0giTvF7US89bVAdZScggpUKg/edit?usp=sharing',
        isDemoPlaceholder: false,
      },
    ],
  },
])

/**
 * Keyed by `${assignmentId}::${studentId}`
 */
export const SEEDED_SUBMISSIONS = Object.freeze({
  // SE-310: 5 / 5 Submitted
  'SE-310::ST-2026-01': {
    submissionId: 'SUB-310-A1',
    assignmentId: 'SE-310',
    studentId: 'ST-2026-01',
    submittedAt: '2026-12-10T18:20:00+05:30',
    isLate: false,
    note: 'Flagged missing 422 validation schema on PATCH /courses.',
  },
  'SE-310::ST-2026-02': {
    submissionId: 'SUB-310-M2',
    assignmentId: 'SE-310',
    studentId: 'ST-2026-02',
    submittedAt: '2026-12-10T11:05:00+05:30',
    isLate: false,
    note: 'Included proposed cursor-pagination contract examples.',
  },
  'SE-310::ST-2026-03': {
    submissionId: 'SUB-310-L3',
    assignmentId: 'SE-310',
    studentId: 'ST-2026-03',
    submittedAt: '2026-12-11T20:42:00+05:30',
    isLate: false,
    note: '',
  },
  'SE-310::ST-2026-04': {
    submissionId: 'SUB-310-S4',
    assignmentId: 'SE-310',
    studentId: 'ST-2026-04',
    submittedAt: '2026-12-12T15:18:00+05:30',
    isLate: false,
    note: 'Checked all rate-limit response headers.',
  },
  'SE-310::ST-2026-05': {
    submissionId: 'SUB-310-N5',
    assignmentId: 'SE-310',
    studentId: 'ST-2026-05',
    submittedAt: '2026-12-11T09:50:00+05:30',
    isLate: false,
    note: '',
  },

  // CS-405: 3 / 5 Submitted (Liam & Sofia are Overdue)
  'CS-405::ST-2026-01': {
    submissionId: 'SUB-405-A1',
    assignmentId: 'CS-405',
    studentId: 'ST-2026-01',
    submittedAt: '2026-12-17T16:12:00+05:30',
    isLate: false,
    note: 'Attached EXPLAIN ANALYZE outputs for all three index strategies.',
  },
  'CS-405::ST-2026-02': {
    submissionId: 'SUB-405-M2',
    assignmentId: 'CS-405',
    studentId: 'ST-2026-02',
    submittedAt: '2026-12-16T10:45:00+05:30',
    isLate: false,
    note: '',
  },
  'CS-405::ST-2026-05': {
    submissionId: 'SUB-405-N5',
    assignmentId: 'CS-405',
    studentId: 'ST-2026-05',
    submittedAt: '2026-12-18T21:20:00+05:30',
    isLate: false,
    note: 'Added write-amplification comparison table on page 4.',
  },

  // CS-401: 3 / 5 Submitted (Aarav & Liam Pending)
  'CS-401::ST-2026-02': {
    submissionId: 'SUB-401-M2',
    assignmentId: 'CS-401',
    studentId: 'ST-2026-02',
    submittedAt: '2026-12-19T14:30:00+05:30',
    isLate: false,
    note: 'Benchmarked 3-node and 5-node failover across 50 trials.',
  },
  'CS-401::ST-2026-04': {
    submissionId: 'SUB-401-S4',
    assignmentId: 'CS-401',
    studentId: 'ST-2026-04',
    submittedAt: '2026-12-19T19:05:00+05:30',
    isLate: false,
    note: '',
  },
  'CS-401::ST-2026-05': {
    submissionId: 'SUB-401-N5',
    assignmentId: 'CS-401',
    studentId: 'ST-2026-05',
    submittedAt: '2026-12-18T17:15:00+05:30',
    isLate: false,
    note: 'Verified partition-heal log reconciliation.',
  },

  // SE-302: 2 / 5 Submitted (Aarav, Sofia, Noah Pending)
  'SE-302::ST-2026-02': {
    submissionId: 'SUB-302-M2',
    assignmentId: 'SE-302',
    studentId: 'ST-2026-02',
    submittedAt: '2026-12-19T09:40:00+05:30',
    isLate: false,
    note: 'Included sequence diagram and queue sizing math.',
  },
  'SE-302::ST-2026-03': {
    submissionId: 'SUB-302-L3',
    assignmentId: 'SE-302',
    studentId: 'ST-2026-03',
    submittedAt: '2026-12-19T22:10:00+05:30',
    isLate: false,
    note: '',
  },

  // CS-412: 2 / 3 Submitted (Noah Pending)
  'CS-412::ST-2026-01': {
    submissionId: 'SUB-412-A3',
    assignmentId: 'CS-412',
    studentId: 'ST-2026-01',
    submittedAt: '2026-12-19T15:45:00+05:30',
    isLate: false,
    note: 'Focused reflection on DropEdge vs. PairNorm trade-offs.',
  },
  'CS-412::ST-2026-02': {
    submissionId: 'SUB-412-M2',
    assignmentId: 'CS-412',
    studentId: 'ST-2026-02',
    submittedAt: '2026-12-18T12:15:00+05:30',
    isLate: false,
    note: '',
  },
})