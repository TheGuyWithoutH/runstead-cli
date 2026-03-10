# Codex Autonomous Team Spec

## Goal

Build a TypeScript service on top of the Codex TS SDK that can:

- accept user-defined work items
- ingest a PRD as the product source of truth
- let a planning agent create or refine additional work
- execute tasks through specialized role agents
- keep iterating until no actionable work remains
- send the user a short recap when the run finishes

This system is not a peer-to-peer agent swarm. It is a single orchestrator with role-specialized agent runs.

## Product Thesis

The immediate value of this system is not that it replaces Codex or Claude Code as the underlying worker.

The value is that it can hold an objective over time, preserve context and intent across long-running work, break that objective into bounded tasks, keep making progress in the background, and return control only when it is blocked, needs approval, or has completed meaningful work.

The user should not need to restate the objective or supervise each step manually.

In the near term, the product should be optimized for:

- objective continuity across long-running execution
- safe background progress with explicit pause and resume behavior
- traceability from intent to tasks to outputs
- controlled use of existing coding agents as workers inside the orchestration layer

## Product Roadmap

The long-term vision is an objective-driven execution system that can run work on behalf of the user across coding, research, and operations.

The roadmap should prioritize dependency order and risk reduction over surface-area expansion.

Sequencing principles:

- first remove ambiguity about what to build
- then prove end-to-end task completion
- then harden trust, approvals, and recovery
- then add isolation, scale, and concurrency
- only then generalize beyond the initial domain

### Milestone 1: Control Plane Foundation

Objective:

- establish a deterministic orchestration shell that owns state, lifecycle, and recovery

This milestone should deliver:

- `.team/` control-plane scaffold
- persistent schemas and state stores for PRD, backlog, run state, and manager lock
- project lock acquisition and stale lock recovery
- shallow repo inspection
- `team init`, `team status`, and `team resume`
- orchestrator loop skeleton without autonomous execution

Success criteria:

- the system can initialize an existing repo without imposing application structure
- state survives process restarts
- only one manager process can control a project at a time
- `team resume` can reload persisted state and continue from the last saved orchestrator phase
- the orchestrator can load, validate, and update its own state deterministically

Non-goals:

- no real task execution yet
- no profile-specific role behavior yet
- no planner-managed PRD interview or readiness logic yet
- no approvals, budgets, or shared memory yet
- no attempt at parallelism or merges

### Milestone 2: PRD Intake And Planning Readiness

Objective:

- make the system objective-driven by turning user intent into a validated product definition

This milestone should deliver:

- profile selection during init
- lightweight capability preflight for the selected profile
- planner-managed PRD interview
- `.team/PRD.md`
- PRD parser and minimal structural validation
- readiness and sufficiency gate
- requirement IDs and acceptance criteria for major requirements

Success criteria:

- the system can refuse execution when the objective is underspecified
- every major requirement has stable identifiers and acceptance criteria
- the planner can surface missing capabilities before execution begins
- the planner can explain whether the project is ready for implementation and why

Non-goals:

- no implementation work yet
- no full traceability enforcement yet
- no generalized domain coverage beyond the selected profile contract

### Milestone 3: Backlog Synthesis And Reconciliation

Objective:

- convert validated product intent into executable work and keep the backlog aligned with reality

This milestone should deliver:

- planner synthesis from PRD requirements into tasks
- task dependencies, priorities, and blocked/deferred states
- source attribution for PRD-derived and user-created tasks
- planner-managed intake for new user requests
- reconciliation against codebase state, reviewer findings, and changed PRD requirements

Success criteria:

- every non-trivial task maps to a clear source
- uncovered requirements are surfaced automatically
- obsolete or invalid tasks can be cancelled or deferred without corrupting state

Non-goals:

- no autonomous implementation loop yet
- no mandatory requirement-to-task traceability for every follow-up task yet
- no maintainer or parallel execution behavior

### Milestone 4: Single-Task Coding Execution Loop

Objective:

- prove that the system can complete bounded software work from plan to verified result

This milestone should deliver:

- `coding` profile only
- targeted research pass when implementation uncertainty requires it
- sequential executor loop for one task at a time
- reviewer validation with reopening behavior
- validation evidence and completion artifacts
- lightweight project memory for decisions and recent recaps
- short final recap for the user

Success criteria:

- the system can take one coding task from ready to done or blocked
- completion depends on evidence, not executor claims
- reviewer findings can reopen work and feed follow-up tasks back into the backlog

Non-goals:

- no `research` or `operations` profile execution yet
- no parallel builders
- no autonomous deployment

### Milestone 5: Trust, Approval, And Recovery

Objective:

- make the coding loop usable in real work by adding explicit user control and safe interruption handling

This milestone should deliver:

- planner-managed approvals and denials
- escalation handling for risky actions
- pause, resume, and stop conditions
- deny-list enforcement
- clearer blocked-state semantics and operator-visible recovery paths
- per-run and per-task execution budgets
- conservative rate limiting and cooldown behavior for long-running loops
- pause-on-budget-exhaustion behavior with persisted recovery state

Success criteria:

- risky actions cannot proceed without explicit approval when policy requires it
- interrupted runs can be resumed without losing state or duplicating work
- the user can understand why the system stopped and what action is required
- the system can operate in a conservative usage mode aligned with consumer-plan limits instead of running unbounded loops

Non-goals:

- no large-scale background automation
- no multi-repo coordination

### Milestone 6: Isolated Delivery Workspaces

Objective:

- improve reliability by isolating active work from the primary branch and preserving task-local context

This milestone should deliver:

- worktree-per-task execution for the `coding` profile
- isolated artifacts and research storage per task
- planner-managed merge or rebase policy enforcement
- cleanup and recovery for abandoned task workspaces

Success criteria:

- concurrent or resumed work does not corrupt the main checkout
- each task has a clear workspace boundary and artifact trail
- approved work can be integrated predictably

Non-goals:

- no broad parallel fleet scheduling yet

### Milestone 7: Scaled Coding Throughput

Objective:

- increase throughput only after the single-task loop and isolated delivery model are trustworthy

This milestone should deliver:

- bounded parallel execution for isolated coding tasks
- planner-side scheduling and budget control
- merge queue or integration ordering policy
- policy-based maintainer passes for low-risk improvements

Success criteria:

- parallel work is limited to tasks that are actually isolated
- merge conflicts and reviewer reopenings are managed without losing orchestration control
- throughput increases without degrading completion reliability

Non-goals:

- no claim of general-purpose multi-domain autonomy yet

### Milestone 8: Research Profile

Objective:

- extend the same orchestrator into a second domain where outputs are artifacts rather than code changes

This milestone should deliver:

- `research` profile role instructions and validation policy
- research-specific artifact types, citation expectations, and review criteria
- publishable outputs such as briefs, comparisons, and recommendation memos
- capability-aware handling of web, document, and spreadsheet workflows

Success criteria:

- the system can take a research objective to a reviewed artifact with explicit evidence standards
- the core control plane remains unchanged while profile behavior changes

Non-goals:

- no general business operations automation yet

### Milestone 9: Operations Profile

Objective:

- support bounded operational workflows where correctness, approvals, and auditability matter more than speed

