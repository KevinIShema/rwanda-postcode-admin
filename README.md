# Rwanda Postcode Admin

Internal admin dashboard for the Rwanda Postcode and National Addressing System.

This is not a transport/admin/ticket portal. It only manages postcode and address infrastructure.

## Features prepared

- Dashboard overview
- Admin areas
- Addresses
- Postcodes
- Roads
- Parcels
- Buildings
- Approvals
- Corrections
- Imports
- Users
- Reports
- Settings

## Local setup

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Runs on `http://localhost:3001`.

## Admin deployment

Environment variables:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:4000/api
NEXT_PUBLIC_APP_ENV=development
NEXT_PUBLIC_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_MAP_TILE_URL=https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png
```

Staging/production examples:

```bash
NEXT_PUBLIC_API_BASE_URL=https://api.example.com/api
NEXT_PUBLIC_APP_ENV=production
NEXT_PUBLIC_PUBLIC_APP_URL=https://postcodes.example.com
```

Build:

```bash
pnpm install --frozen-lockfile
pnpm build
```

Start:

```bash
pnpm start
```

Deployment placeholders:

- Staging admin URL: `https://admin-staging.example.com`
- Production admin URL: `https://admin.example.com`

To point admin to an API, set `NEXT_PUBLIC_API_BASE_URL` before building. The
admin portal must only call that configured API base URL; do not hardcode local
API hosts in components or services.

Smoke test after deploy:

- Login page loads.
- Dashboard loads after login.
- Protected request works after login.
- Map page loads.
- Pilot areas page loads.
- Logout clears the token and returns to login.
- API base URL is only shown in non-production/debug contexts if needed.

Security notes:

- JWT tokens are stored only in browser storage for admin requests.
- Logout clears the stored token.
- API requests redirect to login on `401`.
- Tokens and passwords must not be logged.
