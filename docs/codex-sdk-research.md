# Codex SDK Research Notes

Date: 2026-03-10

## Sources

- [@openai/codex-sdk on npm](https://www.npmjs.com/package/@openai/codex-sdk)
- [openai/codex repository](https://github.com/openai/codex)

## Current version used

- `@openai/codex-sdk@0.112.0`

## Relevant SDK behavior

- The SDK wraps the Codex CLI and communicates over JSONL.
- Threads are started with `new Codex().startThread(...)` and can later be resumed with `resumeThread(id)`.
- The SDK supports thread options such as `workingDirectory`, sandbox mode, approval policy, and web-search controls.
- If `apiKey` is not provided, the SDK can rely on the underlying Codex CLI environment and existing local authentication state.

## Decisions

- Milestone 1 includes a provider-agnostic model runner service, with Codex as the first implementation. It constructs the SDK in one place, using inherited CLI authentication by default so future milestones can use existing Codex OAuth login state without rewriting orchestrator code.
- The orchestrator does not make agent calls yet, but the service shape already matches future planner/executor/reviewer runs.
- Codex thread options are centralized now so later milestones can add approval policy and sandbox controls without touching every command.

## Impact on milestone 1

- The codebase is already grounded on the real SDK package and version.
- Future autonomous phases can start using the injected Codex service without redesigning the control plane.