This milestone should deliver:

- `operations` profile role instructions and completion policy
- checklist-driven execution and audit artifacts
- stronger approval requirements for external side effects
- support for selected operational tasks with clear rollback or review boundaries

Success criteria:

- operational runs are narrowly scoped, reviewable, and policy-controlled
- irreversible actions are explicitly gated
- audit trails are sufficient for a human operator to inspect what happened

Non-goals:

- no unconstrained “run my whole business” behavior
- no silent execution across external systems without policy and approval

### Milestone 10: Continuous Objective Management

Objective:

- evolve from a manually invoked manager into a durable objective execution system

This milestone should deliver:

- scheduled or event-triggered runs
- external task sources such as issues, comments, or inboxes
- richer recap delivery and notification channels
- long-lived project memory refinement
- higher-level portfolio or multi-objective supervision

Success criteria:

- the system can keep making progress on long-running objectives without losing context or violating policy
- new intake sources still funnel through the same deterministic control plane

Guardrail:

- automation should expand only after the earlier milestones prove that execution quality and recovery are reliable

## Profile System

The orchestration engine should be domain-agnostic. Domain-specific behavior should be selected through a project profile.

Initial profiles:

- `coding`
  - a team of developers delivering software features
- `research`
  - a team of researchers producing analysis, comparisons, and recommendations
- `operations`
  - a team handling operational workflows such as data tasks, sales support, reporting, and general business execution

The core engine stays the same across profiles. Profiles define:

- specialized role instructions
- artifact types
- validation policy
- workspace isolation strategy
- finalization strategy
- capability requirements

## CLI Entry Point

The system should be exposed as a CLI. The primary onboarding flow starts with initializing the current folder as a managed project workspace.

High-level commands:

- `team init`
- `team run`
- `team run --add [request]`
- `team status`
- `team approve`
- `team deny`
- `team resume`

`team init` should be repo-aware and avoid imposing an application source layout.

## Principles

- The orchestrator is the source of truth.
- Agents propose state transitions; the orchestrator commits them.
- Before implementation, agents should gather the relevant documentation and evaluate existing libraries or framework capabilities.
- Every task must have explicit acceptance criteria before implementation starts.
- Completion requires verification artifacts, not just agent claims.
- Executors are expected to produce the validation evidence required by the active profile.
- The planner acts as the manager for approvals, permissions, and merges.
- The system runs in bounded cycles with budgets and stop conditions.
- Parallel execution is optional and should be added only for isolated tasks.

## System Overview

```mermaid
flowchart TD
    U["User"] --> I["Task Inbox"]
    I --> O["Orchestrator"]
    O --> B["Backlog Store"]
    O --> M["Shared Memory"]
    O --> P["Planner Run"]
    O --> D["Executor Run"]
    O --> R["Reviewer Run"]
    O --> T["Maintainer Run"]
    P --> O
    D --> O
    R --> O
    T --> O
    O --> S["Run Log / Artifacts"]
    O --> C["Short User Recap"]
```

## Core Components

### 1. Orchestrator

Responsibilities:

- load and persist state
- ingest new user tasks
- decide when to invoke each role
- pick the next actionable task
- enforce budgets, retries, and guardrails
- manage approvals, deny lists, and escalation requests
- accept or reject proposed new tasks
- mark tasks as blocked, in progress, done, or reopened
- merge approved work back into the main branch
- produce the final user recap

The orchestrator should be a deterministic TypeScript process. The LLM should not directly own system control flow.

### 1a. Init Workflow

`team init` should:

- inspect the current repository or folder
- create only orchestrator-owned scaffolding
- generate a repo-aware `AGENTS.md`
- determine the active project profile
- start a PRD interview with the user
- verify the required skills, tools, and capabilities for the selected profile
- assess whether the PRD is sufficient for backlog synthesis

It should not create opinionated application directories such as `src/`.

### 1b. Capability Audit

During `team init`, the planner should verify that the environment has the skills and tools required for the selected profile.

The audit should check:

- required local tools are installed
- required Codex skills are available when the workflow depends on them
- required credentials or access patterns are identified
- missing capabilities are surfaced before execution starts

The planner should not start execution if a critical profile capability is missing without either:

- obtaining the missing capability
- switching to a profile-compatible plan
- explicitly asking the user to accept the limitation

### 1d. Global User Profile

The system should maintain a concise global user profile outside the project so `team init` does not keep asking the same preference questions.

Recommended location:

- `~/.team/profile.md`
- `~/.team/preferences.md`

These files are not project state. They should only capture durable user context and recurring defaults.

Examples:

- who the user is and the kinds of projects they typically run
- recurring stack preferences or platform preferences
- common deployment expectations
- preferred artifact style for research or operations outputs
- recurring workflow preferences

Rules:

- keep it succinct and high-signal
- prefer durable preferences over project-specific facts
- never let it override explicit project PRD requirements
- planner may suggest updates when it notices a repeated stable preference
- load only the relevant subset into active context

### 1c. Project Locking

Only one active planner/manager process should control a project at a time.

The orchestrator should acquire a project lock before `team init`, `team run`, or `team resume` starts mutating state.

Lock requirements:

- the lock lives at `.team/manager.lock.json`
- the lock records the active process identity and creation time
- a second manager process must fail fast if a valid lock already exists
- stale locks must be detectable and recoverable

The lock should include:

- `pid`
- `createdAt`
- `updatedAt`
- `command`
- `hostname` or machine identifier when available

Recovery behavior:

- if the lock owner is still active, reject the new manager process
- if the lock appears stale, require explicit takeover or cleanup
- `team status` should surface lock ownership

### 2. Backlog Store

Use a persistent store with a simple initial implementation:

- `.team/backlog.json`
- `.team/memory.json`
- `.team/run-log.jsonl`
- `.team/artifacts/`

The first version can stay file-based. A database is only needed if multiple orchestrators or cross-repo workflows are introduced.

### 2b. Init Scaffold

The `init` command should create only the standard control-plane scaffold:

- `.team/backlog.json`
- `.team/memory.json`
- `.team/run-log.jsonl`
- `.team/research/notes/`
- `.team/research/decisions/`
- `.team/artifacts/`
- `.team/PRD.md`
- `.team/pending-approvals.json`
- `.team/worktrees/`
- `AGENTS.md`

It should not create:

- `src/`
- `apps/`
- `packages/`
- any framework-specific application directory

Those paths belong to the host repository, not the orchestration scaffold.

### 2a. PRD Store

The product requirements document must be a first-class system input.

The PRD is the long-lived source of truth for product intent. The backlog is the executable projection of the PRD plus explicit user requests and review-driven follow-ups.

The orchestrator should always be able to answer:

- which PRD requirements exist
- which tasks map to which requirements
- which requirements are complete, in progress, blocked, deferred, or not yet planned

The system should never rely on the backlog alone to understand product completeness.

The PRD should have one canonical source:

- `.team/PRD.md`

The orchestrator should parse and validate that markdown into an in-memory `PrdRecord` during execution.

### 3. Role Agents

Core roles:

- `planner`
  - scans project state and backlog
  - creates, splits, reprioritizes, or clarifies tasks
