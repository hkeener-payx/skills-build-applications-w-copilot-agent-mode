# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep React components focused on rendering and route navigation, and route API access through a shared `src/api` client. Each view will render an accessible loading state, API error alert, meaningful empty state, and returned data.
- Logic tier decision: Use small Express routes in `src/routes` to validate requests and delegate persistence or aggregation work to `src/services`, while keeping request/response handling outside Mongoose models.
- Data tier decision: Define required, typed Mongoose schemas in `src/models`, preserve team memberships as ObjectId arrays, and keep seed data in `src/scripts/seed.ts` using an idempotent upsert/fixture-preservation strategy.
- Activity tracking approach: Validate `userId` and `teamId` with `mongoose.Types.ObjectId.isValid`, verify that both referenced records exist, and reject malformed or missing inputs with `400`/`404` responses rather than allowing cast errors to produce `500`. Set `points` and `occurredAt` in the API/model flow, then expose the created and listed records through `/api/activities`.
- Team management approach: Reject teams without a name with `400`, require a mascot at the data tier, default `members` to an empty array, and normalize supplied member ObjectIds. Create and list teams through `/api/teams` with `name`, `mascot`, and `members` intact.
- Leaderboard approach: Aggregate activities by team, sum `points`, join the team name, sort descending, and assign a 1-based `rank` in the returned leaderboard.
- Workout suggestions approach: Resolve the user by email, derive the most relevant focus from that user's recent activities or `fitnessGoal`, select matching workout records, and include a reason referencing the activity or goal. Return a deliberate `4xx` for an unknown email.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Verifies Mongoose required fields, ObjectId relationships, team member defaults, and idempotent seeded fixtures.
  - Current result: 4 model/seed-contract tests fail; the seeding test passes.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Verifies activity and team CRUD behavior, deliberate `4xx` responses, leaderboard ranking, and workout matching.
  - Run after the data tier; failure indicates missing routes, incomplete validation, or incorrect aggregation/recommendation logic.
  - Current result: all 4 API contract tests fail.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Verifies route rendering, API requests, loading and empty states, returned data, and accessible API-error alerts.
  - Run after API behavior is stable; failure indicates a presentation or shared-client mismatch.
  - Current result: all 15 presentation contract tests fail.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Verifies the Express/TypeScript implementation type-checks without emitting files.
  - Current result: passes.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Verifies React/TypeScript type-checking and creates the Vite production bundle.
  - Current result: passes.

Implementation order:

1. Implement and pass data-tier schemas and seed behavior.
2. Implement team and activity routes, including validation and status-code handling.
3. Implement leaderboard aggregation and workout suggestions.
4. Run the API contract suite and backend build.
5. Implement the shared frontend API client and four presentation views.
6. Run the frontend contract suite and frontend build.
