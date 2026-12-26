# Zoey

Zoey is a Google Meet assistant for recording calls, following a timestamped transcript and finding decisions after a meeting.

**Phase 1 · Local preview** — Create an account with email and password, sign in and explore the empty meeting dashboard. Recording, transcription and AI workers stay off by default. The local preview needs no Google account or paid API keys.

## Run locally

Use Node.js 22 with Corepack, pnpm 10.17.0 and Docker Compose v2.24 or newer. Start Docker first. The commands below use a macOS or Linux shell from the repository root.

### 1. Install dependencies

```sh
for service in api-server bot orchestrator media-worker web; do
  (cd "$service" && corepack pnpm@10.17.0 install --frozen-lockfile) || break
done
```

### 2. Configure the API and initialize storage

On first setup, generate a local signing secret. This command refuses to overwrite an existing configuration.

```sh
node -e 'const fs=require("node:fs"); const secret=require("node:crypto").randomBytes(32).toString("hex"); fs.writeFileSync("api-server/.env", fs.readFileSync("api-server/.env.example","utf8").replace("JWT_SECRET=", "JWT_SECRET="+secret), {flag:"wx",mode:0o600})'
```

Start PostgreSQL with pgvector and Redis, then apply database migrations.

```sh
docker compose up -d --wait
(cd api-server && corepack pnpm@10.17.0 db:migrate)
```

### 3. Start the API and dashboard

Run each command in its own terminal.

```sh
(cd api-server && corepack pnpm@10.17.0 dev)
```

```sh
(cd web && corepack pnpm@10.17.0 dev)
```

Open [Create account](http://localhost:3000/register). Enter a name, an email address and a password of at least eight characters. After registration, Zoey should greet you with an empty meeting list. Use [Sign in](http://localhost:3000/login) in a private window to verify a fresh session.

To stop, press Ctrl+C in both terminals and run `docker compose down`. The database and queue volumes persist between runs.

## Service map

| Directory | Responsibility | Local preview |
| --- | --- | --- |
| `web/` | Next.js dashboard, authentication forms and meeting player | Port 3000 |
| `api-server/` | Express API, Drizzle migrations and background jobs | Port 3001 |
| `orchestrator/` | BullMQ dispatch and bot container lifecycle | Optional |
| `bot/` | Playwright and Chromium recorder | Optional |
| `media-worker/` | FFmpeg processing and speaker attribution | Optional |

Next.js proxies `/api/v1` to the API. PostgreSQL and Redis listen on loopback ports 55432 and 56379. The original `backend/` and `frontend/` starters are unused.

## Verify changes

Build the five services, run unit tests and lint the UI.

```sh
for service in api-server bot orchestrator media-worker web; do
  (cd "$service" && corepack pnpm@10.17.0 build) || break
done
for service in api-server bot media-worker; do
  (cd "$service" && corepack pnpm@10.17.0 test) || break
done
(cd web && corepack pnpm@10.17.0 lint)
```

For all API integration tests, use a dedicated test database and Redis database. Run the first command once per fresh volume. The tests modify test records and clear their test queue.

```sh
docker compose exec -T postgres createdb -U postgres zoey_test
(
  cd api-server
  export TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:55432/zoey_test
  export TEST_REDIS_URL=redis://127.0.0.1:56379/14
  DATABASE_URL="$TEST_DATABASE_URL" corepack pnpm@10.17.0 db:migrate &&
    corepack pnpm@10.17.0 test
)
```

With both servers running and Google Chrome installed, run the browser smoke test. It creates a unique local test user, verifies anonymous access is denied and checks the dashboard after registration and a separate login.

```sh
CHROME_CHANNEL=chrome node bot/tests/dashboard.mjs
```

## Troubleshooting

- **Sign-in returns a proxy error** — Check that the API is listening on 3001. If you change its port, update `API_ORIGIN` for the web process and restart it.
- **Missing database tables** — Check `docker compose ps` for two healthy services and rerun the migration command.
- **Recording is off** — The preview defaults to `MANUAL_JOIN_ENABLED=false` and rejects manual joins before they reach the queue. Obtain participant agreement before recording any call.

Keep local environment files, Google browser sessions, recordings and screenshots private.