- `research`
  - gathers repo docs, package docs, and existing implementation references for a task
  - identifies whether the feature should use an existing library instead of custom implementation
- `executor`
  - performs one task at a time using the active profile's workflow
  - returns changed artifacts, commands/actions run, validation evidence, and completion evidence
- `reviewer`
  - validates acceptance criteria, artifact quality, and profile-specific quality standards
  - either approves or reopens work with concrete follow-ups
- `maintainer`
  - proposes non-blocking improvements such as docs, cleanup, tests, and DX tasks

Profile-specialized executor and reviewer behavior should be configured by profile rather than hard-coded into the engine.

Executor specializations:

- `coding`: `builder`
- `research`: `analyst`
- `operations`: `operator`

Reviewer specializations:

- `coding`: implementation and test reviewer
- `research`: evidence and reasoning reviewer
- `operations`: completion and compliance reviewer

Optional future roles:

- `release-manager`
- `incident-responder`

### 4. Shared Memory

Keep memory small and curated:

- project goal
- current architectural notes
- recent decisions
- known risks
- recurring repo conventions
- recent recap summaries

Memory should be updated by the orchestrator from approved outputs, not written freely by every run.

Project memory and global user memory should remain separate:

- project memory lives in `.team/memory.json`
- user-level memory lives in `~/.team/profile.md` and `~/.team/preferences.md`

The planner should not load these files wholesale into every run. It should extract a short relevant context summary for the current project or task.

### 4a. Research Storage

Research should be stored as explicit artifacts rather than left only in agent transcripts.

Use three layers:

- task research notes
- reusable decision records
- condensed shared memory summaries

Recommended layout:

- `.team/research/notes/<task-id>.md`
- `.team/research/decisions/<decision-id>.md`

Rules:

- task-specific research goes in `notes`
- durable architectural or library choices go in `decisions`
- only short distilled facts should be promoted into `.team/memory.json`

The orchestrator should avoid loading large research docs into active context. It should pass the relevant summary plus file references for the current task.

## Repository Inspection During Init

During `team init`, the tool should inspect the current workspace and capture the project shape before generating guidance.

Examples of useful discoveries:

- whether the repo is a monorepo
- package manager in use
- workspace roots such as `apps/`, `packages/`, `services/`
- test commands if discoverable
- frontend apps that likely need Playwright coverage
- documentation folders
- existing architecture decision record folders

This inspection should inform `AGENTS.md` and the initial PRD interview, but it should not rewrite the host repository structure.

## PRD Model

The PRD is stored canonically as markdown in `.team/PRD.md`. The planner and orchestrator should parse that markdown into a structured in-memory `PrdRecord` for synthesis, reconciliation, and validation.

```ts
export type RequirementStatus =
  | "unplanned"
  | "planned"
  | "in_progress"
  | "satisfied"
  | "blocked"
  | "deferred_pending_customer"
  | "deferred_pending_dependency"
  | "dropped";

export interface RequirementRecord {
  id: string;
  title: string;
  description: string;
  rationale?: string;
  priority: TaskPriority;
  acceptanceCriteria: string[];
  status: RequirementStatus;
  dependsOnRequirementIds: string[];
  taskIds: string[];
  notes?: string;
  deferredReason?: string;
  reevaluationTrigger?: string;
  reevaluateAfter?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrdRecord {
  profile: "coding" | "research" | "operations";
  productName: string;
  objective: string;
  targetUsers: string[];
  keyWorkflows: string[];
  nonGoals: string[];
  constraints: string[];
  completionPolicy: {
    requireDocs: boolean;
    requireMigrations: boolean;
    requireDeployment: boolean;
    requireManualQa: boolean;
    notes?: string;
  };
  requirements: RequirementRecord[];
  readiness: {
    readyForImplementation: boolean;
    missingInformation: string[];
  };
  updatedAt: string;
}
```

### Profile Capability Model

```ts
export interface CapabilityRequirement {
  id: string;
  kind: "tool" | "skill" | "credential" | "access";
  required: boolean;
  description: string;
}

export interface CapabilityCheckResult {
  requirementId: string;
  status: "available" | "missing" | "unknown";
  notes?: string;
}

export interface ProfileDefinition {
  id: "coding" | "research" | "operations";
  requiredCapabilities: CapabilityRequirement[];
  workspaceMode: "git_worktree" | "task_workspace";
  validationMode: "code_validation" | "research_validation" | "ops_validation";
  finalizationMode: "merge" | "publish_artifact" | "complete_operation";
}
```

### PRD Markdown Contract

The PRD markdown should follow a strict lintable format so it can serve as the only source of truth.

Required top-level sections:

- `# Product`
- `# Requirements`

Required product subsections:

- `## Name`
- `## Objective`
- `## Target Users`
- `## Key Workflows`
- `## Non-Goals`
- `## Constraints`
- `## Completion Policy`

Each requirement should use a stable ID and contain:

- `## <requirement-id>: <title>`
- `### Description`
- `### Rationale`
- `### Priority`
- `### Acceptance Criteria`
- `### Dependencies`
- `### Status`

Optional subsections:

- `### Deferred Reason`
- `### Reevaluation Trigger`
- `### Reevaluate After`

The PRD parser/linter should validate:

- required sections exist
- requirement IDs are unique
- statuses are valid
- priorities are valid
- acceptance criteria are present
- dependency references point to existing requirement IDs
- completion policy fields are present

### Requirement Traceability Rules

Each non-trivial task should link back to one of:

- a PRD requirement
- a user-created task
- a reviewer finding caused by active work
- a bounded maintainer improvement explicitly admitted by policy

Tasks should also reference task-level research artifacts when implementation depends on non-trivial technical choices.

For PRD-derived work, traceability is mandatory:

- every requirement should reference zero or more tasks
- every task derived from the PRD should reference one or more requirement IDs
- the planner should update requirement status based on backlog progress

## Backlog Model

Each task is a stateful object with explicit lifecycle fields.

```ts
export type TaskStatus =
  | "todo"
  | "ready"
  | "in_progress"
  | "in_review"
  | "blocked"
  | "done"
  | "cancelled";

export type TaskSource = "user" | "planner" | "reviewer" | "maintainer";

export type TaskPriority = "critical" | "high" | "medium" | "low";

export interface TaskArtifact {
  kind:
    | "diff"
    | "log"
    | "test_result"
    | "browser_trace"
    | "doc"
    | "preview"
    | "note"
    | "report"
    | "dataset"
    | "checklist"
    | "audit_record";
  path?: string;
  summary: string;
}

export interface TaskRecord {
  id: string;
  title: string;
  description: string;
  source: TaskSource;
  status: TaskStatus;
  priority: TaskPriority;
  ownerRole?: "planner" | "executor" | "reviewer" | "maintainer";
  dependencies: string[];
  acceptanceCriteria: string[];
  labels: string[];
  blockedReason?: string;
  deferredReason?: string;
  reevaluationTrigger?: string;
  reevaluateAfter?: string;
  parentTaskId?: string;
  requirementIds: string[];
  researchNotePath?: string;
  workspacePath?: string;
  artifacts: TaskArtifact[];
  attemptCount: number;
  lastOutcome?: string;
  createdAt: string;
  updatedAt: string;
}
```

