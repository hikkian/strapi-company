# Company Stack Documentation

Company is a monorepo with a Strapi CMS backend, React frontend, PostgreSQL database, and Qdrant vector search. The stack serves the public website, Strapi admin panel, contact forms, gated library downloads, and AI chat with lead transfer into Bitrix.

## 1. Purpose And Scope

This document covers the technical documentation required for deployment, operation, and support of the project:

- system and infrastructure requirements
- installation, deployment, update, and recovery procedures
- architecture and module composition
- API and integrations, including Bitrix24 and SMTP
- configuration parameters
- administrator and user operating guide

## 2. Repository Structure

```text
company-strapi/
├── docker-compose.yml
├── scripts/
│   ├── docker-up.sh
│   ├── docker-down.sh
│   ├── docker-reset-data.sh
│   ├── generate-env.sh
│   ├── healthcheck.sh
│   ├── backup-postgres.sh
│   ├── restore-postgres.sh
│   └── import-strapi-export-to-postgres.sh
├── company-main/         # React + Vite frontend
├── new-front/            # secondary frontend prototype, not used by docker-compose
└── strapi-backend/       # Strapi v5 backend + admin panel
```

## 3. System Requirements

### Application runtime

- Linux VPS/VDS or VM with Docker support
- Docker Engine 24+
- Docker Compose v2+
- x86_64 / amd64 environment is the primary tested target

### Recommended server baseline

- CPU: 2 vCPU minimum, 4 vCPU recommended
- RAM: 4 GB minimum, 8 GB recommended for rebuilds and Strapi admin build
- Disk: 20 GB minimum, SSD recommended
- Network: outbound HTTPS access to Docker Hub, npm registry, and external APIs

### Local development requirements

- Node.js 20.x to 24.x
- npm 9+

### Network ports

- `8080` - public frontend via nginx
- `1337` - Strapi backend and admin
- `5432` - PostgreSQL, bound to localhost by default
- `6333`, `6334` - Qdrant, bound to localhost by default

## 4. Infrastructure Requirements

The production-like stack is containerized and depends on four services from [docker-compose.yml](docker-compose.yml):

| Service | Role | Storage |
|---|---|---|
| `frontend` | Public site and reverse proxy to Strapi | container image |
| `strapi` | CMS, API, admin panel, integrations | uploads volume |
| `postgres` | primary relational database | named volume |
| `qdrant` | vector storage for AI knowledge search | named volume |

Named Docker volumes:

- `postgres_data`
- `strapi_uploads`
- `qdrant_data`

Important operational note:

- application images do not contain PostgreSQL content
- CMS content lives in PostgreSQL
- uploaded files live in `strapi_uploads`

## 5. Architecture And Modules

### High-level architecture

```text
Browser
  -> frontend (nginx + static React build)
     -> /api/*, /admin/* proxied to Strapi
        -> PostgreSQL
        -> Qdrant
        -> Bitrix lead endpoint
        -> SMTP server
        -> Google Gemini APIs
```

### Frontend modules

Main frontend application: [company-main](company-main)

Operational note:

- `company-main` is the only frontend used by `docker-compose.yml`
- `new-front` exists in the repository, but is currently a secondary/stale frontend and is not deployed by default

Key responsibilities:

- public pages and routing
- locale-aware content loading from Strapi
- contact forms and newsletter forms
- library gated access modal
- AI chat widget UI

Key page modules:

- main page
- contacts page
- products and product detail pages
- library page
- media page and articles
- cases and case detail pages
- about page
- universal CMS-driven page

### Backend modules

Main backend application: [strapi-backend](strapi-backend)

Key responsibilities:

- Strapi admin panel
- single types and collection types for site content
- lead submission endpoint
- newsletter subscription endpoint
- gated library access email delivery endpoint
- AI chat endpoint with Qdrant search and Gemini generation
- career application submission endpoint

### Content model summary

Important single types:

- home page
- about page
- contacts page
- products page
- cases page
- library page
- media page
- header
- footer
- chat widget

Important collections:

- products
- cases
- success stories
- testimonials
- media posts
- library resources
- offices
- vacancies
- categories for products, media, and library

## 6. Installation And Deployment

### 6.1 Initial setup

Create root environment file:

```bash
bash scripts/generate-env.sh
```

Then review `.env` and fill the values that match your environment before first start.

Default local Docker behavior:

- Strapi starts in `develop` mode so Content-Type Builder can edit schemas
- schema changes are written back into `strapi-backend/src`, `config`, `database`, `public`, and `types`
- the same `docker-compose.yml` is used for both local editing and production-style startup

To switch the same stack to production behavior, set these variables in `.env` before startup:

- `STRAPI_BUILD_MODE=production`
- `STRAPI_NODE_ENV=production`
- `STRAPI_COMMAND=start`

