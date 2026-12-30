# Axe Lane Command Center

A staff dashboard for axe-throwing venues: lane status, groups and session timers on one screen, so the floor crew can see what's open, who's up and which sessions are about to wrap.

https://github.com/user-attachments/assets/ad24016f-d420-4fda-9976-47adfb8043d9

[Watch the 8 second promo](promo/promo.mp4)

## What this proves

Operational dashboard design: live lane state, timers, groups and a staff workflow that stays readable at a glance.

The landing page at `/` introduces the app with an illustrated example lane board. The staff dashboard itself lives at `/app`.

## Screenshots

![Axe Lane dashboard with a sample group using one of six lanes](./lane-dashboard.png)

The local demo with a sample group and session timer.

## Features

- **Lane board**: starts with six lanes; add or remove lanes to match the venue.
- **Groups**: register each group with a name, participant count, event type (birthday, corporate, team building, walk-in...), team lead and notes. The groups panel includes a search filter.
- **Sessions**: start a timed session that assigns a group to a lane, then extend, pause, resume or end it early. Each session can carry its own notes.
- **Live countdowns**: every active lane shows its remaining time. A lane switches to "ending" when 5 minutes are left and frees itself automatically when the time runs out, with a toast notification for each.
- **Status overview**: the header counts available, occupied and ending lanes at a glance.

## Notes

- The dashboard saves lanes, groups and sessions in browser storage. Refreshing keeps the state in that browser profile. The dashboard does not send that data to a server or share it with other devices.
- The lane board on the landing page is an illustration, not live venue data.

## Tech stack

Vite 5, React 18, TypeScript, Tailwind CSS with shadcn/ui (Radix UI), React Router 6, TanStack Query, lucide-react icons and sonner toasts.

## Getting started

Use Node.js 22.18 or newer and npm.

```sh
npm install
npm run dev
```

The dev server runs on port 8080. Other scripts: `npm run build` (production build), `npm run lint` and `npm run preview`.

## Local backend development

The local development API handles lane setup and session timers. The shared board is enabled by `npm run dev:staff`. Open `/staff` directly or choose **Shared lanes** on `/app` to use the same authenticated board. The **Local dashboard** remains separate; its groups and notes never upload to the board. It doesn't import browser data, and its API accepts no group details, team leads or notes. Timer status is calculated from server time; a timer can finish while the browser is closed.

With Node 22.18 or later, start it from the project directory after `npm install`:

```sh
export AXE_BACKEND_TOKEN="$(node -e 'process.stdout.write(require("node:crypto").randomBytes(32).toString("hex"))')"
npm run backend:dev
```

In a second terminal run `npm run dev:staff`, then visit `http://127.0.0.1:8080/staff` and enter the key. Both dev servers bind to loopback. Two browser windows with the same key will see the same board. The key lives only in page memory, so reloads require it again. Do not enter customer names into lane labels.

To inspect the API directly, run this from a shell with the same key:

```sh
curl -H "Authorization: Bearer $AXE_BACKEND_TOKEN" http://127.0.0.1:8787/api/board
```

Use the same bearer token for `POST /api/board/commands` with `Content-Type: application/json`. Commands take `action` and the most recent board `revision`. `addLane` takes `name`; `start` takes `laneId` and `minutes`; `removeLane` takes `laneId`; `pause`, `resume`, `end`, and `extend` take `laneId` and `sessionId`, with `minutes` required for `extend`. On `409`, fetch the board again and check what changed before retrying.

The server listens on `127.0.0.1` only. It stores state in `.axe-lane-board.json` in your home directory by default. `AXE_BOARD_FILE` and `AXE_BACKEND_PORT` override the file and port. Use a file outside the repository, with an existing parent directory. Run only one process per file. This adapter is for development, not a production deployment. Do not expose either port or embed the token in frontend code. If you change `AXE_BACKEND_PORT`, use the same port for both processes. A hosted version needs staff authentication, venue-level access control and durable shared storage.

