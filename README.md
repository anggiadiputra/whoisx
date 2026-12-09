# Domain Management Web App

A comprehensive domain management web application built with Next.js that centralizes WHOIS tracking, automates renewal monitoring, and provides role-based access for managing domain portfolios.

## Features

- **Domains, servers and websites**: track domains with renewal prices and notes, the VPS/hosting they point to,
  and the websites (including subdomains) that run on them
- **WHOIS via RDAP**: lookups go to each registry's own RDAP server (from IANA's bootstrap registry), with rdap.org as fallback
- **Expiry tracking**: days to expiry in Indonesian (WIB) calendar days, with dashboard stats and filters
- **Bulk actions**: add, refresh WHOIS, assign to a server or delete many domains at once
- **Roles**: ADMIN (everything), STAFF (manage domains, servers and websites), FINANCE (read-only)
- **WhatsApp reminders**: a daily message at 08:00 WIB about domains and servers close to expiry, through Fonnte
- **Activity log** of sign-ins and changes

## Tech Stack

- **Frontend**: Next.js 15 + TypeScript + Tailwind CSS + shadcn/ui + TanStack Query
- **Backend**: Next.js API Routes + Prisma ORM
- **Database**: Cloudflare D1 (SQLite)
- **Auth**: NextAuth (email + password, JWT sessions re-checked against the database), optional Cloudflare Turnstile
- **Deployment**: Cloudflare Workers (OpenNext) with a daily Cron Trigger
- **Tests**: Vitest (`npm test`)

## Quick Start

### Prerequisites

- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone and setup**:
   ```bash
   git clone <repository-url>
   cd domain-manager
   npm install
   ```

2. **Environment Configuration**:
   Create `.env.local`:
   ```bash
   NEXTAUTH_SECRET="your-secret-key-here"
   NEXTAUTH_URL="http://localhost:3000"
   ```

3. **Database Setup**: `npm run dev` uses a local D1 database that wrangler keeps in `.wrangler/`
   (`npm install` already runs `prisma generate`):
   ```bash
   npm run db:migrate:local
   npm run db:seed      # optional sample users (password123), local only
   ```

4. **Start Development Server**:
   ```bash
   npm run dev
   ```

