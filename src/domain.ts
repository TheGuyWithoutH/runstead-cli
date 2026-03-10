import { Schema } from "effect";

export const ProfileSchema = Schema.Literal("coding", "research", "operations");
export type Profile = typeof ProfileSchema.Type;

export const TaskStatusSchema = Schema.Literal(
  "todo",
  "ready",
  "in_progress",
  "in_review",
  "blocked",
  "done",
  "cancelled"
);
export type TaskStatus = typeof TaskStatusSchema.Type;

export const TaskPrioritySchema = Schema.Literal("critical", "high", "medium", "low");
export type TaskPriority = typeof TaskPrioritySchema.Type;

export const TaskSourceSchema = Schema.Literal("user", "planner", "reviewer", "maintainer");
export type TaskSource = typeof TaskSourceSchema.Type;

export const TaskArtifactKindSchema = Schema.Literal(
  "diff",
  "log",
  "test_result",
  "browser_trace",
  "doc",
  "preview",
  "note",
  "report",
  "dataset",
  "checklist",
  "audit_record"
);
export type TaskArtifactKind = typeof TaskArtifactKindSchema.Type;

export const TaskArtifactSchema = Schema.Struct({
  kind: TaskArtifactKindSchema,
  path: Schema.optional(Schema.String),
  summary: Schema.String
});
export type TaskArtifact = typeof TaskArtifactSchema.Type;

export const TaskRecordSchema = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  description: Schema.String,
  source: TaskSourceSchema,
  status: TaskStatusSchema,
  priority: TaskPrioritySchema,
  ownerRole: Schema.optional(Schema.Literal("planner", "executor", "reviewer", "maintainer")),
  dependencies: Schema.Array(Schema.String),
  acceptanceCriteria: Schema.Array(Schema.String),
  labels: Schema.Array(Schema.String),
  blockedReason: Schema.optional(Schema.String),
  deferredReason: Schema.optional(Schema.String),
  reevaluationTrigger: Schema.optional(Schema.String),
  reevaluateAfter: Schema.optional(Schema.String),
  parentTaskId: Schema.optional(Schema.String),
  requirementIds: Schema.Array(Schema.String),
  researchNotePath: Schema.optional(Schema.String),
  workspacePath: Schema.optional(Schema.String),
  artifacts: Schema.Array(TaskArtifactSchema),
  attemptCount: Schema.Number,
  lastOutcome: Schema.optional(Schema.String),
  createdAt: Schema.String,
  updatedAt: Schema.String
});
export type TaskRecord = typeof TaskRecordSchema.Type;

export const BacklogFileSchema = Schema.Struct({
  tasks: Schema.Array(TaskRecordSchema)
});
export type BacklogFile = typeof BacklogFileSchema.Type;

export const MemoryDecisionSchema = Schema.Struct({
  id: Schema.String,
  summary: Schema.String,
  rationale: Schema.String,
  createdAt: Schema.String
});

export const MemoryResearchSummarySchema = Schema.Struct({
  sourceTaskId: Schema.optional(Schema.String),
  sourceDecisionId: Schema.optional(Schema.String),
  summary: Schema.String
});

export const MemoryRecapSchema = Schema.Struct({
  createdAt: Schema.String,
  summary: Schema.String
});

export const MemoryRecordSchema = Schema.Struct({
  projectGoal: Schema.String,
  architectureNotes: Schema.Array(Schema.String),
  decisions: Schema.Array(MemoryDecisionSchema),
  risks: Schema.Array(Schema.String),
  conventions: Schema.Array(Schema.String),
  researchSummaries: Schema.Array(MemoryResearchSummarySchema),
  recentRecaps: Schema.Array(MemoryRecapSchema)
});
export type MemoryRecord = typeof MemoryRecordSchema.Type;

export const ApprovalStatusSchema = Schema.Literal("pending", "approved", "denied", "expired");
export const RiskLevelSchema = Schema.Literal("low", "medium", "high");

export const ApprovalRecordSchema = Schema.Struct({
  id: Schema.String,
  status: ApprovalStatusSchema,
  requestedByTaskId: Schema.optional(Schema.String),
  action: Schema.String,
  justification: Schema.String,
  riskLevel: RiskLevelSchema,
  command: Schema.optional(Schema.String),
  intent: Schema.optional(Schema.String),
  createdAt: Schema.String,
  resolvedAt: Schema.optional(Schema.String),
  resolutionReason: Schema.optional(Schema.String)
});
export type ApprovalRecord = typeof ApprovalRecordSchema.Type;

export const PendingApprovalsFileSchema = Schema.Struct({
  approvals: Schema.Array(ApprovalRecordSchema)
});
export type PendingApprovalsFile = typeof PendingApprovalsFileSchema.Type;

export const WorktreeStatusSchema = Schema.Literal(
  "active",
  "pending_merge",
  "merged",
  "cleanup_pending",
  "cleaned"
);

export const WorktreeRecordSchema = Schema.Struct({
  taskId: Schema.String,
  branchName: Schema.String,
  path: Schema.String,
  baseBranch: Schema.String,
  status: WorktreeStatusSchema,
  createdAt: Schema.String,
  updatedAt: Schema.String
});
export type WorktreeRecord = typeof WorktreeRecordSchema.Type;

export const WorktreesFileSchema = Schema.Struct({
  worktrees: Schema.Array(WorktreeRecordSchema)
});
export type WorktreesFile = typeof WorktreesFileSchema.Type;

