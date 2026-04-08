# Sanctorum

A monorepo with a React frontend and backend.

## Project Structure

- **fe/** – React frontend (Vite, TypeScript, Tailwind, shadcn/ui)
- **backend/** – Backend (to be implemented)

## Quick Start

### Frontend

```bash
cd fe
npm install
npm run dev
```

## Frontend Scripts

Run from the `fe/` directory:

| Command | Description |
| ------- | ----------- |
| `npm run dev` | Start dev server (localhost:5173) |
| `npm run build` | Production build |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |

## Adding shadcn components

From the `fe/` directory:

```bash
npx shadcn@latest add [component-name]
```

Example: `npx shadcn@latest add card dialog`
