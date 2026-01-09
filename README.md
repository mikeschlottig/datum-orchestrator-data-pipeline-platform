# Datum Orchestrator

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/mikeschlottig/datum-orchestrator-data-pipeline-platform)

A modern full-stack application built on Cloudflare Workers, featuring a React frontend with shadcn/ui components, Hono backend API, and Durable Objects for stateful persistence. This template provides a production-ready foundation for scalable web apps with seamless edge deployment.

## Features

- **Full-Stack Architecture**: React + TypeScript frontend served via Cloudflare Pages/Assets, powered by Hono API on Workers.
- **Durable Objects**: Built-in global state management with SQLite-backed storage for counters, lists, and custom data.
- **Modern UI**: shadcn/ui components, Tailwind CSS with custom design system, dark mode, animations, and responsive layout.
- **Data Fetching**: TanStack Query for optimistic updates, caching, and background sync.
- **Developer Experience**: Hot reload, TypeScript end-to-end, Vite bundling, Bun scripts, ESLint, and error reporting.
- **API Routes**: Pre-built endpoints for testing (health, counter, demo items CRUD).
- **Sidebar Layout**: Optional collapsible sidebar with search and navigation.
- **Production Ready**: CORS, logging, error boundaries, client error reporting, and observability.

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, shadcn/ui, Tailwind CSS, Lucide icons, TanStack Query, React Router, Framer Motion, Sonner toasts.
- **Backend**: Cloudflare Workers, Hono, Durable Objects (SQLite).
- **Utilities**: Zod validation, Immer, Zustand, clsx, Tailwind Merge.
- **Dev Tools**: Bun, Wrangler, ESLint, TypeScript 5.x.
- **Styling**: Tailwind with animations, CSS variables, glassmorphism effects.

## Quick Start

### Prerequisites

- [Bun](https://bun.sh/) (package manager and runtime)
- [Cloudflare Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/install-and-update/)
- Cloudflare account with Workers/Pages enabled

### Installation

1. Clone the repository:
   ```bash
   git clone <repository-url>
   cd datum-orchestrator-rkughbmwgwa22u6jijpty
   ```

2. Install dependencies:
   ```bash
   bun install
   ```

3. Generate Worker types (optional, for IDE support):
   ```bash
   bun run cf-typegen
   ```

### Development

Start the development server:
```bash
bun run dev
```

- Frontend: Available at `http://localhost:3000`
- API: Proxied at `http://localhost:3000/api/*`
- Edit `src/pages/HomePage.tsx` for UI, `worker/userRoutes.ts` for API routes.

Access Durable Object demo endpoints:
- `GET /api/demo` - Fetch items
- `POST /api/demo` - Add item
- `GET /api/counter` - Get counter
- `POST /api/counter/increment` - Increment

### Build & Preview

Build for production:
```bash
bun run build
```

Preview the build:
```bash
bun run preview
```

### Deployment

Deploy to Cloudflare Workers/Pages:

1. Authenticate with Wrangler:
   ```bash
   wrangler login
   ```

2. Deploy:
   ```bash
   bun run deploy
   ```

This deploys the Worker (with assets) to your default Cloudflare account.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/mikeschlottig/datum-orchestrator-data-pipeline-platform)

**Configuration**: Edit `wrangler.jsonc` for custom bindings, environments, or Durable Object migrations.

## Usage Examples

### Frontend Data Fetching

```tsx
// Example in a React component
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

const { data } = useQuery({
  queryKey: ['demo'],
  queryFn: () => fetch('/api/demo').then(res => res.json()),
});

const queryClient = useQueryClient();
const mutation = useMutation({
  mutationFn: (item) => fetch('/api/demo', { method: 'POST', body: JSON.stringify(item) }),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['demo'] }),
});
```

### Custom API Routes

Add routes in `worker/userRoutes.ts`:
```ts
app.get('/api/custom', (c) => c.json({ message: 'Hello!' }));
```

Reloads automatically in dev mode.

### Durable Objects

Access global storage via `GlobalDurableObject`:
```ts
const stub = env.GlobalDurableObject.get(env.GlobalDurableObject.idFromName('global'));
await stub.fetch('https://example.com/method');
```

Extend `worker/durableObject.ts` for custom methods.

## Project Structure

```
├── src/              # React frontend
├── worker/           # Hono API + Durable Objects
├── shared/           # Shared types
├── tailwind.config.js # Design system
└── wrangler.jsonc    # Cloudflare config
```

## Customization

- **UI Components**: Add shadcn components via `npx shadcn-ui@latest add <component>`
- **Theme**: Edit `src/index.css` CSS variables.
- **Sidebar**: Customize `src/components/app-sidebar.tsx` or remove from layout.
- **Routes**: Update `src/main.tsx` for new pages.
- **Remove Demo**: Replace `src/pages/HomePage.tsx` content.

## Troubleshooting

- **Types**: Run `bun run cf-typegen` after `wrangler` changes.
- **CORS**: Enabled for `/api/*`.
- **Storage**: Durable Objects auto-migrate on deploy.
- **Errors**: Check Worker logs via `wrangler tail`.

## Contributing

1. Fork the repo.
2. Create a feature branch.
3. Run `bun run lint` and `bun run dev`.
4. Submit PR.

## License

MIT License. See [LICENSE](LICENSE) for details.