export const CapabilityKindSchema = Schema.Literal("tool", "skill", "credential", "access");
export const CapabilityStatusSchema = Schema.Literal("available", "missing", "unknown");

export const CapabilityCheckResultSchema = Schema.Struct({
  requirementId: Schema.String,
  status: CapabilityStatusSchema,
  notes: Schema.optional(Schema.String)
});
export type CapabilityCheckResult = typeof CapabilityCheckResultSchema.Type;

export const CapabilityAuditFileSchema = Schema.Struct({
  profile: ProfileSchema,
  checkedAt: Schema.String,
  requirements: Schema.Array(CapabilityCheckResultSchema)
});
export type CapabilityAuditFile = typeof CapabilityAuditFileSchema.Type;

export const ManagerLockFileSchema = Schema.Struct({
  pid: Schema.Number,
  command: Schema.Literal("init", "run", "resume"),
  createdAt: Schema.String,
  updatedAt: Schema.String,
  hostname: Schema.optional(Schema.String)
});
export type ManagerLockFile = typeof ManagerLockFileSchema.Type;

export const RunPhaseSchema = Schema.Literal(
  "ingest",
  "plan",
  "awaiting_approval",
  "research",
  "select",
  "build",
  "review",
  "maintain",
  "recap",
  "idle"
);
export type RunPhase = typeof RunPhaseSchema.Type;

export const RunStateSchema = Schema.Struct({
  runId: Schema.String,
  phase: RunPhaseSchema,
  startedAt: Schema.String,
  updatedAt: Schema.String,
  completedTaskIds: Schema.Array(Schema.String),
  spawnedTaskCount: Schema.Number,
  cycleCount: Schema.Number,
  lastPlannerRunAt: Schema.optional(Schema.String),
  lastMaintainerRunAt: Schema.optional(Schema.String),
  activeWorktreeTaskIds: Schema.optional(Schema.Array(Schema.String)),
  pendingApprovalIds: Schema.optional(Schema.Array(Schema.String))
});
export type RunState = typeof RunStateSchema.Type;

export const PersistedRunErrorSchema = Schema.Struct({
  type: Schema.Literal(
    "tool_failure",
    "test_failure",
    "approval_blockage",
    "merge_conflict",
    "planner_ambiguity",
    "invalid_state"
  ),
  message: Schema.String,
  taskId: Schema.optional(Schema.String),
  recordedAt: Schema.String
});

export const PersistedRunStateSchema = Schema.extend(
  RunStateSchema,
  Schema.Struct({
    lastError: Schema.optional(PersistedRunErrorSchema)
  })
);
export type PersistedRunState = typeof PersistedRunStateSchema.Type;

export const RepoInspectionSchema = Schema.Struct({
  inspectedAt: Schema.String,
  workspaceRoot: Schema.String,
  isGitRepository: Schema.Boolean,
  isMonorepo: Schema.Boolean,
  packageManager: Schema.optional(Schema.Literal("npm", "pnpm", "yarn", "bun")),
  packageJsonPath: Schema.optional(Schema.String),
  workspaceRoots: Schema.Array(Schema.String),
  documentationFolders: Schema.Array(Schema.String),
  architectureDecisionFolders: Schema.Array(Schema.String),
  testCommands: Schema.Array(Schema.String),
  likelyFrontendApps: Schema.Array(Schema.String),
  topLevelEntries: Schema.Array(Schema.String)
});
export type RepoInspection = typeof RepoInspectionSchema.Type;

export const RunLogEventSchema = Schema.Struct({
  recordedAt: Schema.String,
  runId: Schema.String,
  phase: RunPhaseSchema,
  message: Schema.String
});
export type RunLogEvent = typeof RunLogEventSchema.Type;

export const StatusSummarySchema = Schema.Struct({
  workspaceRoot: Schema.String,
  initialized: Schema.Boolean,
  profile: ProfileSchema,
  runState: PersistedRunStateSchema,
  lock: Schema.optional(ManagerLockFileSchema),
  backlogCounts: Schema.Struct({
    total: Schema.Number,
    todo: Schema.Number,
    ready: Schema.Number,
    in_progress: Schema.Number,
    in_review: Schema.Number,
    blocked: Schema.Number,
    done: Schema.Number,
    cancelled: Schema.Number
  }),
  approvalsPending: Schema.Number,
  activeWorktrees: Schema.Number,
  requirementsTracked: Schema.Number,
  repoInspection: RepoInspectionSchema
});
export type StatusSummary = typeof StatusSummarySchema.Type;

export const InitSummarySchema = Schema.Struct({
  workspaceRoot: Schema.String,
  createdFiles: Schema.Array(Schema.String),
  lockRecovered: Schema.Boolean,
  runId: Schema.String,
  initialPhase: RunPhaseSchema,
  repoInspection: RepoInspectionSchema,
  capabilityAudit: CapabilityAuditFileSchema
});
export type InitSummary = typeof InitSummarySchema.Type;

export const ResumeSummarySchema = Schema.Struct({
  workspaceRoot: Schema.String,
  lockRecovered: Schema.Boolean,
  previousPhase: RunPhaseSchema,
  currentPhase: RunPhaseSchema,
  cycleCount: Schema.Number,
  runId: Schema.String
});
export type ResumeSummary = typeof ResumeSummarySchema.Type;

export const DEFAULT_PROFILE: Profile = "coding";
