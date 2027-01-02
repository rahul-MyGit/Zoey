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

## Set up the recorder account

Install Google Chrome in `/Applications` on macOS. Use a dedicated Google account with a display name that identifies the recorder, such as **Zoey Recorder**. Keep your personal account out of this profile.

1. From the repository root, run `bun run session:login`. Zoey starts regular Chrome with a separate browser profile.
2. Sign in directly in the new Chrome window. Complete any Google verification there. Once the account page loads, press **Command-Q** in that Chrome instance. Closing a single tab may leave Chrome running.
3. Zoey reopens its profile and checks the Google Account page. Verify the displayed email and name on the confirmation tab, then choose **Confirm and save**. Cancel if either is wrong.
4. Run `bun run session:check`. A fresh Chrome process should verify the same account and display name, then close. This command never joins a meeting.

Chrome keeps its own sign-in data in `apps/bot/.auth/profile/`. Zoey saves only the approved name and email in `apps/bot/.auth/state.json`. Both paths are private and ignored by Git. Cancelling confirmation does not sign Chrome out. To reset the recorder, quit its Chrome instance and remove the local `apps/bot/.auth/` directory. Never share or commit that directory.

If the saved identity is missing, expired or different, run `bun run session:login` again. The check expects the English Google Account profile label. It stops if the label is unavailable. Close any remaining Zoey Chrome window before retrying.

## Development

The bot lives in `apps/bot`. Bun manages workspace dependencies and Turborepo runs the checks below.

```sh
bun run lint
bun run typecheck
bun run test
bun run build
```

Automated tests run without a graphical desktop. Use `bun run browser:check` separately to verify the real browser launch.
