import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { Context, Effect, Layer, Schema } from "effect";
import { ModelRunner, type ModelRunnerApi } from "./model-runner.js";
import {
  BacklogFileSchema,
  CapabilityAuditFileSchema,
  DEFAULT_PROFILE,
  InitSummarySchema,
  ManagerLockFileSchema,
  MemoryRecordSchema,
  PendingApprovalsFileSchema,
  PersistedRunStateSchema,
  RepoInspectionSchema,
  ResumeSummarySchema,
  RunLogEventSchema,
  StatusSummarySchema,
  WorktreesFileSchema,
  type CapabilityAuditFile,
  type InitSummary,
  type ManagerLockFile,
  type PersistedRunState,
  type RepoInspection,
  type ResumeSummary,
  type RunPhase,
  type StatusSummary
} from "./domain.js";
import { TeamError } from "./errors.js";
import { RepoInspector, type RepoInspectorApi } from "./repo-inspector.js";

const TEAM_DIR = ".team";
const LOCK_STALE_AFTER_MS = 15 * 60 * 1000;

type CommandName = "init" | "resume";

interface CommandResult<A> {
  readonly lockRecovered: boolean;
  readonly value: A;
}

export interface ControlPlaneApi {
  readonly init: (options: {
    workspaceRoot: string;
    force: boolean;
    fromPrd?: string;
    nonInteractive: boolean;
  }) => Effect.Effect<InitSummary, TeamError>;
  readonly status: (workspaceRoot: string) => Effect.Effect<StatusSummary, TeamError>;
  readonly resume: (workspaceRoot: string) => Effect.Effect<ResumeSummary, TeamError>;
}

export class ControlPlane extends Context.Tag("ControlPlane")<ControlPlane, ControlPlaneApi>() {}

const parseJson = <A, I>(schema: Schema.Schema<A, I>) =>
  Schema.decodeUnknownSync(Schema.parseJson(schema));

const encodeJson = <A, I>(schema: Schema.Schema<A, I>) =>
  Schema.encodeSync(Schema.parseJson(schema));

const validate = <A, I>(schema: Schema.Schema<A, I>) => Schema.decodeUnknownSync(schema);

const ensureDirectory = (directoryPath: string) =>
  Effect.tryPromise({
    try: () => fs.mkdir(directoryPath, { recursive: true }),
    catch: (error) => new TeamError("IO_ERROR", `Unable to create directory ${directoryPath}: ${String(error)}`)
  });

const writeTextFile = (filePath: string, contents: string) =>
  Effect.tryPromise({
    try: async () => {
      await fs.mkdir(path.dirname(filePath), { recursive: true });
      await fs.writeFile(filePath, contents, "utf8");
    },
    catch: (error) => new TeamError("IO_ERROR", `Unable to write ${filePath}: ${String(error)}`)
  });

const fileExists = (filePath: string) =>
  Effect.tryPromise({
    try: async () => {
      await fs.access(filePath);
      return true;
    },
    catch: (error) => new TeamError("IO_ERROR", `Unable to access ${filePath}: ${String(error)}`)
  }).pipe(Effect.orElseSucceed(() => false));

const readOptionalTextFile = (filePath: string) =>
  Effect.tryPromise({
    try: () => fs.readFile(filePath, "utf8"),
    catch: (error) => new TeamError("IO_ERROR", `Unable to read ${filePath}: ${String(error)}`)
  }).pipe(Effect.orElseSucceed(() => null));

const readJsonFile = <A, I>(filePath: string, schema: Schema.Schema<A, I>) =>
  Effect.gen(function* () {
    const contents = yield* Effect.tryPromise({
      try: () => fs.readFile(filePath, "utf8"),
      catch: (error) => new TeamError("INVALID_STATE", `Unable to read ${filePath}: ${String(error)}`)
    });
    try {
      return parseJson(schema)(contents);
    } catch (error) {
      return yield* Effect.fail(
        new TeamError("INVALID_STATE", `File ${filePath} does not match its schema: ${String(error)}`)
      );
    }
  });

