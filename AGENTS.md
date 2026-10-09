# Agents

Single registry for autonomous / AI agents in this repo. Per-tool instructions live in `CLAUDE.md` (Claude Code) and `GEMINI.md` (Gemini). Do not duplicate stack rules here.

## Active Agents
- **Claude Code**: Primary engineering agent for structural refactoring and CI/CD setup. Instructions: `CLAUDE.md`. Ephemeral plans: `.claude/plans/` (gitignored). Long-lived plans: `.planning/`.
- **PR Review Agent**: GitHub Action (`.github/workflows/pr-review-agent.yml`) — runs `npm run build` / `npm test` and posts a summary comment on PRs.
- **Issue/PR Labeler**: GitHub Actions (`.github/workflows/pr-labeler.yml`, `issue-labeler.yml`) — auto-labels by path and keywords.

## Conventions
- Long-lived plans/specs go in `.planning/active|completed|core/`, not in agent folders.
- Slash-command definitions (if any) live in `.claude/commands/`; subagents in `.claude/agents/`. Mirror to `.gemini/commands/` only when actively using Gemini CLI.
