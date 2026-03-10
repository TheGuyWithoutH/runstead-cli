import { promises as fs } from "node:fs";
import path from "node:path";
import { Context, Effect, Layer, Schema } from "effect";
import { RepoInspectionSchema, type RepoInspection } from "./domain.js";
import { TeamError } from "./errors.js";

const WORKSPACE_ROOT_CANDIDATES = ["apps", "packages", "services"];
const DOCUMENTATION_ROOT_CANDIDATES = ["docs", "doc", "documentation"];
const ADR_ROOT_CANDIDATES = ["adr", "adrs", "decisions", "architecture"];
const FRONTEND_PACKAGE_MARKERS = ["react", "next", "vue", "svelte", "@angular/core"];

export interface RepoInspectorApi {
  readonly inspect: (workspaceRoot: string) => Effect.Effect<RepoInspection, TeamError>;
}

export class RepoInspector extends Context.Tag("RepoInspector")<RepoInspector, RepoInspectorApi>() {}

const readDirectoryNames = (workspaceRoot: string) =>
  Effect.tryPromise({
    try: async () => {
      const entries = await fs.readdir(workspaceRoot, { withFileTypes: true });
      return entries.map((entry) => ({ name: entry.name, isDirectory: entry.isDirectory() }));
    },
    catch: (error) =>
      new TeamError("IO_ERROR", `Unable to inspect workspace entries: ${String(error)}`)
  });

const readPackageJson = (workspaceRoot: string) =>
  Effect.tryPromise({
    try: async () => {
      const packageJsonPath = path.join(workspaceRoot, "package.json");
      const contents = await fs.readFile(packageJsonPath, "utf8");
      return {
        path: packageJsonPath,
        parsed: JSON.parse(contents) as Record<string, unknown>
      };
    },
    catch: (error) => new TeamError("IO_ERROR", `Unable to read package.json: ${String(error)}`)
  }).pipe(Effect.orElseSucceed(() => null));

const detectPackageManager = (entryNames: ReadonlyArray<string>) => {
  if (entryNames.includes("pnpm-lock.yaml")) {
    return "pnpm" as const;
  }
  if (entryNames.includes("package-lock.json")) {
    return "npm" as const;
  }
  if (entryNames.includes("yarn.lock")) {
    return "yarn" as const;
  }
  if (entryNames.includes("bun.lockb") || entryNames.includes("bun.lock")) {
    return "bun" as const;
  }
  return undefined;
};

const normalizeWorkspaceRoot = (workspaceRoot: string, candidate: string) => path.join(workspaceRoot, candidate);
const validate = Schema.decodeUnknownSync(RepoInspectionSchema);

const inspectRepository = (workspaceRoot: string): Effect.Effect<RepoInspection, TeamError> =>
  Effect.gen(function* () {
    const entries = yield* readDirectoryNames(workspaceRoot);
    const entryNames = entries.map((entry) => entry.name).sort();
    const packageJson = yield* readPackageJson(workspaceRoot);

    const workspaceRoots = WORKSPACE_ROOT_CANDIDATES.filter((candidate) =>
      entries.some((entry) => entry.name === candidate && entry.isDirectory)
    );
    const documentationFolders = DOCUMENTATION_ROOT_CANDIDATES.filter((candidate) =>
      entries.some((entry) => entry.name === candidate && entry.isDirectory)
    );
    const architectureDecisionFolders = ADR_ROOT_CANDIDATES.filter((candidate) =>
      entries.some((entry) => entry.name === candidate && entry.isDirectory)
    );

    const scripts =
      packageJson?.parsed && typeof packageJson.parsed.scripts === "object" && packageJson.parsed.scripts !== null
        ? (packageJson.parsed.scripts as Record<string, unknown>)
        : {};

    const dependencies = [
      packageJson?.parsed?.dependencies,
      packageJson?.parsed?.devDependencies
    ].flatMap((value) =>
      value && typeof value === "object" ? Object.keys(value as Record<string, unknown>) : []
    );

    const workspaces =
      packageJson?.parsed && "workspaces" in packageJson.parsed ? packageJson.parsed.workspaces : undefined;
    const isMonorepo =
      workspaceRoots.length > 1 ||
      workspaceRoots.length === 1 ||
      Array.isArray(workspaces) ||
      (typeof workspaces === "object" && workspaces !== null);

    const testCommands = Object.entries(scripts)
      .filter(([name]) => name.toLowerCase().includes("test"))
      .map(([name, command]) => `${name}: ${String(command)}`);

    const likelyFrontendApps =
      FRONTEND_PACKAGE_MARKERS.some((dependency) => dependencies.includes(dependency)) &&
      packageJson?.path
        ? [packageJson.path]
        : [];

    return validate({
      inspectedAt: new Date().toISOString(),
      workspaceRoot,
      isGitRepository: entryNames.includes(".git"),
      isMonorepo,
      packageManager: detectPackageManager(entryNames),
      packageJsonPath: packageJson?.path,
      workspaceRoots: workspaceRoots.map((candidate) => normalizeWorkspaceRoot(workspaceRoot, candidate)),
      documentationFolders: documentationFolders.map((candidate) => normalizeWorkspaceRoot(workspaceRoot, candidate)),
      architectureDecisionFolders: architectureDecisionFolders.map((candidate) =>
        normalizeWorkspaceRoot(workspaceRoot, candidate)
      ),
      testCommands,
      likelyFrontendApps,
      topLevelEntries: entryNames
    });
  });

export const RepoInspectorLive = Layer.succeed(RepoInspector, {
  inspect: inspectRepository
});
