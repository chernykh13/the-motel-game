# PLAYDECK Access API

Server-authoritative account and entitlement service for the PLAYDECK desktop launcher.

## Environment
- DATABASE_URL: Neon PostgreSQL connection string.
- JWT_SECRET: random secret, at least 32 characters.
- ADMIN_TOKEN: private owner token, at least 32 characters.
- PORT: provided by Render.

## Routes
- POST /v1/auth/register and /v1/auth/login
- GET /v1/me and POST /v1/access/request
- GET /v1/admin/users
- POST /v1/admin/users/:id/grants
- POST /v1/admin/users/:id/revoke
- POST /v1/launch-tickets
- POST /v1/launch-tickets/consume

New accounts start without entitlements and request access. Admin grants are per game. Notifications are queued server-side and delivered to the launcher on its next poll. Game launch uses a short-lived, single-use ticket; exported game executables reject direct launches without one.

Passwords use salted scrypt hashes. Launcher sessions are signed, time-limited JWTs. The admin token is held only by the API environment and entered by the owner in PLAYDECK.
