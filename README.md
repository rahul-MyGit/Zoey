# Zoey

Zoey joins Google Meet as a visible participant using a dedicated Google account. Paste a meeting link into the terminal and Zoey checks that its microphone and camera are off before requesting entry.

**Today, Zoey can join a call on macOS.** Recording, playback, transcription and search are still planned. The local CLI needs no dashboard, database or cloud services.

[Architecture](#architecture) · [Browser check](#run-the-browser-check) · [Sign in](#set-up-the-recorder-account) · [Join a meeting](#join-a-google-meet) · [Development](#development)

## Architecture

The planned hosted version will upload short chunks while the meeting is in progress. If a worker stops, Zoey can recover the chunks already saved.

![Planned Zoey architecture from a Meet request through recording, persistent staging, S3 upload, finalization and private playback](assets/zoey-architecture.png)

### From meeting link to playback

1. **Request entry.** The React dashboard sends a Meet link to the Express API. The API saves the run and its owner in PostgreSQL through Prisma, then queues the run ID through BullMQ on Redis.
2. **Join muted.** The orchestrator reserves a bot account and launches an isolated Chrome instance. The recorder reports its call status and sends regular heartbeats.
3. **Capture with consent.** After admission and operator confirmation of participant consent, the recorder writes the Meet tab and incoming audio to persistent storage in roughly 10-second WebM chunks. Each chunk carries a run ID, recording session ID and sequence number.
4. **Upload during the call.** An upload worker copies each chunk to private S3 storage, verifies it and saves its key in PostgreSQL before removing the staged copy.
5. **Prepare playback.** When the run ends, a finalization worker assembles the ordered chunks into a seekable WebM file, checks for gaps and verifies the result. The API checks ownership before streaming the requested video range to the dashboard.

### What happens if a worker stops?

| Failure | Planned recovery |
| --- | --- |
| Recorder disconnects | After missed heartbeats and lease expiry, the orchestrator can try to rejoin under a new recording session. Zoey flags any gap. Audio and video missed during reconnection cannot be recovered. |
| Upload worker stops | A replacement retries pending chunks using the same object keys. It can finish the transfer without joining the meeting again. |
| Recorder host fails | Uploaded chunks remain in S3. A replacement can recover pending chunks if the persistent volume survives and can be mounted again. |
| Finalization fails | The worker retries from verified chunks. Zoey marks incomplete recordings as partial so viewers know when content is missing. |

## Run the browser check

Use a macOS desktop session with Bun 1.5.0. Run these commands from the repository root. The browser check opens a local page in Chromium, verifies its title and closes the window. It requires no Google account or meeting link.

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
