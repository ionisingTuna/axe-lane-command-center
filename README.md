# Axe Lane Command Center

A staff dashboard for axe-throwing venues: lane status, groups and session timers on one screen, so the floor crew can see what's open, who's up and which sessions are about to wrap.

The landing page at `/` introduces the app with an illustrated example lane board. The staff dashboard itself lives at `/app`.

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

Requires Node.js and npm.

```sh
npm install
npm run dev
```

The dev server runs on port 8080. Other scripts: `npm run build` (production build), `npm run lint` and `npm run preview`.

## Local backend development

The local development API handles lane setup and session timers. The existing `/app` dashboard is **not connected to it**. The separate `/staff` pilot runs only in local dev mode. It doesn't import browser data, and its API accepts no group details, team leads or notes. Timer status is calculated from server time; a timer can finish while the browser is closed.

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

## Editing via Lovable

This project is linked to Lovable: https://lovable.dev/projects/8e228d5c-9933-46e6-bdd2-a99a9835518e. Changes made in Lovable are committed back to this repo automatically, and pushed changes are reflected in Lovable.