const writeJsonFile = <A, I>(filePath: string, schema: Schema.Schema<A, I>, value: A) =>
  writeTextFile(filePath, `${encodeJson(schema)(value)}\n`);

const appendRunLogEvent = (workspaceRoot: string, event: { runId: string; phase: RunPhase; message: string }) =>
  Effect.gen(function* () {
    const filePath = path.join(workspaceRoot, TEAM_DIR, "run-log.jsonl");
    const payload = validate(RunLogEventSchema)({
      recordedAt: new Date().toISOString(),
      runId: event.runId,
      phase: event.phase,
      message: event.message
    });
    const line = `${JSON.stringify(payload)}\n`;
    yield* Effect.tryPromise({
      try: async () => {
        await fs.mkdir(path.dirname(filePath), { recursive: true });
        await fs.appendFile(filePath, line, "utf8");
      },
      catch: (error) => new TeamError("IO_ERROR", `Unable to append run log ${filePath}: ${String(error)}`)
    });
  });

const teamPaths = (workspaceRoot: string) => {
  const teamRoot = path.join(workspaceRoot, TEAM_DIR);
  return {
    teamRoot,
    prd: path.join(teamRoot, "PRD.md"),
    backlog: path.join(teamRoot, "backlog.json"),
    memory: path.join(teamRoot, "memory.json"),
    runState: path.join(teamRoot, "run-state.json"),
    capabilities: path.join(teamRoot, "capabilities.json"),
    approvals: path.join(teamRoot, "pending-approvals.json"),
    worktrees: path.join(teamRoot, "worktrees.json"),
    lock: path.join(teamRoot, "manager.lock.json"),
    repoInspection: path.join(teamRoot, "repo-inspection.json"),
    runLog: path.join(teamRoot, "run-log.jsonl"),
    artifactsDir: path.join(teamRoot, "artifacts"),
    worktreesDir: path.join(teamRoot, "worktrees"),
    researchNotesDir: path.join(teamRoot, "research", "notes"),
    researchDecisionsDir: path.join(teamRoot, "research", "decisions"),
    agents: path.join(workspaceRoot, "AGENTS.md")
  };
};

const canAccessProcess = (pid: number) =>
  Effect.sync(() => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  });

const acquireManagerLock = (workspaceRoot: string, command: CommandName) =>
  Effect.gen(function* () {
    const paths = teamPaths(workspaceRoot);
    const now = new Date().toISOString();
    const currentLockExists = yield* fileExists(paths.lock);
    let recovered = false;

    if (currentLockExists) {
      const existing = yield* readJsonFile(paths.lock, ManagerLockFileSchema);
      const ageMs = Date.now() - new Date(existing.updatedAt).getTime();
      const processAlive = yield* canAccessProcess(existing.pid);
      const stale = !processAlive || ageMs > LOCK_STALE_AFTER_MS;

      if (!stale) {
        return yield* Effect.fail(
          new TeamError(
            "LOCK_HELD",
            `Manager lock is held by pid ${existing.pid} for ${existing.command}.`
          )
        );
      }
      recovered = true;
    }

    const lock = validate(ManagerLockFileSchema)({
      pid: process.pid,
      command,
      createdAt: now,
      updatedAt: now,
      hostname: os.hostname()
    });
    yield* writeJsonFile(paths.lock, ManagerLockFileSchema, lock);

    return { recovered, lock };
  });

const releaseManagerLock = (workspaceRoot: string) =>
  Effect.gen(function* () {
    const lockPath = teamPaths(workspaceRoot).lock;
    const exists = yield* fileExists(lockPath);
    if (!exists) {
      return;
    }
    const lock = yield* readJsonFile(lockPath, ManagerLockFileSchema);
    if (lock.pid !== process.pid) {
      return;
    }
    yield* Effect.tryPromise({
      try: () => fs.rm(lockPath, { force: true }),
      catch: (error) => new TeamError("IO_ERROR", `Unable to remove manager lock: ${String(error)}`)
    });
  });

