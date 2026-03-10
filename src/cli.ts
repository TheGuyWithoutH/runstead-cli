import { Command, Options } from "@effect/cli";
import { layer as nodeContextLayer } from "@effect/platform-node/NodeContext";
import { runMain } from "@effect/platform-node/NodeRuntime";
import { Console, Effect, Layer, Option } from "effect";
import { ControlPlane, ControlPlaneLive } from "./control-plane.js";
import { CodexModelRunnerLive } from "./model-runner.js";
import { RepoInspectorLive } from "./repo-inspector.js";

const workspaceRoot = process.cwd();

const formatJson = (value: unknown) => JSON.stringify(value, null, 2);

const renderInitSummary = (summary: {
  workspaceRoot: string;
  runId: string;
  initialPhase: string;
  createdFiles: ReadonlyArray<string>;
  lockRecovered: boolean;
}) =>
  [
    `Initialized ${summary.workspaceRoot}`,
    `runId: ${summary.runId}`,
    `phase: ${summary.initialPhase}`,
    `lockRecovered: ${summary.lockRecovered ? "yes" : "no"}`,
    `createdFiles: ${summary.createdFiles.length}`
  ].join("\n");

const renderStatusSummary = (summary: {
  runState: { phase: string; cycleCount: number };
  backlogCounts: { total: number; ready: number; blocked: number; done: number };
  approvalsPending: number;
  activeWorktrees: number;
  requirementsTracked: number;
  lock?: { pid: number; command: string };
}) =>
  [
    `phase: ${summary.runState.phase}`,
    `cycleCount: ${summary.runState.cycleCount}`,
    `tasks: ${summary.backlogCounts.total} total, ${summary.backlogCounts.ready} ready, ${summary.backlogCounts.blocked} blocked, ${summary.backlogCounts.done} done`,
    `approvalsPending: ${summary.approvalsPending}`,
    `activeWorktrees: ${summary.activeWorktrees}`,
    `requirementsTracked: ${summary.requirementsTracked}`,
    summary.lock ? `lock: pid ${summary.lock.pid} (${summary.lock.command})` : "lock: none"
  ].join("\n");

const renderResumeSummary = (summary: {
  previousPhase: string;
  currentPhase: string;
  cycleCount: number;
  lockRecovered: boolean;
  runId: string;
}) =>
  [
    `runId: ${summary.runId}`,
    `phase: ${summary.previousPhase} -> ${summary.currentPhase}`,
    `cycleCount: ${summary.cycleCount}`,
    `lockRecovered: ${summary.lockRecovered ? "yes" : "no"}`
  ].join("\n");

const forceOption = Options.boolean("force");
const nonInteractiveOption = Options.boolean("non-interactive");
const jsonOption = Options.boolean("json");
const verboseOption = Options.boolean("verbose");
const allOption = Options.boolean("all");
const fromPrdOption = Options.text("from-prd").pipe(Options.optional);
const runIdOption = Options.text("run-id").pipe(Options.optional);

const initCommand = Command.make(
  "init",
  {
    force: forceOption,
    nonInteractive: nonInteractiveOption,
    fromPrd: fromPrdOption
  },
  ({ force, fromPrd, nonInteractive }) =>
    Effect.gen(function* () {
      const controlPlane = yield* ControlPlane;
      const result = yield* controlPlane.init({
        workspaceRoot,
        force,
        fromPrd: Option.getOrUndefined(fromPrd),
        nonInteractive
      });
      yield* Console.log(renderInitSummary(result));
    })
);

const statusCommand = Command.make(
  "status",
  {
    json: jsonOption,
    verbose: verboseOption,
    all: allOption
  },
  ({ json, verbose, all }) =>
    Effect.gen(function* () {
      const controlPlane = yield* ControlPlane;
      const result = yield* controlPlane.status(workspaceRoot);
      if (json) {
        yield* Console.log(formatJson(result));
        return;
      }
      if (verbose || all) {
        yield* Console.log(formatJson(result));
        return;
      }
      yield* Console.log(renderStatusSummary(result));
    })
);

const resumeCommand = Command.make(
  "resume",
  {
    runId: runIdOption,
    json: jsonOption
  },
  ({ json, runId }) =>
    Effect.gen(function* () {
      const selectedRunId = Option.getOrUndefined(runId);
      if (selectedRunId !== undefined) {
        yield* Console.log(`Ignoring --run-id ${selectedRunId}; milestone 1 tracks a single active run.`);
      }
      const controlPlane = yield* ControlPlane;
      const result = yield* controlPlane.resume(workspaceRoot);
      if (json) {
        yield* Console.log(formatJson(result));
        return;
      }
      yield* Console.log(renderResumeSummary(result));
    })
);

const rootCommand = Command.make("team").pipe(
  Command.withSubcommands([initCommand, statusCommand, resumeCommand])
);

const cli = Command.run(rootCommand, {
  name: "team",
  version: "0.1.0"
});

const DependenciesLayer = Layer.mergeAll(CodexModelRunnerLive, RepoInspectorLive);
const AppLayer = Layer.provide(ControlPlaneLive, DependenciesLayer);

cli(process.argv).pipe(
  Effect.provide(AppLayer),
  Effect.provide(nodeContextLayer),
  runMain
);