### Task Lifecycle Rules

- `todo`: captured but not yet clarified enough to execute
- `ready`: actionable and dependency-clean
- `in_progress`: assigned to the profile executor
- `in_review`: implementation completed, awaiting `reviewer`
- `blocked`: cannot proceed due to missing input or failing dependency
- `done`: accepted by orchestrator after successful review
- `cancelled`: explicitly dropped as invalid, duplicate, or no longer relevant

### Actionable Task Definition

A task is actionable only if:

- status is `ready`
- dependencies are all `done`
- acceptance criteria are non-empty
- task is not blocked
- retry budget is not exhausted

## Control Plane File Schemas

The `.team/` directory should use explicit structured files.

### `.team/pending-approvals.json`

```ts
export interface ApprovalRecord {
  id: string;
  status: "pending" | "approved" | "denied" | "expired";
  requestedByTaskId?: string;
  action: string;
  justification: string;
  riskLevel: "low" | "medium" | "high";
  command?: string;
  intent?: string;
  createdAt: string;
  resolvedAt?: string;
  resolutionReason?: string;
}

export interface PendingApprovalsFile {
  approvals: ApprovalRecord[];
}
```

### `.team/run-state.json`

```ts
export interface PersistedRunState extends RunState {
  lastError?: {
    type:
      | "tool_failure"
      | "test_failure"
      | "approval_blockage"
      | "merge_conflict"
      | "planner_ambiguity"
      | "invalid_state";
    message: string;
    taskId?: string;
    recordedAt: string;
  };
}
```

### `.team/worktrees.json`

```ts
export interface WorktreeRecord {
  taskId: string;
  branchName: string;
  path: string;
  baseBranch: string;
  status: "active" | "pending_merge" | "merged" | "cleanup_pending" | "cleaned";
  createdAt: string;
  updatedAt: string;
}

export interface WorktreesFile {
  worktrees: WorktreeRecord[];
}
```

### `.team/capabilities.json`

```ts
export interface CapabilityAuditFile {
  profile: "coding" | "research" | "operations";
  checkedAt: string;
  requirements: CapabilityCheckResult[];
}
```

### `.team/manager.lock.json`

```ts
export interface ManagerLockFile {
  pid: number;
  command: "init" | "run" | "resume";
  createdAt: string;
  updatedAt: string;
  hostname?: string;
}
```

### Validation Policy

Validation requirements should be profile-specific.

Common rule:

- every completed task must include validation evidence appropriate to the active profile

Coding profile defaults:

- add or update unit tests for the changed behavior
- add or update end-to-end browser tests for user-visible flows
- prefer Playwright for browser validation
- avoid mocks when exercising behavior that can be validated with real runtime code

Research profile defaults:

- verify source quality and traceability
- verify that important claims are supported
- verify that output addresses the request and key edge cases or alternatives

Operations profile defaults:

- verify task completion against an explicit checklist
- verify data or record correctness where applicable
- verify policy or process compliance

Exceptions should be explicit and recorded in the task outcome, for example:

- infra-only changes with no runtime path to validate
- emergency fixes where browser coverage is temporarily deferred
- legacy areas where no test harness exists yet and a follow-up task is created

### Deferred Requirement Policy

Deferral must be explicit and reversible.

Allowed deferred states:

- `deferred_pending_customer`
- `deferred_pending_dependency`

Each deferred requirement must include:

- explicit reason
- reevaluation trigger
- optional reevaluation date
- linked blocking requirement or missing customer information

The planner must periodically reevaluate deferred requirements and either:

- reactivate them into planning
- keep them deferred with an updated rationale
- drop them explicitly

## Shared Memory Model

```ts
export interface MemoryRecord {
  projectGoal: string;
  architectureNotes: string[];
  decisions: Array<{
    id: string;
    summary: string;
    rationale: string;
    createdAt: string;
  }>;
  risks: string[];
  conventions: string[];
  researchSummaries: Array<{
    sourceTaskId?: string;
    sourceDecisionId?: string;
    summary: string;
  }>;
  recentRecaps: Array<{
    createdAt: string;
    summary: string;
  }>;
}
```

## Global User Memory

Use two concise markdown files:

- `~/.team/profile.md`
  - who the user is, what kinds of projects they run, and stable background context
- `~/.team/preferences.md`
  - recurring preferences and defaults

Suggested `profile.md` contents:

- short bio/context
- common project types
- recurring domains or business context
- stable working style notes

Suggested `preferences.md` contents:

- preferred stack notes
- preferred merge or deployment defaults
- preferred output style
- recurring workflow preferences

Both files should stay intentionally small. They are for recurring context, not long-form memory.

## Context Distillation Rule

Global user memory should enter agent context only through a short distilled summary.

Rules:

- never inject the full files by default
- planner should extract only lines relevant to the current project or task
- distilled user context should be short, factual, and preference-oriented
- project PRD and explicit user instructions always override global user memory

## Agent Contracts

Every role run must return structured output. Free-form text is allowed only in explanation fields.

Workers may emit intermediate progress updates, but any request for clarification or decision should use a structured interruption packet so the planner can handle it deterministically.

### Worker Interruption Output

```ts
export interface WorkerInterruption {
  status: "needs_planner_input";
  taskId: string;
  question: string;
  blockingImpact: string;
  canContinueWithAssumption: boolean;
  recommendedAssumption?: string;
  optionsConsidered?: string[];
}
```

Interruption rules:

- only the planner may ask the user follow-up questions
- workers may ask the planner for clarification through `needs_planner_input`
- planner should answer from existing context when possible
- if the planner cannot answer responsibly, it may ask the user or defer the requirement
- after clarification, the planner should resume or restart the worker with updated context

### Planner Output

```ts
export interface PlannerOutput {
  summary: string;
  approvalRequests: Array<{
    id: string;
    action: string;
    justification: string;
    riskLevel: "low" | "medium" | "high";
    command?: string;
  }>;
  requirementUpdates: Array<{
    requirementId: string;
    status?: RequirementStatus;
    notes?: string;
    deferredReason?: string;
    reevaluationTrigger?: string;
    reevaluateAfter?: string;
  }>;
  proposedTasks: Array<{
    title: string;
    description: string;
    priority: TaskPriority;
    dependencies: string[];
    acceptanceCriteria: string[];
    labels: string[];
    requirementIds: string[];
    parentTaskId?: string;
  }>;
  taskUpdates: Array<{
    taskId: string;
    priority?: TaskPriority;
    description?: string;
    acceptanceCriteria?: string[];
    status?: Extract<TaskStatus, "todo" | "ready" | "blocked" | "cancelled">;
    blockedReason?: string;
  }>;
  risks: string[];
}
```

### PRD Assessment Output

```ts
export interface PrdAssessmentOutput {
  summary: string;
  readyForImplementation: boolean;
  missingInformation: string[];
  followUpQuestions: string[];
  requirementGaps: string[];
  deferredRequirements: string[];
}
```

### Builder Output

