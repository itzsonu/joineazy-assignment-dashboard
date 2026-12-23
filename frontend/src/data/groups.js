/**
 * Canonical Seeded Course Group & Shared Group Acknowledgement for Fresh Installs.
 * Enables reviewers to immediately explore both leader/member acknowledged views
 * and the no-group Create/Join flow in CS-401 (Distributed Systems).
 */
export const SEEDED_GROUPS = Object.freeze([
  {
    id: 'grp-course-cs-401-1',
    courseId: 'course-cs-401',
    name: 'Team Raft Pioneers',
    leaderId: 'ST-2026-01', // Aarav Sharma (Leader)
    memberIds: Object.freeze(['ST-2026-01', 'ST-2026-02']), // Aarav + Maya Patel
  },
])

export const SEEDED_GROUP_ASSIGNMENTS = Object.freeze([
  {
    id: 'CS-401-GRP',
    courseId: 'course-cs-401',
    courseCode: 'CS-401',
    title: 'Raft Cluster Replication Walkthrough (Group)',
    description:
      'Collaborate as a group to build a fault-tolerant Raft replication demo, record leader failover timing, and submit one shared acknowledgement via your group leader.',
    rubric: [
      'Demonstrate leader crash recovery and log consistency across nodes.',
      'Share architecture diagram and benchmark summary via OneDrive.',
      'Confirm group submission once through the designated group leader.',
    ],
    instructorId: 'AD-01',
    dueDate: '2026-12-29T23:59:00+05:30',
    assignmentTarget: 'all',
    assignedStudentIds: Object.freeze([
      'ST-2026-01',
      'ST-2026-02',
      'ST-2026-03',
      'ST-2026-04',
      'ST-2026-05',
    ]),
    driveLinks: [
      {
        id: 'link-cs-401-grp-onedrive-pending',
        label: 'Raft_Walkthrough_Guide.pptx',
        url: null,
        isDemoPlaceholder: true,
        placeholderProvider: 'onedrive',
      },
    ],
    oneDriveLink: '',
    submissionType: 'group',
  },
])

export const SEEDED_GROUP_SUBMISSIONS = Object.freeze({
  'CS-401-GRP::group::grp-course-cs-401-1': {
    submissionId: 'SUB-GRP-401-01',
    assignmentId: 'CS-401-GRP',
    groupId: 'grp-course-cs-401-1',
    courseId: 'course-cs-401',
    submittedBy: 'ST-2026-01',
    submittedAt: '2026-12-22T18:30:00+05:30',
    isLate: false,
    note: 'Shared Raft failover walkthrough and benchmark slides submitted via OneDrive.',
  },
})