## Hosted staff board

The hosted `/staff` route is off by default. It keeps one venue board per Cloud project and refreshes every 10 seconds while the board is visible. The `/app` dashboard remains local and is not imported or uploaded. Never put customer details in lane labels. Do not expose the dev servers or carry their shared access key into production.

Owner rollout checklist, after approving hosting and reviewing runtime credits:

1. Verify the backend provides Supabase Postgres and supports email sign-in. Check the usage/billing controls before enabling anything; the board uses database and email auth, with no Edge Function or separate Node host.
2. Apply [`server/staff-board-v1.sql`](server/staff-board-v1.sql) once from the matching project's SQL Editor. It creates an empty membership list, six default lanes, and two RPC entry points. It does not grant existing accounts staff access. Leave `axe_staff_private` out of exposed Data API schemas.
3. In the project's user settings enable email sign-in with magic links, disable public sign-ups and anonymous sign-ins, and verify that Auth allows the exact deployed `https://<app-host>/staff` redirect. Configure the email template to include the confirmation link, not a code alone. Verify delivery and link handling before inviting more staff: sign-in links must open in the same browser profile that requested them.
4. Use the admin user controls to invite or create the approved staff accounts. Once each account exists, grant access by its verified Auth user ID using the SQL Editor (substitute only the confirmed UUID):

   ```sql
   insert into axe_staff_private.members (user_id) values ('<verified-auth-user-uuid>');
   -- Remove access when staff leave, even if they still have a valid sign-in session:
   delete from axe_staff_private.members where user_id = '<verified-auth-user-uuid>';
   ```

5. In the hosting project’s `.env` (browser-only config, not the Secrets panel), set `VITE_AXE_CLOUD_BOARD=true`, `VITE_SUPABASE_URL` to the matching HTTPS Cloud API URL, and `VITE_SUPABASE_PUBLISHABLE_KEY` to its browser publishable (or legacy anon) key. **Never use a service-role or secret key in `VITE_*`.** Confirm the host loads the React app at the direct `/staff` URL. Publish only after the migration/auth checks; verify anonymous and non-member access is denied and two enrolled staff browsers can share status. To turn off the route, remove the flag and rebuild/publish; to revoke staff access immediately, remove their membership row. No data migration is required.

`npm test` runs the migration against a disposable PostgreSQL test engine with stand-in Auth roles, not a real Cloud project. Actual account invitations, email delivery, direct route fallback and the project's Cloud settings must be checked for the selected app before rollout.

## Architecture

```mermaid
flowchart TD
    A["React dashboard: /app"] --> B["LaneContext: lane, group and session state"]
    B <-->|"This browser only"| C["Browser storage"]
    D["Separate /staff pilot, off by default"] --> E["Local Node API for development"]
    D --> F["Hosted staff option: authenticated PostgreSQL RPCs"]
```

## Local setup

```mermaid
flowchart TD
    A["Node.js 22.18 or newer and npm"] --> B["npm install"]
    B --> C["npm run dev: normal dashboard"]
    B --> D["Optional: configure local staff token as documented"]
    D --> E["npm run backend:dev in one terminal"]
    D --> F["npm run dev:staff in another, then open /staff"]
```

## Optional hosted staff-board error reporting

This is off by default and does not apply to the local dashboard or loopback
staff development server. On a separately approved HTTPS production staff
pilot, set `VITE_AXE_STAFF_SENTRY_ENABLED=true` and `VITE_AXE_STAFF_SENTRY_DSN`
to the project DSN before building. `VITE_AXE_STAFF_SENTRY_ENVIRONMENT` can
label the deployment, such as `staging`.

Reporting sends a fixed diagnostic for a 5xx response from the signed-in cloud
staff board, at most once per page. It does not report sign-in, membership or
conflict errors. Staff, venue, lane and session data, raw errors and requests,
logs, tracing and replay are excluded.