const withManagerLock = <A>(workspaceRoot: string, command: CommandName, effect: Effect.Effect<A, TeamError>) =>
  Effect.acquireUseRelease(
    acquireManagerLock(workspaceRoot, command),
    ({ recovered }) =>
      Effect.map(effect, (value): CommandResult<A> => ({
        lockRecovered: recovered,
        value
      })),
    () => releaseManagerLock(workspaceRoot).pipe(Effect.catchAll(() => Effect.void))
  );

const defaultPrdTemplate = (workspaceRoot: string) => `# Product

## Name
TBD

## Objective
Define the product objective for ${path.basename(workspaceRoot)}.

## Target Users
- TBD

## Key Workflows
- TBD

## Non-Goals
- TBD

## Constraints
- TBD

## Completion Policy
- requireDocs: false
- requireMigrations: false
- requireDeployment: false
- requireManualQa: false

# Requirements

<!-- Milestone 1 scaffold only. Stable requirement IDs and validation arrive in milestone 2. -->
`;

const renderAgentsFile = (inspection: RepoInspection) => `# AGENTS.md

Generated by \`team init\`.

## Workspace

- Root: ${inspection.workspaceRoot}
- Git repository: ${inspection.isGitRepository ? "yes" : "no"}
- Monorepo: ${inspection.isMonorepo ? "yes" : "no"}
- Package manager: ${inspection.packageManager ?? "unknown"}

## Relevant paths

${inspection.workspaceRoots.map((workspaceRoot) => `- Workspace root: ${workspaceRoot}`).join("\n") || "- No workspace roots detected"}
${inspection.documentationFolders.map((folder) => `- Documentation: ${folder}`).join("\n") || "- No documentation folders detected"}
${inspection.architectureDecisionFolders.map((folder) => `- ADR/decision folder: ${folder}`).join("\n") || "- No ADR folders detected"}

## Testing hints

${inspection.testCommands.map((command) => `- ${command}`).join("\n") || "- No test commands discovered"}
`;

const buildCapabilityAudit = (workspaceRoot: string): Effect.Effect<CapabilityAuditFile, TeamError> =>
  Effect.gen(function* () {
    const commandAvailable = (binary: string) =>
      Effect.tryPromise({
        try: async () => {
          const { spawn } = await import("node:child_process");
          return await new Promise<boolean>((resolve) => {
            const child = spawn("which", [binary], { stdio: "ignore" });
            child.on("close", (code) => resolve(code === 0));
            child.on("error", () => resolve(false));
          });
        },
        catch: (error) => new TeamError("IO_ERROR", `Unable to resolve ${binary}: ${String(error)}`)
      }).pipe(Effect.orElseSucceed(() => false));

    const [gitAvailable, nodeAvailable, codexAvailable] = yield* Effect.all([
      commandAvailable("git"),
      commandAvailable("node"),
      commandAvailable("codex")
    ]);

    return validate(CapabilityAuditFileSchema)({
      profile: DEFAULT_PROFILE,
      checkedAt: new Date().toISOString(),
      requirements: [
        {
          requirementId: "tool:git",
          status: gitAvailable ? "available" : "missing",
          notes: "Required for future worktree-aware milestones."
        },
        {
          requirementId: "tool:node",
          status: nodeAvailable ? "available" : "missing",
          notes: "Required to run the TypeScript CLI."
        },
        {
          requirementId: "tool:codex",
          status: codexAvailable ? "available" : "unknown",
          notes: "Codex SDK is wired in milestone 1; agent execution starts in later milestones."
        },
        {
          requirementId: "credential:codex_oauth",
          status: "unknown",
          notes: `Milestone 1 uses the real Codex SDK but does not validate auth yet for ${workspaceRoot}.`
        }
      ]
    });
  });

