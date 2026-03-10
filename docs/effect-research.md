# Effect Research Notes

Date: 2026-03-10

## Sources

- [effect on npm](https://www.npmjs.com/package/effect)
- [Effect documentation](https://effect.website/)
- [Schema source references in `effect@3.19.19`](https://www.npmjs.com/package/effect)

## Current version used

- `effect@3.19.19`

## Decisions

- Use `effect/Schema` for all persisted control-plane files so invalid JSON fails at the boundary instead of leaking partial state into runtime logic.
- Model long-lived capabilities such as state access, lock management, repo inspection, and Codex client construction as Effect services rather than ad hoc module singletons.
- Keep the orchestrator deterministic: services may perform I/O, but state transitions are pure functions over validated records.
- Prefer small service interfaces and explicit `Layer`s so later milestones can swap file-backed implementations for tests, fixtures, or worktree-specific runtimes without changing command handlers.
- Use `Exit`-safe resource handling for manager locks so `init` and `resume` clean up locks on normal completion while still supporting stale-lock recovery on the next run.

## Impact on milestone 1

- All `.team/*.json` files are schema-validated.
- CLI handlers delegate to Effect services and return typed summaries.
- The run loop skeleton is implemented as explicit transition logic, not LLM-owned control flow.