```ts
export interface BuilderOutput {
  taskId: string;
  summary: string;
  completed: boolean;
  researchUsed: Array<{
    source: string;
    summary: string;
  }>;
  changedFiles: string[];
  commandsRun: string[];
  testsAddedOrUpdated: string[];
  artifacts: TaskArtifact[];
  followUpTasks: Array<{
    title: string;
    description: string;
    priority: TaskPriority;
    acceptanceCriteria: string[];
    labels: string[];
    requirementIds: string[];
  }>;
  blockers: string[];
}
```

### Reviewer Output

```ts
export interface ReviewerOutput {
  taskId: string;
  verdict: "approved" | "rejected" | "needs_follow_up";
  summary: string;
  findings: Array<{
    severity: "critical" | "high" | "medium" | "low";
    description: string;
    suggestedTask?: {
      title: string;
      description: string;
      priority: TaskPriority;
      acceptanceCriteria: string[];
      labels: string[];
      requirementIds: string[];
    };
  }>;
  verification: {
    commandsRun: string[];
    checksPassed: string[];
    checksFailed: string[];
    testAssessment: Array<{
      testFile: string;
      verdict: "meaningful" | "weak" | "fake" | "missing";
      notes: string;
    }>;
  };
}
```

### Research Output

```ts
export interface ResearchOutput {
  taskId: string;
  summary: string;
  notePath: string;
  promotedDecisionIds: string[];
  docsReviewed: Array<{
    source: string;
    relevance: string;
  }>;
  existingOptions: Array<{
    name: string;
    type: "repo_code" | "dependency" | "platform_feature" | "library";
    recommendation: "use" | "consider" | "reject";
    rationale: string;
  }>;
  implementationGuidance: string[];
  missingInformation: string[];
}
```

### Research Note Template

Each task research note should capture:

- task ID
- linked requirement IDs
- short task objective
- docs reviewed
- repo references inspected
- existing libraries or platform capabilities considered
- recommendation: use existing implementation or build custom
- rationale
- risks or unknowns

Suggested template:

```md
# Research: <task-id>

## Context
- Task:
- Requirements:
- Objective:

## Docs Reviewed
- <source>: <why it matters>

## Existing Options
- <option>: use / consider / reject
  - rationale:

## Recommendation
<short implementation recommendation>

## Risks
- <risk>
```

### Decision Record Template

Decision records should be created only when the conclusion is likely to matter beyond a single task.

Examples:

- choosing a framework capability over a new dependency
- adopting a testing pattern
- selecting a data-access approach
- rejecting a library for project-wide reasons

Suggested template:

```md
# Decision: <decision-id>

## Summary
<decision>

## Context
<why this choice was needed>

## Options Considered
- <option>
- <option>

## Decision
<chosen approach>

## Consequences
- <positive>
- <tradeoff>
```

### Maintainer Output

```ts
export interface MaintainerOutput {
  summary: string;
  proposedTasks: Array<{
    title: string;
    description: string;
    priority: TaskPriority;
    acceptanceCriteria: string[];
    labels: string[];
    requirementIds: string[];
  }>;
  rationale: string[];
}
```

### Recap Output

```ts
export interface RunRecap {
  summary: string;
  completedTaskIds: string[];
  remainingBlockedTaskIds: string[];
  satisfiedRequirementIds: string[];
  blockedRequirementIds: string[];
  notableChanges: string[];
  residualRisks: string[];
}
```

## Orchestrator State Machine

```ts
export type RunPhase =
  | "ingest"
  | "plan"
  | "awaiting_approval"
  | "research"
  | "select"
  | "build"
  | "review"
  | "maintain"
  | "recap"
  | "idle";

export interface RunState {
  runId: string;
  phase: RunPhase;
  startedAt: string;
  updatedAt: string;
  completedTaskIds: string[];
  spawnedTaskCount: number;
  cycleCount: number;
  lastPlannerRunAt?: string;
  lastMaintainerRunAt?: string;
  activeWorktreeTaskIds?: string[];
  pendingApprovalIds?: string[];
}
```

## PRD Interview And Sufficiency Gate

After `team init`, the planner should ask the user structured product questions conversationally, build `.team/PRD.md`, and validate it through the PRD parser/linter as an internal implementation detail.

The interview should cover at least:

- product name
- product goal
- target users
- main workflows
- v1 scope
- non-goals
- technical or business constraints
- explicit acceptance criteria for major requirements

Before backlog synthesis starts, the planner should perform an internal PRD sufficiency assessment.

Minimum bar for `readyForImplementation`:

- objective is clear
- target user is identified
- main workflows are described
- v1 scope is bounded
- major requirements have acceptance criteria
- major unknowns are identified
- enough implementation research has been done that the planner can proceed without requiring more user input
- remaining unknowns are resolvable by the planner because the customer objective is clear enough to make a reasonable product or technical decision

If the PRD is not sufficient, the planner should ask focused follow-up questions and defer task synthesis until the missing information is resolved or explicitly accepted as a risk.

When the planner believes the PRD is sufficient, it should explicitly ask the user whether to begin implementation or continue refining the PRD.

## Intake Policy

The planner should treat intake as complete only when it can confidently convert the request into implementable requirements without expecting more user clarification during execution.

Intake completion criteria:

- the customer goal is clear
- enough implementation research has been completed to identify a credible execution path
- acceptance criteria are concrete enough to test
- unresolved unknowns can be decided by the planner from project context and customer objective

If this bar is not met, the planner should keep asking follow-up questions or explicitly defer the affected requirement.

## Planning And Reconciliation Phases

The planner has two distinct jobs:

1. backlog synthesis
2. backlog reconciliation

### Backlog Synthesis

When a PRD is added or materially changed, the planner should:

- read the PRD
- break requirements into executable tasks
- define acceptance criteria at task level
- include testing expectations in acceptance criteria where relevant
- identify research requirements for unfamiliar domains, libraries, or product surfaces
- establish dependencies
- attach `requirementIds`
- mark requirements as `planned` or `in_progress`

This creates the initial executable backlog from the product definition.

### Backlog Reconciliation

At defined checkpoints, the planner should compare:

- PRD requirements
- current backlog
- implementation status
- recent reviewer findings
- recent user requests

The planner can then:

- create missing tasks for uncovered requirements
- split oversized tasks
- cancel obsolete tasks
- block tasks whose requirement is blocked
- defer requirements whose missing details or dependencies prevent safe execution
- update requirement status
- identify gaps between shipped behavior and the PRD

The planner should also reuse existing decision records where possible instead of re-researching the same architectural question.

This prevents drift between product intent and execution.

## Profile Definitions

### Coding Profile

- executor specialization: `builder`
- reviewer focus: code quality, regressions, meaningful tests, browser validation, merge readiness
- workspace isolation: git worktree
- finalization: merge approved work into the main branch
- capability examples:
  - package manager
  - test runner
  - git
  - Playwright when UI validation is required
  - deployment tooling if deployment is in scope

### Research Profile

- executor specialization: `analyst`
- reviewer focus: source quality, reasoning quality, completeness, contradiction detection, recommendation quality
- workspace isolation: task workspace
- finalization: publish approved report, memo, or recommendation artifact
- capability examples:
  - document tooling
  - web/documentation access if permitted
  - spreadsheet or data tools when required
  - citation or source-tracking support