Minimum production checklist before running containers:

- set a stable `PUBLIC_URL`
- set `STRAPI_PUBLIC_URL` if API/download links must point to a different public host than the site
- fill all Strapi secrets generated in `.env`
- configure Bitrix variables if lead delivery is required
- configure Microsoft/SMTP variables if email delivery is required
- keep `ALLOW_INSECURE_OUTBOUND_TLS=false` unless Bitrix uses a self-signed certificate and you explicitly accept that risk

Start full stack:

```bash
docker compose --env-file .env up -d --build
```

Or use wrapper:

```bash
bash scripts/docker-up.sh
```

Open:

- site: `http://localhost:8080`
- admin: `http://localhost:1337/admin`

### 6.2 Stop stack

```bash
docker compose --env-file .env down
```

Or:

```bash
bash scripts/docker-down.sh
```

### 6.3 Health check

```bash
bash scripts/healthcheck.sh http://localhost:8080
```

Checks:

- frontend root page
- admin route
- API locales endpoint

For client-server migration, also verify these manually after first boot:

- create or log into the first Strapi admin account
- open `Cases page` and `Media page` in CMS and confirm share button settings are visible
- open `AI Config` in CMS and fill Gemini settings before enabling AI chat publicly
- submit one lead form and one library-access request end to end

### 6.4 Update procedure

Standard update flow:

1. pull or copy the new project version
2. verify `.env`
3. back up PostgreSQL and uploads
4. rebuild containers
5. run health check

Commands:

```bash
bash scripts/backup-postgres.sh
docker compose --env-file .env up -d --build
bash scripts/healthcheck.sh http://localhost:8080
```

### 6.5 Reset all local data

```bash
bash scripts/docker-reset-data.sh
```

This removes containers and named volumes.

## 7. Backup And Restore

### 7.1 Backup

```bash
bash scripts/backup-postgres.sh
```

Creates:

- `backups/postgres-YYYYMMDD-HHMMSS.sql`
- `backups/uploads-YYYYMMDD-HHMMSS.tar`

### 7.2 Restore

```bash
bash scripts/restore-postgres.sh backups/postgres-YYYYMMDD-HHMMSS.sql backups/uploads-YYYYMMDD-HHMMSS.tar
```

### 7.3 Import Strapi export into PostgreSQL

```bash
SOURCE_EXPORT_FILE=/path/to/strapi-export.tar.gz bash scripts/import-strapi-export-to-postgres.sh
```

This script:

- validates required secrets
- cleans invalid export links
- imports entities into PostgreSQL
- restarts Strapi and frontend
- copies uploads into the Strapi volume

## 8. Configuration Parameters

### 8.1 Root `.env`

Root `.env` is consumed by Compose and helper scripts.

| Variable | Required | Description |
|---|---|---|
| `POSTGRES_DB` | yes | PostgreSQL database name |
| `POSTGRES_USER` | yes | PostgreSQL user |
| `POSTGRES_PASSWORD` | yes | PostgreSQL password |
| `PUBLIC_URL` | recommended in production | canonical public site URL used by Strapi and public links |
| `STRAPI_PUBLIC_URL` | optional | override for public API/download links when they must differ from `PUBLIC_URL` |
| `APP_KEYS` | yes | Strapi app keys |
| `API_TOKEN_SALT` | yes | Strapi API token salt |
| `ADMIN_JWT_SECRET` | yes | admin JWT secret |
| `TRANSFER_TOKEN_SALT` | yes | transfer token salt |
| `JWT_SECRET` | yes | JWT secret |
| `ENCRYPTION_KEY` | yes | Strapi encryption key |
| `BODY_FORM_LIMIT` | optional | form body size limit |
| `BODY_JSON_LIMIT` | optional | JSON body size limit |
| `BODY_TEXT_LIMIT` | optional | text body size limit |
| `BODY_MAX_FILE_SIZE` | optional | max upload size for request body |
| `UPLOAD_SIZE_LIMIT` | optional | upload plugin size limit |
| `CHAT_WEBHOOK_URL` | optional | external chat webhook URL |
| `CHAT_WEBHOOK_BEARER_TOKEN` | optional | bearer token for webhook |
| `CHAT_WEBHOOK_TIMEOUT_MS` | optional | webhook timeout in ms |
| `BITRIX_LEAD_URL` | optional | Bitrix lead API URL |
| `BITRIX_API_KEY` | optional | Bitrix API key |
| `ALLOW_INSECURE_OUTBOUND_TLS` | optional | set to `true` only for integrations behind self-signed TLS |
| `STRAPI_ADMIN_EMAIL` | optional | admin email used by maintenance scripts such as label sync or seed scripts |
| `STRAPI_ADMIN_PASSWORD` | optional | admin password used by maintenance scripts |
| `MICROSOFT_CLIENT_ID` | optional | Microsoft Entra ID application client ID |
| `MICROSOFT_CLIENT_SECRET` | optional | Microsoft Entra ID application client secret value |
| `MICROSOFT_TENANT_ID` | optional | Microsoft Entra ID tenant ID |
| `MICROSOFT_ALLOWED_DOMAIN` | optional | allowed email domain restriction for Microsoft mail integration |
| `MICROSOFT_DEFAULT_FROM` | optional | mailbox address used as SMTP sender |
| `MICROSOFT_DEFAULT_REPLY_TO` | optional | reply-to address for outbound mail |
| `SMTP_HOST` | optional | SMTP host, defaults to `smtp.office365.com` |
| `SMTP_PORT` | optional | SMTP port, defaults to `587` |
| `SMTP_SECURE` | optional | `true` for SMTPS, `false` for STARTTLS |
| `SMTP_USER` | optional | SMTP username if required by the selected provider |
| `SMTP_PASS` | optional | SMTP password if required by the selected provider |
| `SMTP_FROM` | optional | fallback sender address if `MICROSOFT_DEFAULT_FROM` is empty |

