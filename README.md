# `@runstead/cli`

Deterministic control-plane CLI for long-running team orchestration.

## Status

This package currently implements milestone 1:

- `.team/` control-plane scaffold
- persistent state stores
- repo inspection
- manager lock acquisition and stale-lock recovery
- `team init`
- `team status`
- `team resume`
- deterministic orchestrator loop skeleton without autonomous task execution

## Install

```sh
npm install -g @runstead/cli
```

## Usage

```sh
team init
team status
team resume
```

## Development

```sh
npm install
npm run check
npm test
npm run build
```