### Operations Profile

- executor specialization: `operator`
- reviewer focus: completion accuracy, checklist compliance, data correctness, auditability
- workspace isolation: task workspace
- finalization: completed operation with artifact trail and summary
- capability examples:
  - spreadsheet/data tooling
  - CRM or admin system access
  - export/import tooling
  - any project-specific operational scripts or integrations

### Main Loop

```ts
while (true) {
  ingestUserTasks();

  if (shouldRunPlanner()) {
    runPlanner();
    applyPlannerChanges();
  }

  if (hasPendingApprovals()) {
    phase = "awaiting_approval";
    break;
  }

  const nextTask = selectNextActionableTask();
  if (!nextTask) {
    if (shouldRunMaintainer()) {
      runMaintainer();
      applyMaintainerChanges();
      continue;
    }

    if (hasOnlyBlockedOrDoneTasks()) {
      break;
    }

    if (shouldReplan()) {
      continue;
    }

    break;
  }

  runResearch(nextTask);
  applyResearchResult(nextTask);

  if (workerNeedsPlannerInput()) {
    resolveWorkerQuestionThroughPlanner();
    continue;
  }

  runExecutor(nextTask);
  applyExecutorResult(nextTask);

  if (workerNeedsPlannerInput()) {
    resolveWorkerQuestionThroughPlanner();
    continue;
  }

  runReviewer(nextTask);
  applyReviewerResult(nextTask);

  if (workerNeedsPlannerInput()) {
    resolveWorkerQuestionThroughPlanner();
    continue;
  }

  if (budgetExceeded()) {
    break;
  }
}

emitRecap();
```

### Recommended Phase Triggers

- run planner synthesis when the PRD is first created or updated
- run planner reconciliation at the start of a run
- rerun reconciliation after major reviewer findings
- rerun reconciliation when backlog falls below a threshold of actionable work

## Selection Policy

Task selection should be deterministic. Start with this ordering:

1. highest priority
2. fewest unresolved dependencies
3. lowest attempt count
4. oldest updated timestamp

Hard rules:

- never build a task without acceptance criteria
- never build a PRD-derived task without `requirementIds`
- never build a task before gathering the relevant docs and evaluating existing implementation options
- never accept implementation work without test evidence unless the task is explicitly exempt
- never allow a non-planner role to request elevated permissions directly
- never let planner-created tasks grow without a cap

### Coding Profile Validation Rules

For code that changes runtime behavior:

- unit tests must pass
- browser tests must pass for affected user-facing flows
- reviewer must inspect whether tests exercise real behavior and failure modes

The reviewer should reject work if any of these are true:

- tests are missing without explicit exemption
- tests only assert mocked or trivial behavior
- browser tests are absent for changed UI flows
- tests pass but do not cover the acceptance criteria
- test code appears tailored to pass regardless of implementation correctness

### Test Quality Definitions

- `meaningful`
  - tests exercise behavior a real user or caller depends on, and would fail if the implementation were broken
- `weak`
  - tests cover only a simple happy path and miss important edge cases or failure modes
- `fake`
  - tests rely on mocks or scaffolding in a way that lets them pass even if the real functionality is not implemented for the user
- `missing`
  - required test coverage is absent

### Fake Test Remediation Rule

If the reviewer marks a test as `fake`, the orchestrator should route remediation back to the coding executor (`builder`).

Blocking rule:

- if fake tests affect the task's required acceptance criteria, the original task is not done
- the orchestrator should reopen the task or create a linked builder remediation task

Non-blocking rule:

- if fake tests are adjacent but not required for current acceptance, create a linked builder follow-up task

In both cases, the reviewer should emit a concrete builder-facing remediation task with:

- the affected test files
- why the tests are fake or weak
- what real behavior must be exercised instead

### Non-Coding Validation Guidance

Research reviewer should reject work if:

- important claims lack supporting evidence
- sources are low quality or irrelevant
- the output ignores meaningful alternatives or edge cases
- conclusions are not justified by the gathered material

Operations reviewer should reject work if:

- completion evidence is missing
- checklist items are incomplete
- data or record updates cannot be verified
- required audit trail information is absent

## Command And Permission Policy

The planner is the only role allowed to broker privileged actions.

Role policy:

- `research`, `executor`, `reviewer`, and `maintainer` may propose actions
- only `planner` may approve, deny, or escalate those actions
- the user approves only planner-submitted approval requests

Command classes:

- auto-allow
  - read-only file inspection
  - formatting
  - local test execution
  - worktree creation and cleanup
- approval-required
  - dependency installation
  - networked package fetches
  - destructive git actions
  - external deployment actions
  - commands that modify environment or secrets
- deny-by-default
  - force push
  - broad recursive deletion
  - credential exfiltration patterns
  - arbitrary shell evaluation from untrusted content

The planner should persist pending approvals in `.team/pending-approvals.json`.

### Approval State Model

Each approval record should include:

- `id`
- `status`: `pending` | `approved` | `denied` | `expired`
- `requestedByTaskId`
- `action`
- `justification`
- `riskLevel`
- `command` or `intent`
- `createdAt`
- `resolvedAt`
- `resolutionReason`

Approval behavior:

- approvals are granted per intent, not by broad capability
- planner may batch closely related commands under one intent when the justification is shared
- denied approvals may be re-requested only if the planner changes the plan or justification materially
- pending approvals may expire after a configurable timeout and return the run to replanning

## Guardrails

### Run Budgets

Per run:

- max total cycles
- max planner invocations
- max maintainer invocations
- max tasks spawned by non-user agents
- max retries per task
- max wall-clock duration

### Admission Rules For New Tasks

Only admit a new task if one of the following is true:

- it maps to an uncovered PRD requirement
- it unblocks an active user task
- it is required to satisfy an explicit acceptance criterion
- it fixes a regression introduced by current work
- it addresses a concrete reviewer finding
- it is a bounded maintenance item under a configured threshold

Reject:

- vague “nice to have” tasks
- recursive cleanup chains
- duplicate tasks
- unbounded refactor proposals

Planner and reviewer should also create follow-up tasks for:

- missing profile-required validation coverage
- flaky or unreliable validation flows
- weak or fake coding tests that need replacement
- missing research into existing libraries or platform capabilities

## Worktree Parallelism Policy

Parallel execution should use isolated git worktrees, not shared mutable workspaces.

Rules:

- planner creates one worktree per task under `.team/worktrees/<task-id>` using branch name `team/<task-name>`
- each active builder task owns exactly one worktree
- reviewer validates the result from that worktree or its branch artifact
- planner is the only role allowed to merge approved work into the main branch
- if merge or rebase conflicts occur, planner creates a builder remediation task
- reviewer rechecks conflict-resolution work when behavior changed
- partially approved work remains in its worktree until the full task passes review and is merged
- worktrees are cleaned up only after merge is complete and conflicts are resolved
- if the base branch moves, reviewer should flag that in review so the builder can reconcile the work with the new base

Version 1 may execute sequentially while still using the same worktree abstraction.

For non-coding profiles, the equivalent abstraction is a per-task workspace directory rather than a git worktree.

### Merge Strategy