Important note:

- `PUBLIC_URL` should not be left empty in production if you use library access emails, admin-triggered mail sends, or stable absolute links
- `STRAPI_PUBLIC_URL` is useful when the public site and the public API/download endpoint are served from different domains
- maintenance scripts now read `STRAPI_ADMIN_EMAIL` and `STRAPI_ADMIN_PASSWORD` from environment or the root `.env`
- do not commit a populated `.env` to a shared repository or deliver it through unsecured channels

### 8.2 Runtime container parameters

Strapi service receives these key runtime settings from Compose:

- `HOST=0.0.0.0`
- `PORT=1337`
- `NODE_ENV=production`
- `DATABASE_CLIENT=postgres`
- `DATABASE_HOST=postgres`
- `VECTOR_DB_URL=http://qdrant:6333`
- `PUBLIC_URL` for canonical backend/site URL
- `STRAPI_PUBLIC_URL` for library download links when needed
- `ALLOW_INSECURE_OUTBOUND_TLS=false` by default; set to `true` only for self-signed outbound integrations

## 9. API And Integrations

### 9.1 Public API endpoints

Core custom endpoints:

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/lead` | submit lead from main/contact forms |
| `POST` | `/api/chat` | AI chat request |
| `POST` | `/api/newsletter/subscribe` | newsletter subscription |
| `POST` | `/api/library/access-request` | gated material email delivery |
| `POST` | `/api/application/submit` | career application submission |

### 9.2 Bitrix integration

Bitrix is used to receive leads from:

- website forms
- AI chat lead extraction

Implementation points:

- [strapi-backend/src/api/lead/controllers/lead.ts](strapi-backend/src/api/lead/controllers/lead.ts)
- [strapi-backend/src/api/chat/controllers/chat.ts](strapi-backend/src/api/chat/controllers/chat.ts)

Payload sent to Bitrix:

- `title`
- `name`
- `lastName`
- `phone`
- `email`
- `comment`
- header `X-API-KEY`

Operational notes:

- self-signed Bitrix certificates are not ignored by default anymore
- if Bitrix is behind a self-signed certificate, set `ALLOW_INSECURE_OUTBOUND_TLS=true` explicitly and treat this as a temporary compatibility mode
- Bitrix errors are logged; website form flow is non-blocking

### 9.3 Microsoft 365 SMTP OAuth integration

Microsoft 365 SMTP OAuth is used for:

- gated library material delivery
- job application notifications
- optional library resource newsletter sends

Implementation points:

- [strapi-backend/src/utils/email.ts](strapi-backend/src/utils/email.ts)
- [strapi-backend/src/api/library-access/controllers/library-access.ts](strapi-backend/src/api/library-access/controllers/library-access.ts)
- [strapi-backend/src/api/application/controllers/application.ts](strapi-backend/src/api/application/controllers/application.ts)

Required environment variables:

- `MICROSOFT_CLIENT_ID`
- `MICROSOFT_CLIENT_SECRET`
- `MICROSOFT_TENANT_ID`
- `MICROSOFT_DEFAULT_FROM`

Transport variables:

- `SMTP_HOST` defaults to `smtp.office365.com`
- `SMTP_PORT` defaults to `587`
- `SMTP_SECURE` defaults to `false` and uses STARTTLS

Microsoft tenant requirements:

1. register an application in Microsoft Entra ID
2. add `Office 365 Exchange Online` application permission `SMTP.SendAsApp`
3. grant admin consent
4. register the application service principal in Exchange Online
5. grant mailbox access / send-as rights for the sender mailbox used in `MICROSOFT_DEFAULT_FROM`

How mail sending works:

1. Strapi requests an app-only OAuth token from Microsoft Entra using client credentials
2. the provider requests the scope `https://outlook.office365.com/.default`
3. Nodemailer opens an SMTP connection to Microsoft 365
4. SMTP authenticates with OAuth2 using XOAUTH2 instead of a mailbox password
5. Exchange Online accepts or rejects the send based on app permission and mailbox rights

