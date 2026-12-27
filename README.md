# Zoey

Zoey is a Google Meet recording bot in development. The current browser check opens a local test page in visible Chromium, verifies its title, then closes the browser. It requires no Google account, meeting link or recording permissions.

## Run the browser check

Use a macOS desktop session with Bun 1.5.0. Run these commands from the repository root.

```sh
bun install --frozen-lockfile
bun run browser:install
bun run browser:check
```

The install step downloads the Chromium build required by Playwright. The window opens briefly. A successful check prints the Chromium version and exits with status 0. Run the last command again to launch a fresh browser.

If Chromium is missing, rerun `bun run browser:install`. Press Ctrl+C during startup to cancel. If Chromium is still launching, Zoey waits for the browser handle so it can close the window.

## Development

The bot lives in `apps/bot`. Bun manages workspace dependencies and Turborepo runs the checks below.

```sh
bun run lint
bun run typecheck
bun run test
bun run build
```

Automated tests run without a graphical desktop. Use `bun run browser:check` separately to verify the real browser launch.