- planner merges only after reviewer approval and passing required validation
- default strategy should be a non-fast-forward merge or squash merge chosen once per project
- the chosen merge strategy should be recorded in the PRD or repo configuration
- planner should not merge partially approved work

### Conflict Resolution Policy

- the original builder should resolve merge or rebase conflicts when possible
- after conflict resolution, the builder must rerun relevant tests and confirm the task behavior still exists
- reviewer should verify both:
  - the conflict resolution did not erase the intended functionality
  - the task still satisfies its acceptance criteria on the updated base

## Stop Conditions

The orchestrator should stop when any of these are true:

- no actionable tasks remain
- only blocked, cancelled, or done tasks remain
- run budget is exhausted
- user intervention is required

The backlog is considered drained when there are no `ready`, `in_progress`, or `in_review` tasks and no valid planner-maintainer proposals remain.

Product execution is considered complete only when every PRD requirement is one of:

- `satisfied`
- `blocked`
- `deferred_pending_customer`
- `deferred_pending_dependency`
- `dropped`

The orchestrator should not report the product as done if requirements remain `unplanned`, `planned`, or `in_progress`.

## User Interaction Model

The user can:

- introduce new requests through planner-managed intake
- cancel or pause tasks
- approve or reject blocked-task escalation
- receive a short recap at the end of a run

The user should not need to manage agent-to-agent coordination.

The planner should decide whether new user input changes:

- the PRD
- an existing requirement
- a new requirement
- an executable task
- a deferred item that should be reconsidered

The planner is also the only role allowed to interact directly with the user for clarification during execution.

For `team status`, the default output should stay concise:

- current phase
- active roles

The status output should also include the active profile.

Use `--all` to show the broader operator view:

- actionable tasks
- blocked and deferred requirements
- pending approvals
- active worktrees
- last validation results
- recent failures

## Codex TS SDK Integration

Use one SDK wrapper per role with:

- role-specific system prompt
- structured output schema
- tool policy for that role
- run timeout
- event logging

Tool expectations by role:

- `research`: repo read access, documentation access, dependency manifest inspection
- `executor`: profile-specific execution tools
- `reviewer`: profile-specific validation tools and artifact inspection
- `planner`: repo read access, backlog/PRD context, approval management, worktree management, merge control
- `maintainer`: read access, optional test execution for validation of proposed follow-ups

Suggested abstraction:

```ts
export interface AgentRunInput {
  role: "planner" | "research" | "executor" | "reviewer" | "maintainer";
  objective: string;
  prd: PrdRecord;
  backlog: TaskRecord[];
  memory: MemoryRecord;
  targetTask?: TaskRecord;
}

export interface AgentClient {
  runPlanner(input: AgentRunInput): Promise<PlannerOutput>;
  runResearch(input: AgentRunInput): Promise<ResearchOutput>;
  runExecutor(input: AgentRunInput): Promise<BuilderOutput>;
  runReviewer(input: AgentRunInput): Promise<ReviewerOutput>;
  runMaintainer(input: AgentRunInput): Promise<MaintainerOutput>;
}
```

Implementation notes:

- use SDK-enforced schemas where possible
- store raw run transcripts for auditability
- extract a compact summary into the official run log
- keep prompts on disk and version them
- persist research notes and reusable decision records as separate artifacts

## Prompt Strategy

Each role prompt should include:

- project goal
- PRD requirements relevant to the run
- operating constraints
- definition of success for that role
- forbidden behaviors
- required output schema

Example role constraints:

- `planner`: do not generate tasks without concrete acceptance criteria or clear requirement traceability
- `planner`: answer worker clarification requests from existing context when possible, and only ask the user when necessary
- `research`: gather the relevant docs first and prefer existing library or platform capabilities when they fit the requirement
- `executor`: follow the active profile's validation and artifact requirements before marking work complete
- `reviewer`: convert rejections into precise actionable findings and apply the active profile's validation standards
- `maintainer`: propose only bounded improvements with clear value

## AGENTS.md Responsibilities

The generated `AGENTS.md` should describe the standard workspace contract for all agents working in the repo.

It should include:

- the control-plane folder map
- which files are sources of truth
- PRD -> requirement -> task traceability rules
- research-before-building expectations
- quality bar for implementation
- profile-specific validation expectations
- profile-specific tool and skill requirements
- repo-specific notes discovered during init
- planner-managed permission policy
- worktree and merge ownership rules
- `.team/` folder map

For monorepos or existing repos, it should also record discovered structure such as:

- workspace roots
- app/package locations
- package manager
- likely test commands
- likely frontend surfaces

## Event Log

Log each transition as append-only JSONL:

```ts
export interface RunEvent {
  timestamp: string;
  runId: string;
  type:
    | "task_ingested"
    | "task_updated"
    | "planner_ran"
    | "research_ran"
    | "executor_ran"
    | "reviewer_ran"
    | "maintainer_ran"
    | "task_done"
    | "task_blocked"
    | "recap_emitted";
  taskId?: string;
  summary: string;
}
```

This is required for recap generation and postmortem debugging.

## Failure Recovery Model

Failure classes should be explicit:

- tool failure
- test failure
- approval blockage
- merge or rebase conflict
- planner ambiguity
- invalid or corrupted `.team` state

Recovery expectations:

- tool failure
  - retry if transient, otherwise create a blocker or approval request
- test failure
  - return task to the appropriate executor with concrete failing evidence
- approval blockage
  - pause run until `team approve` or `team deny`
- merge or rebase conflict
  - route to original coding executor when possible, then rerun validation
- planner ambiguity
  - request user clarification or defer the requirement
- invalid `.team` state
  - fail fast and surface a repair requirement before continuing
- stale manager lock
  - require explicit takeover or cleanup before continuing

## Dependency Evaluation Guidelines

Dependency decisions should remain project-specific, but the planner and research roles should apply a common baseline.

General guidance:

- prefer existing platform or framework capability when it is sufficient
- prefer existing repo dependencies before adding a new one
- evaluate maturity, maintenance quality, and ecosystem fit
- evaluate runtime, bundle, and operational impact
- record important adoption or rejection decisions in research notes or decision records
- default to built-in platform or framework features when they are sufficient and materially reduce dependency surface

## File Layout

```text
AGENTS.md
.team/
  PRD.md
  backlog.json
  memory.json
  run-log.jsonl
  run-state.json
  capabilities.json
  manager.lock.json
  pending-approvals.json
  worktrees.json
  research/
    notes/
    decisions/
  artifacts/
  worktrees/
tooling/
  agents/
    prompts/
      planner.md
      research.md
      executor.md
      reviewer.md
      maintainer.md
  orchestrator/
    run-loop.ts
    selection.ts
    transitions.ts
    guardrails.ts
  state/
    prd-store.ts
    backlog-store.ts
    memory-store.ts
    research-store.ts
    run-log.ts
  schemas/
    prd.ts
    task.ts
    memory.ts
    outputs.ts
    events.ts
  recap/
    summarize.ts
  index.ts
~/.team/
  profile.md
  preferences.md
```

## Version Strategy

### Version 1

Version 1 is Milestones 1 through 5.

It should prove one core claim:

