# Zoey

Zoey can request entry to a Google Meet using a verified Google account. It checks that the microphone and camera are off before joining. Recording is not enabled.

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

## Join a Google Meet

Use a private test meeting where the host expects Zoey. Confirm the saved account has the name you want participants to see. Zoey uses that Google identity and does not rename it.

```sh
bun run meet:join
```

Paste a standard link such as `https://meet.google.com/abc-defg-hij` at the prompt. Zoey removes query parameters and fragments, verifies the saved account and opens the pre-join screen in Chrome. It uses simulated devices and checks both toggles before sending one request. Keep the browser controls untouched while it runs.

- **Waiting for host approval** means Meet showed a lobby. Watch the Chrome window for later admission.
- **Joined with microphone and camera off** means Zoey detected the in-call controls immediately.
- Press **Ctrl+C** in the terminal to cancel or leave and close the recorder browser.

Zoey expects English controls. If the room, account, or device state cannot be verified, it stops. If the result of a click is unclear, it closes the browser without retrying. Check with the host before running the command again.

## Development

The bot lives in `apps/bot`. Bun manages workspace dependencies and Turborepo runs the checks below.

```sh
bun run lint
bun run typecheck
bun run test
bun run build
```

Run `bun run test:meet` after installing Chromium to test local, simulated Meet screens without a Google account. These tests run headlessly and separately from the cached unit tests. Use `bun run browser:check` separately to verify the real browser launch.