const initializeRunState = (): PersistedRunState => {
  const now = new Date().toISOString();
  return validate(PersistedRunStateSchema)({
    runId: randomUUID(),
    phase: "ingest",
    startedAt: now,
    updatedAt: now,
    completedTaskIds: [],
    spawnedTaskCount: 0,
    cycleCount: 0
  });
};

const emptyBacklog = validate(BacklogFileSchema)({ tasks: [] });
const emptyMemory = validate(MemoryRecordSchema)({
  projectGoal: "",
  architectureNotes: [],
  decisions: [],
  risks: [],
  conventions: [],
  researchSummaries: [],
  recentRecaps: []
});
const emptyApprovals = validate(PendingApprovalsFileSchema)({ approvals: [] });
const emptyWorktrees = validate(WorktreesFileSchema)({ worktrees: [] });

const ensureScaffoldDirectories = (workspaceRoot: string) => {
  const paths = teamPaths(workspaceRoot);
  return Effect.all([
    ensureDirectory(paths.teamRoot),
    ensureDirectory(paths.artifactsDir),
    ensureDirectory(paths.worktreesDir),
    ensureDirectory(paths.researchNotesDir),
    ensureDirectory(paths.researchDecisionsDir)
  ]);
};

const writeInitialFiles = (options: {
  workspaceRoot: string;
  inspection: RepoInspection;
  capabilityAudit: CapabilityAuditFile;
  runState: PersistedRunState;
  force: boolean;
  fromPrd?: string;
}) =>
  Effect.gen(function* () {
    const paths = teamPaths(options.workspaceRoot);
    const createdFiles: string[] = [];

    const writeManagedFile = (filePath: string, effect: Effect.Effect<void, TeamError>) =>
      Effect.gen(function* () {
        const exists = yield* fileExists(filePath);
        if (exists && !options.force) {
          return;
        }
        yield* effect;
        createdFiles.push(filePath);
      });

    const prdSource =
      options.fromPrd === undefined
        ? Effect.succeed(defaultPrdTemplate(options.workspaceRoot))
        : Effect.gen(function* () {
            const suppliedPrd = yield* readOptionalTextFile(path.resolve(options.workspaceRoot, options.fromPrd!));
            if (suppliedPrd === null) {
              return yield* Effect.fail(
                new TeamError("IO_ERROR", `Unable to read PRD seed file ${options.fromPrd}.`)
              );
            }
            return suppliedPrd;
          });

    yield* ensureScaffoldDirectories(options.workspaceRoot);

    yield* writeManagedFile(paths.prd, Effect.flatMap(prdSource, (contents) => writeTextFile(paths.prd, contents)));
    yield* writeManagedFile(paths.backlog, writeJsonFile(paths.backlog, BacklogFileSchema, emptyBacklog));
    yield* writeManagedFile(paths.memory, writeJsonFile(paths.memory, MemoryRecordSchema, emptyMemory));
    yield* writeManagedFile(
      paths.capabilities,
      writeJsonFile(paths.capabilities, CapabilityAuditFileSchema, options.capabilityAudit)
    );
    yield* writeManagedFile(paths.approvals, writeJsonFile(paths.approvals, PendingApprovalsFileSchema, emptyApprovals));
    yield* writeManagedFile(paths.worktrees, writeJsonFile(paths.worktrees, WorktreesFileSchema, emptyWorktrees));
    yield* writeManagedFile(
      paths.repoInspection,
      writeJsonFile(paths.repoInspection, RepoInspectionSchema, options.inspection)
    );
    yield* writeManagedFile(
      paths.runState,
      writeJsonFile(paths.runState, PersistedRunStateSchema, options.runState)
    );
    yield* writeManagedFile(paths.runLog, writeTextFile(paths.runLog, ""));
    yield* writeManagedFile(paths.agents, writeTextFile(paths.agents, renderAgentsFile(options.inspection)));

    return createdFiles;
  });

const ensureInitialized = (workspaceRoot: string) =>
  Effect.gen(function* () {
    const paths = teamPaths(workspaceRoot);
    const initialized = yield* fileExists(paths.runState);
    if (!initialized) {
      return yield* Effect.fail(
        new TeamError("NOT_INITIALIZED", `Workspace ${workspaceRoot} has not been initialized.`)
      );
    }
  });

