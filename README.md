# Asset Status Service

A Node.js/TypeScript API and Next.js dashboard for synthetic vehicle, generator, and radio readings. Each reading is evaluated using configurable rules; operators can create or update assets, while viewers can only read them. Asset changes and login attempts are recorded in the append-only audit log.

## Run locally with Docker Compose

1. Copy `.env.example` to `.env` and replace every `replace-with-...` value. `JWT_SECRET` must contain at least 32 characters. Keep `.env` private. `COOKIE_SECURE=false` is for local HTTP only; set it to `true` behind HTTPS.
2. Start the database, API, and dashboard:

   ```sh
   docker compose up --build
   ```

3. Open <http://localhost:3000>. Sign in as `viewer@example.com` or `operator@example.com` using the corresponding password from `.env`.

The first backend start applies the database migration, creates the two configured users, and inserts 50 deterministic synthetic assets. Repeated starts do not overwrite existing assets or add duplicate seed audit entries. The API listens on port 4000 and the dashboard on port 3000.

`docker compose down` stops the services and preserves database data. `docker compose down -v` also removes the local database volume.

## API and behavior

All API paths below can be reached through the dashboard's `/api` proxy. Login uses an HTTP-only cookie.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `POST` | `/auth/login` | Public | Sign in with email and password |
| `POST` | `/auth/logout` | Public | Clear the login cookie |
| `GET` | `/auth/me` | Signed in | Read the current user and role |
| `POST` | `/readings` | Operator | Create or update an asset reading |
| `GET` | `/assets` | Signed in | List assets; supports `status`, `type`, `page`, and `pageSize` filters |
| `GET` | `/assets/:assetId` | Signed in | Read one asset |
| `GET` | `/audit` | Operator | Read the latest audit entries |

A reading includes `assetId`, `type`, `latitude`, `longitude`, `fuelPercent`, `lastServiceDate` (`YYYY-MM-DD`), and `faultCodes`. Status rules are loaded from [`backend/config/rules.json`](backend/config/rules.json): fuel below the configured critical threshold or any fault code is Critical; low fuel and service more than the configured grace period overdue are Warning. Critical takes precedence over Warning. Every asset create/update is committed atomically with its audit entry.

The dashboard's Map view uses locally bundled Natural Earth country boundaries and the reading coordinates; it does not request public map tiles. Status/type filters and pagination are shared with the list view, and selecting a marker shows the asset details.

## Development checks

Run backend tests and type-check:

```sh
cd backend
npm ci
npm test
npm run build
```

Run frontend lint and production build:

```sh
cd frontend
npm ci
npm run lint
npm run build
```

The frontend expects the API at `http://localhost:4000` during local development. Set `BACKEND_URL` to change the Next.js API proxy destination.

## Architecture note

### Fully offline, customer-hosted deployment

The service has no runtime dependency on a public SaaS API. Deploy the dashboard, API, and PostgreSQL on the customer's network; terminate TLS at the customer's reverse proxy, restrict database access to the API, and store production credentials in the customer's secret manager. For a disconnected installation, build and scan the Docker images and dependencies in an approved connected environment, export them to the customer's image registry or transfer them as image archives, and import them before deployment. Back up PostgreSQL and the rules/configuration through the customer's existing offline backup process. The Compose file is a local demonstration, not a high-availability production topology.

### Multiple source systems

Keep the existing reading schema as the canonical internal format. Add a separately testable adapter per vehicle telematics, generator, and radio source; each adapter authenticates using customer-managed credentials, maps source fields to the canonical schema, validates units and timestamps, then submits readings through the API. For unreliable links or bursty sources, put a durable queue between adapters and ingestion workers, using source identity plus reading time as an idempotency key. Preserve source metadata in the normalized event/audit trail so operators can trace and reconcile updates.

### Scaling to 10,000 assets

Ten thousand current asset records fit comfortably in PostgreSQL. Keep status/type indexes and bounded pagination, monitor query latency and ingestion throughput, and batch or queue incoming readings rather than allowing source systems to overwhelm the API. If measurements justify it, partition the append-only audit/event history by time, add read replicas for dashboard queries, and horizontally scale stateless API/worker instances. Define retention, backup/restore, and recovery objectives before production rollout.

### Four-week plan for 2–3 interns

- **Week 1:** Intern 1 documents source formats and builds one adapter; Intern 2 adds schema/validation and ingestion tests. The senior engineer owns the canonical contract, threat model, and review.
- **Week 2:** Intern 1 implements the remaining source adapters; Intern 2 adds durable ingestion, retries, and idempotency. A third intern, if available, builds operational metrics and seed/demo workflows.
- **Week 3:** Pair on integration tests, load tests at 10,000 assets, and dashboard usability. The senior engineer reviews data integrity, authorization, and failure handling.
- **Week 4:** Fix measured bottlenecks, validate offline installation/backup/restore, document runbooks, and deliver a reviewed demo. The senior engineer owns release readiness and walkthrough preparation.

## Submission checklist

Before submitting, add your live URL if available, repository access, actual hours spent, and an accurate description of AI-tool use to your submission email. Do not include real or sensitive asset data.