### 9.4 AI stack

AI chat depends on:

- Gemini API key stored in CMS config
- Qdrant vector database
- product knowledge indexed by `product_slug`
- published AI config and indexed content in Strapi

Implementation point:

- [strapi-backend/src/api/chat/controllers/chat.ts](strapi-backend/src/api/chat/controllers/chat.ts)

## 10. Administrator Guide

### 10.1 Admin access

- admin URL: `http://<host>:1337/admin`
- in Docker, frontend nginx may also proxy admin routes depending on environment, but direct `1337/admin` is the reference route

### 10.2 Typical administrator actions

- edit single types for page content
- manage collection entries: products, cases, posts, offices, resources
- upload files and media
- configure library resources and gated materials
- configure AI system prompt and Gemini key in CMS
- configure share buttons for cases and media in the corresponding single types
- localize content using Strapi i18n

### 10.3 Admin label sync

Because Strapi stores admin layout and labels in DB, schema changes may require resync.

Commands in [strapi-backend/package.json](strapi-backend/package.json):

```bash
cd strapi-backend
npm run labels:apply
npm run labels:sync
npm run labels:apply:snapshot
```

These commands require valid admin credentials. Provide `STRAPI_ADMIN_EMAIL` and `STRAPI_ADMIN_PASSWORD` in the root `.env` or in the shell environment before running them.

### 10.4 Content publication workflow

Recommended sequence:

1. edit content in draft
2. verify locale version
3. publish entity
4. validate on frontend page
5. for library resources, verify file and email template if gated

## 11. User Guide

### 11.1 Public website user actions

Users can:

- browse pages and CMS content
- submit contact forms
- subscribe to newsletter
- request gated library materials by email
- communicate through AI chat widget
- submit job applications

### 11.2 Expected public flows

Contact form:

- user enters name, phone/email, message
- backend validates payload
- lead is sent to Bitrix if configured

Library access:

- user opens gated material modal
- enters name, email, consent
- backend generates a time-limited access link and sends email via configured mail transport

AI chat:

- user opens widget
- backend queries Qdrant and Gemini
- if model produces lead trigger with valid data, lead is sent to Bitrix

## 12. Operations And Maintenance

### 12.1 Start only specific services

```bash
docker compose --env-file .env up -d strapi frontend
docker compose --env-file .env up -d postgres qdrant
```

### 12.2 Rebuild selected services

```bash
docker compose --env-file .env up -d --build strapi frontend
```

### 12.3 Useful diagnostics

```bash
docker compose --env-file .env ps
docker logs company-strapi
docker logs company-frontend
bash scripts/healthcheck.sh http://localhost:8080
```

### 12.4 Pre-go-live checklist

- verify `.env` contains production secrets only and is not committed anywhere public
- rotate any admin credentials that were ever used in development or shared during setup
- confirm `PUBLIC_URL` and `STRAPI_PUBLIC_URL` resolve externally from the client environment
- keep `ALLOW_INSECURE_OUTBOUND_TLS=false` unless there is a documented exception
- verify AI chat with a real `AI Config` entry in CMS
- verify one outbound email and one Bitrix lead in the target environment
- back up PostgreSQL and uploads before final content migration

## 13. Troubleshooting

### Frontend opens, but API returns 502

Possible causes:

- Strapi is not listening on `1337`
- Strapi failed during startup
- nginx proxy cannot connect to upstream container

Check:

```bash
docker compose --env-file .env ps
docker logs company-strapi
docker logs company-frontend
```

### Docker build fails when downloading base image

Typical symptom:

- TLS handshake timeout to Docker Hub

Actions:

- retry later
- `docker pull node:20-bookworm-slim`
- then rebuild stack

### Bitrix lead not delivered

Check:

- `BITRIX_LEAD_URL`
- `BITRIX_API_KEY`
- `ALLOW_INSECURE_OUTBOUND_TLS` only if the target uses a self-signed certificate
- Strapi logs for HTTP status and response body

### SMTP email not delivered

Check:

- SMTP credentials in `.env`
- target recipient email in CMS
- attachment availability in `public/uploads`

## 14. Notes For Handover And Support

For support and handover, keep these artifacts together:

- project repository
- root `.env`
- PostgreSQL backup
- uploads backup
- built image archive if deployment uses offline transfer

For a full environment transfer, image archive alone is not enough. You also need:

- PostgreSQL data
- uploads data

Security note:

- if this repository ever contained a real `.env` or real admin credentials, rotate them before client go-live even if they were later removed from code