- given a coding objective in one repo, the system can convert it into a validated PRD, synthesize executable work, complete tasks one at a time, verify them, and stop safely when blocked or awaiting approval

Version 1 should support:

- repo-aware `team init`
- `.team/` control-plane scaffold and persistent JSON state
- manager lock and recovery semantics
- repo inspection for existing repos and monorepos
- profile selection during init
- lightweight capability preflight for the selected profile
- planner-managed PRD interview
- PRD markdown parsing, structural validation, and sufficiency assessment
- planner synthesis from PRD into executable tasks
- planner-managed intake for new user requests
- planner reconciliation against PRD and codebase state
- targeted research before implementation when needed
- sequential executor-reviewer loop for the `coding` profile
- planner-managed approvals, denials, and escalation requests
- configurable per-run and per-task budgets
- conservative rate limiting for background execution
- lightweight project memory for decisions and recaps
- recap generation and resume support

Version 1 explicitly excludes:

- `research` or `operations` execution as production-ready profiles
- parallel builders
- worktree-per-task execution as a hard requirement
- autonomous deployment
- external task sources such as Slack, email, or issue comments
- scheduled runs
- unbounded maintenance scans

### Version 2

Version 2 is Milestones 6 and 7.

It should focus on higher coding reliability and throughput, not broader domain coverage.

Version 2 should support:

- isolated worktree-per-task execution
- planner-managed merge or integration policy
- bounded parallel execution for isolated coding tasks
- policy-based maintainer passes
- stronger artifact isolation and recovery for abandoned workspaces

Version 2 should still avoid:

- broad claims of general multi-domain autonomy
- background automation without strong policy controls

### Version 3

Version 3 is Milestone 8.

It should introduce the `research` profile using the same control plane:

- research-specific planner, executor, and reviewer behavior
- evidence-backed report generation
- profile-specific validation and artifact publishing

### Version 4

Version 4 is Milestones 9 and 10.

It should expand into bounded operational workflows and then durable ongoing objective management:

- `operations` profile with explicit approval and audit requirements
- scheduled or event-triggered runs
- external intake sources
- richer recap and notification channels
- longer-lived objective supervision across repeated runs

## Recommended Build Order

1. define schemas and state stores
2. add repo inspection and `team init` scaffold generation
3. implement orchestrator loop without LLM calls using fixtures
4. add `team status`, `team resume`, and lock recovery behavior
5. add profile selection and lightweight capability preflight
6. add planner-driven PRD interview, markdown parser/validation, and sufficiency assessment
7. add PRD ingestion and backlog synthesis for the `coding` profile
8. add planner reconciliation and source attribution
9. add targeted coding research pass
10. add coding executor role
11. add coding reviewer role
12. add planner approval, denial, and escalation enforcement
13. add recap generation, lightweight project memory, and resume behavior
14. add worktree isolation for coding tasks
15. add bounded parallel coding execution and maintainer passes
16. add `research` profile behavior
17. add `operations` profile behavior
17. add trigger, schedule, and external intake support

## CLI Command Specifications

### `team init`

Purpose:

- initialize the current folder for team orchestration without changing application layout

Behavior:

- inspects the repo
- creates `.team/` scaffold
- generates or updates `AGENTS.md`
- loads the global user profile if available
- determines the active profile
- audits required tools and skills for that profile
- starts planner-managed PRD interview
- writes `.team/PRD.md`
- validates `.team/PRD.md` through the PRD parser/linter

Arguments and options:

- `--force`
  - overwrite existing `.team/` control files if present
- `--non-interactive`
  - fail if required PRD inputs are missing
- `--from-prd <path>`
  - seed initialization from an existing markdown PRD

Outputs:

- created file list
- repo inspection summary
- applied user profile defaults
- profile selection result
- capability audit result
- manager lock acquisition result
- PRD readiness result
- PRD lint/validation result

Side effects:

- writes files under `.team/`
- writes `AGENTS.md`
- may update `~/.team/profile.md` or `~/.team/preferences.md` if the user confirms stable new context or preferences

Failure modes:

- existing scaffold without `--force`
- missing critical profile capabilities
- active manager lock already held by another process
- insufficient PRD information in non-interactive mode
- unsupported repository state

### `team run`

Purpose:

- execute the main manager loop for refinement and implementation

Behavior:

- acquires the project manager lock
- loads PRD, backlog, memory, approvals, and active worktrees
- invokes planner
- accepts optional new user input
- if `--add` is used, enters explicit intake mode for new work
- planner decides whether the input changes PRD, requirements, tasks, or deferred items
- pauses if approval is required
- runs research, executor, reviewer, and maintainer according to the active profile
- emits recap when stopped

Arguments and options:

- `--once`
  - run a single bounded cycle
- `--continuous`
  - keep reconciling until stop conditions or user interruption
- `--add [request]`
  - enter interactive intake mode for a new feature, requirement, or task
- `--parallel <n>`
  - maximum concurrent task worktrees
- `--resume`
  - continue the last interrupted run
- `--json`
  - stream structured run events

Flag semantics:

- `--once` and `--continuous` are mutually exclusive
- `--parallel` defaults to `1`
- `--resume` cannot be combined with `--add`
- if no mode flag is provided, default to one bounded managed cycle
- `team run --add "request"` should seed the intake conversation with that request

Outputs:

- run summary
- PRD and backlog updates accepted by planner
- task transitions
- pending approvals
- recap

Failure modes:

- invalid state files
- active manager lock already held by another process
- unresolved approval needed
- unavailable worktree branch base

### `team status`

Purpose:

- inspect current orchestration state

Behavior:

- reads `.team/` state files
- summarizes backlog, requirements, approvals, and active worktrees

Arguments and options:

- `--json`
  - machine-readable status
- `--verbose`
  - include per-task details
- `--all`
  - show the full operator view instead of the concise default

Outputs:

- run phase
- active roles

Additional `--all` output:

- manager lock owner
- actionable tasks
- blocked and deferred requirements
- pending approvals
- active worktrees
- last validation results
- recent failures

### `team approve`

Purpose:

- approve a pending planner-submitted action

Behavior:

- marks an approval request as approved
- unblocks the run on next `team run` or `team resume`

Arguments and options:

- `<approval-id>`
- `--all`

Outputs:

- approved request summary

### `team deny`

Purpose:

- reject a pending planner-submitted action

Behavior:

- marks an approval request as denied
- planner must replan around denial or surface blockage

Arguments and options:

- `<approval-id>`
- `--reason <text>`

Outputs:

- denied request summary

### `team resume`

Purpose:

- continue the latest paused or interrupted run

Behavior:

- restores run state
- resumes from pending phase if possible

Arguments and options:

- `--run-id <id>`
- `--json`

Outputs:

- resumed phase
- updated run summary

## Open Questions

- Which events should wake the orchestrator automatically?
- Should user tasks always outrank planner-created tasks?
- Should blocked tasks pause the whole run or only the affected branch of work?
- When parallelism is added, will each task run in a separate worktree?
- Should PRD changes reopen previously satisfied requirements automatically?

## Recommendation

Implement v1 as a single long-lived local process with sequential role execution and strict schemas. If that loop is reliable, add scheduling next. Add parallel builders only after workspace isolation is designed.
