# @effect/cli Research Notes

Date: 2026-03-10

## Sources

- [@effect/cli on npm](https://www.npmjs.com/package/@effect/cli)
- [API reference link from package README](https://effect-ts.github.io/effect/docs/cli)

## Current version used

- `@effect/cli@0.73.2`
- `@effect/platform-node@0.104.1`

## Decisions

- Use `Command.make` and `Command.withSubcommands` for `team init`, `team status`, and `team resume`.
- Run the CLI with `NodeContext.layer` and `NodeRuntime.runMain`, which is the package’s documented Node integration path.
- Keep CLI parsing thin: handlers call a shared control-plane service so integration tests can exercise the same logic through both the command layer and direct Effect execution later.
- Rely on built-in help/version behavior instead of custom usage rendering.

## Impact on milestone 1

- The CLI surface matches the spec’s command names.
- Command handlers stay small and deterministic.
- The runtime is already prepared for additional milestone commands without replacing the CLI framework.