5. **Open Application**:
   Navigate to [http://localhost:3000](http://localhost:3000)

## API Endpoints

All routes need a signed-in user unless noted. Writes need ADMIN or STAFF; user and settings routes need ADMIN.

### Domains
- `GET /api/domains` - List domains with stats. Filters: `search` (domain, registrar, notes), `expiring=N` (0–N days),
  `expiringAfter=N`, `status`, `registrar`, `sortBy`, `sortOrder`. Add `page` (+ `pageSize`, max 100) for one page plus
  `total` and `matching` (ids of every match, for bulk select); the Domains page and dashboard use this
- `POST /api/domains` - Add a domain and look up its WHOIS
- `GET|PUT|DELETE /api/domains/[id]` - Details, update price/notes (only fields sent change), delete
- `POST /api/domains/[id]/update-whois` - Refresh WHOIS
- `POST|DELETE /api/domains/[id]/assign-server` - Point a domain at a server, or unassign it

### WHOIS
- `POST /api/whois` - Single lookup (cached 24 hours)
- `POST /api/whois/batch` - Up to 100 domains

### Notifications
- `GET|PUT /api/settings/whatsapp` - WhatsApp settings (the Fonnte token is write-only)
- `POST /api/notifications/whatsapp` - Send a test message
- `GET|POST /api/cron/expiry-reminders` - Daily reminder. The Cron Trigger calls it with a token derived from
  `NEXTAUTH_SECRET`; an admin can `GET` it to preview today's message without sending

## WHOIS (RDAP)

`src/lib/rdap.ts` reads IANA's RDAP bootstrap (`https://data.iana.org/rdap/dns.json`, cached per Worker for a day)
to find each TLD's registry server, e.g. `.com` → Verisign, `.id`/`.co.id` → PANDI. TLDs without an entry go to
`https://rdap.org/`. A 404 from the registry means the domain is not registered and is not retried.

## WhatsApp reminders

Admins set them up in Settings → WhatsApp and Settings → Notifications:
- A Fonnte token and one or more target numbers (comma-separated).
- **Daily reminder** (08:00 WIB): one message listing domains and servers that expire in exactly the "reminder" or
  "warning" number of days, daily within the "critical" window, and for a week after they expire. Before sending,
  WHOIS is refreshed for domains in the warning window (up to 10 per run), so a renewed domain drops off the list.
- **Expiry date changed**: a message when a WHOIS refresh finds a new expiry date (usually a renewal).

The schedule is `triggers.crons` in `wrangler.jsonc`; `worker.ts` wraps the OpenNext worker and adds the `scheduled` handler.

## Security notes

- Server and website passwords are stored encrypted (AES-256-GCM, `src/lib/secret-box.ts`) with a key derived from
  `NEXTAUTH_SECRET`. Only ADMIN and STAFF receive them; FINANCE never does. Passwords saved before encryption are
  encrypted the next time the Servers or Websites list is loaded. **Changing `NEXTAUTH_SECRET` makes stored passwords
  unreadable** (they show as empty and have to be entered again), and also signs everyone out.
- Sessions are re-checked against the database on every request: suspending, deleting or changing a user's role
  takes effect immediately.
- There is always at least one active ADMIN: the last one can't be demoted, suspended or deleted.
- The activity log is written only by the API routes; there is no endpoint to add entries.

## Features Roadmap

- [ ] Email notifications
- [ ] Registrar API integration for auto-renewal
- [ ] CSV/Excel export
- [ ] Webhook integrations

## Development

### Project Structure
```
src/
├── app/
│   ├── (app)/          # Signed-in pages: dashboard, domains, servers, websites, users, settings
│   ├── api/            # API routes
│   └── auth/           # Sign-in and sign-up
├── components/         # App components; ui/ holds the shadcn/ui primitives
├── hooks/
├── lib/
│   ├── auth.ts         # NextAuth options
│   ├── permissions.ts  # requireSession / requireManager / requireAdmin
│   ├── rdap.ts         # WHOIS lookups
│   ├── domain-whois.ts # Storing lookups on domains
│   ├── expiry*.ts      # Day counting and the reminder message
│   ├── whatsapp.ts     # Fonnte + WhatsApp settings
│   └── __tests__/      # Vitest unit tests
prisma/schema.prisma    # Data model (D1/SQLite)
migrations/             # SQL migrations applied with wrangler
worker.ts               # Worker entry: OpenNext handler + Cron Trigger
```

### Key Commands
```bash
npm run dev          # Start development server
npm test             # Unit tests
npm run lint         # ESLint
npm run build        # Build for production
npm run preview      # Run the production Worker locally (http://localhost:8787)
npm run db:migrate:local    # Apply migrations/ to the local D1 database
npm run db:migrate:remote   # Apply migrations/ to the production D1 database
```

### Changing the database schema
Prisma Migrate does not run against D1. After editing `prisma/schema.prisma`:
```bash
npx wrangler d1 migrations create DB describe_the_change
npx prisma migrate diff --from-local-d1 --to-schema-datamodel prisma/schema.prisma --script \
  --output migrations/<the file wrangler created>.sql
npm run db:migrate:local
```

## Production Deployment

### Cloudflare Workers

The app runs on Workers through [OpenNext](https://opennext.js.org/cloudflare) with a
[D1](https://developers.cloudflare.com/d1/) database bound as `DB` in `wrangler.jsonc`.

**Deploy from GitHub (Workers Builds)**, in the Worker's Settings → Build:
- Build command: `npx opennextjs-cloudflare build`
- Deploy command: `npm run db:migrate:remote && npx wrangler deploy` (applies new migrations, then deploys)

**Or deploy from your machine** (after `npx wrangler login`):
```bash
npm run db:migrate:remote
npm run deploy
```

A second, separate deployment (its own Worker and empty D1 database on another Cloudflare account) is defined
under `env.diurusin` in `wrangler.jsonc`:

```bash
npm run db:migrate:diurusin   # apply new migrations to that database
npm run deploy:diurusin       # build and deploy that Worker
```

Commands that target it take `--env diurusin`, e.g. `npx wrangler d1 execute DB --remote --env diurusin --command "..."`.

Before the first deploy:
1. Set `NEXTAUTH_URL` in `wrangler.jsonc` (`vars`) to the Worker URL or your custom domain.
2. Add the `NEXTAUTH_SECRET` secret (dashboard → Settings → Variables and Secrets, or `npx wrangler secret put NEXTAUTH_SECRET`).

Settings → Security (admins) has two switches:
- **Public Sign Up**: when off, admins add accounts from the Users page.
- **Cloudflare Turnstile**: a bot check on the sign-in form. Create a widget for your domain in the Cloudflare dashboard
  (Turnstile → Add widget), paste its site key and secret key, pass the test check and save. If you ever get locked out,
  turn it off with:
  ```bash
  npx wrangler d1 execute DB --remote --command "UPDATE app_settings SET value = 'false' WHERE key = 'turnstileEnabled'"
  ```

New sign-ups get the STAFF role. To make the first admin, sign up and then run:
```bash
npx wrangler d1 execute DB --remote --command "UPDATE users SET role = 'ADMIN' WHERE email = 'you@example.com'"
```

To try the Worker locally, copy `.dev.vars.example` to `.dev.vars` and run `npm run preview`.

Password hashing (login, password changes) uses more CPU than the Workers Free plan allows per request, so plan on
Workers Paid.

The daily reminder runs from the Cron Trigger in `wrangler.jsonc`. To try it locally, run `npm run preview` and open
`http://localhost:8787/cdn-cgi/handler/scheduled`, or sign in as an admin and use "Lihat pesan pengingat hari ini" in
Settings → Notifications.

## Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add feature'`
4. Push to branch: `git push origin feature-name`
5. Submit pull request

## License

MIT License - see LICENSE file for details

## Support

For issues and feature requests, please use the GitHub issues page.