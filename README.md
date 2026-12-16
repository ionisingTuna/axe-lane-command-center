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

- All state is held in the browser in memory (React context). Refreshing the page resets lanes, groups and sessions to the built-in examples; there is no backend, database or sign-in.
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

## Editing via Lovable

This project is linked to Lovable: https://lovable.dev/projects/8e228d5c-9933-46e6-bdd2-a99a9835518e. Changes made in Lovable are committed back to this repo automatically, and pushed changes are reflected in Lovable.
