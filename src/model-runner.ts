import { Context, Effect, Layer } from "effect";
import { Codex, type ThreadOptions } from "@openai/codex-sdk";

export interface AgentThreadOptions {
  readonly workingDirectory: string;
  readonly sandboxMode: "read-only" | "workspace-write" | "danger-full-access";
  readonly approvalPolicy: "never" | "on-request" | "on-failure" | "untrusted";
}

export interface AgentRuntimeClient {
  readonly provider: string;
}

export interface ModelRunnerApi {
  readonly providerName: string;
  readonly createClient: () => AgentRuntimeClient;
  readonly defaultThreadOptions: (workingDirectory: string) => AgentThreadOptions;
}

export class ModelRunner extends Context.Tag("ModelRunner")<ModelRunner, ModelRunnerApi>() {}

const toCodexThreadOptions = (options: AgentThreadOptions): ThreadOptions => ({
  workingDirectory: options.workingDirectory,
  sandboxMode: options.sandboxMode,
  approvalPolicy: options.approvalPolicy
});

export interface CodexModelClient extends AgentRuntimeClient {
  readonly provider: "codex";
  readonly sdk: Codex;
  readonly toProviderThreadOptions: (options: AgentThreadOptions) => ThreadOptions;
}

export const CodexModelRunnerLive = Layer.succeed(ModelRunner, {
  providerName: "codex",
  createClient: (): CodexModelClient => ({
    provider: "codex",
    sdk: new Codex({
      // Keep provider-specific SDK construction isolated here so future
      // implementations can swap in another CLI-backed runner.
    }),
    toProviderThreadOptions
  }),
  defaultThreadOptions: (workingDirectory): AgentThreadOptions => ({
    workingDirectory,
    sandboxMode: "workspace-write",
    approvalPolicy: "never"
  })
});

const toProviderThreadOptions = (options: AgentThreadOptions) => toCodexThreadOptions(options);

export const ensureModelRunnerClient = Effect.flatMap(ModelRunner, ({ createClient }) =>
  Effect.sync(() => createClient())
);