const countRequirementIds = (markdown: string) =>
  markdown
    .split("\n")
    .filter((line) => /^##\s+[A-Za-z0-9_-]+:/.test(line.trim()))
    .length;

const computeBacklogCounts = (tasks: ReadonlyArray<{ status: string }>) => ({
  total: tasks.length,
  todo: tasks.filter((task) => task.status === "todo").length,
  ready: tasks.filter((task) => task.status === "ready").length,
  in_progress: tasks.filter((task) => task.status === "in_progress").length,
  in_review: tasks.filter((task) => task.status === "in_review").length,
  blocked: tasks.filter((task) => task.status === "blocked").length,
  done: tasks.filter((task) => task.status === "done").length,
  cancelled: tasks.filter((task) => task.status === "cancelled").length
});

const loadStatusSummary = (workspaceRoot: string): Effect.Effect<StatusSummary, TeamError> =>
  Effect.gen(function* () {
    yield* ensureInitialized(workspaceRoot);
    const paths = teamPaths(workspaceRoot);
    const [runState, backlog, approvals, worktrees, repoInspection, prdContents] = yield* Effect.all([
      readJsonFile(paths.runState, PersistedRunStateSchema),
      readJsonFile(paths.backlog, BacklogFileSchema),
      readJsonFile(paths.approvals, PendingApprovalsFileSchema),
      readJsonFile(paths.worktrees, WorktreesFileSchema),
      readJsonFile(paths.repoInspection, RepoInspectionSchema),
      readOptionalTextFile(paths.prd)
    ]);

    const lock = yield* Effect.gen(function* () {
      const exists = yield* fileExists(paths.lock);
      if (!exists) {
        return undefined;
      }
      return yield* readJsonFile(paths.lock, ManagerLockFileSchema);
    });

    return validate(StatusSummarySchema)({
      workspaceRoot,
      initialized: true,
      profile: DEFAULT_PROFILE,
      runState,
      lock,
      backlogCounts: computeBacklogCounts(backlog.tasks),
      approvalsPending: approvals.approvals.filter((approval) => approval.status === "pending").length,
      activeWorktrees: worktrees.worktrees.filter((worktree) => worktree.status === "active").length,
      requirementsTracked: prdContents === null ? 0 : countRequirementIds(prdContents),
      repoInspection
    });
  });

const updateRunState = (workspaceRoot: string, runState: PersistedRunState) =>
  writeJsonFile(teamPaths(workspaceRoot).runState, PersistedRunStateSchema, runState);

const advanceRunState = (runState: PersistedRunState): { state: PersistedRunState; messages: string[] } => {
  const now = new Date().toISOString();
  const base = {
    ...runState,
    updatedAt: now,
    cycleCount: runState.cycleCount + 1
  };

  switch (runState.phase) {
    case "ingest":
      return {
        state: validate(PersistedRunStateSchema)({
          ...base,
          phase: "plan"
        }),
        messages: ["Resumed from ingest and advanced to planner checkpoint."]
      };
    case "plan":
      return {
        state: validate(PersistedRunStateSchema)({
          ...base,
          phase: "idle",
          lastPlannerRunAt: now
        }),
        messages: ["Planner execution is not implemented in milestone 1, entering idle."]
      };
    case "awaiting_approval":
      return {
        state: validate(PersistedRunStateSchema)(base),
        messages: ["Run remains paused awaiting approval."]
      };
    case "research":
    case "select":
    case "build":
    case "review":
    case "maintain":
    case "recap":
      return {
        state: validate(PersistedRunStateSchema)({
          ...base,
          phase: "idle"
        }),
        messages: [`Role phase ${runState.phase} is scaffolded but not executable in milestone 1.`]
      };
    case "idle":
      return {
        state: validate(PersistedRunStateSchema)(base),
        messages: ["Run is already idle."]
      };
  }
};

const resumeRun = (workspaceRoot: string): Effect.Effect<ResumeSummary, TeamError> =>
  Effect.gen(function* () {
    yield* ensureInitialized(workspaceRoot);
    const paths = teamPaths(workspaceRoot);
    const currentState = yield* readJsonFile(paths.runState, PersistedRunStateSchema);
    const previousPhase = currentState.phase;
    let nextState = currentState;
    let totalMessages: string[] = [];

    for (let index = 0; index < 2; index += 1) {
      const transition = advanceRunState(nextState);
      nextState = transition.state;
      totalMessages = totalMessages.concat(transition.messages);
      if (transition.state.phase === "idle" || transition.state.phase === "awaiting_approval") {
        break;
      }
    }

    yield* updateRunState(workspaceRoot, nextState);
    for (const message of totalMessages) {
      yield* appendRunLogEvent(workspaceRoot, {
        runId: nextState.runId,
        phase: nextState.phase,
        message
      });
    }

    return validate(ResumeSummarySchema)({
      workspaceRoot,
      lockRecovered: false,
      previousPhase,
      currentPhase: nextState.phase,
      cycleCount: nextState.cycleCount,
      runId: nextState.runId
    });
  });

const initWorkspace = (dependencies: {
  repoInspector: RepoInspectorApi;
  modelRunner: ModelRunnerApi;
}) => (options: {
  workspaceRoot: string;
  force: boolean;
  fromPrd?: string;
  nonInteractive: boolean;
}): Effect.Effect<InitSummary, TeamError> =>
  Effect.gen(function* () {
    const paths = teamPaths(options.workspaceRoot);
    const alreadyInitialized = yield* fileExists(paths.runState);
    if (alreadyInitialized && !options.force) {
      return yield* Effect.fail(
        new TeamError(
          "ALREADY_INITIALIZED",
          `Workspace ${options.workspaceRoot} is already initialized. Re-run with --force to overwrite managed files.`
        )
      );
    }

    const inspection = yield* dependencies.repoInspector.inspect(options.workspaceRoot);
    yield* Effect.sync(() => dependencies.modelRunner.createClient());
    const capabilityAudit = yield* buildCapabilityAudit(options.workspaceRoot);
    const runState = initializeRunState();
    const createdFiles = yield* writeInitialFiles({
      workspaceRoot: options.workspaceRoot,
      inspection,
      capabilityAudit,
      runState,
      force: options.force,
      fromPrd: options.fromPrd
    });

    yield* appendRunLogEvent(options.workspaceRoot, {
      runId: runState.runId,
      phase: runState.phase,
      message: options.nonInteractive
        ? "Workspace initialized in non-interactive mode."
        : "Workspace initialized; PRD interview deferred to milestone 2."
    });

    return validate(InitSummarySchema)({
      workspaceRoot: options.workspaceRoot,
      createdFiles,
      lockRecovered: false,
      runId: runState.runId,
      initialPhase: runState.phase,
      repoInspection: inspection,
      capabilityAudit
    });
  });

const controlPlaneLive = Layer.effect(
  ControlPlane,
  Effect.gen(function* () {
    const modelRunner = yield* ModelRunner;
    const repoInspector = yield* RepoInspector;
    const init = initWorkspace({ modelRunner, repoInspector });

    return ControlPlane.of({
      init: (options) =>
        Effect.map(
          withManagerLock(
            options.workspaceRoot,
            "init",
            init(options)
          ),
          ({ lockRecovered, value }) => validate(InitSummarySchema)({ ...value, lockRecovered })
        ),
      status: loadStatusSummary,
      resume: (workspaceRoot) =>
        Effect.map(
          withManagerLock(workspaceRoot, "resume", resumeRun(workspaceRoot)),
          ({ lockRecovered, value }) => validate(ResumeSummarySchema)({ ...value, lockRecovered })
        )
    });
  })
);

export const ControlPlaneLive = controlPlaneLive;
