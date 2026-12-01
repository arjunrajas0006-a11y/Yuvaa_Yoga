# Yuvaa Yoga – Full-Stack Starter

React + Vite frontend and Flask REST API for rebuilding the Yuvaa Yoga public website, member portal and admin panel.

## Included
- Flask application factory, SQLAlchemy, Flask-Migrate, JWT, CORS and rate limiting
- Registration/login/current-user endpoints with password hashing and roles
- Public home/course/teacher/event/gallery/video/download/article APIs and enquiry submission
- Admin course/category/member/test/question management and enquiry workflows
- Generic admin CRUD/status workflow for teachers, events, testimonials, sliders, galleries,
  videos, downloads, press articles and partners
- Member profile, favourites, pending purchase records, course meeting access and exam attempts
- Server-side exam deadline and scoring service (correct answers are never sent to members)
- Password reset token creation and single-use reset consumption
- React public course catalogue, course detail/enquiry, registration, login and dashboard views
- Environment templates and basic tests

## Not included / requires configuration
- Payment gateway: provider and production credentials must be confirmed. The purchase endpoint is intentionally not represented as paid; implement verified provider order + webhook before granting access.
- Email delivery/password-reset email transport
- Complete parity for every legacy admin page (teachers, events, galleries, videos, downloads, press, sliders, partners, settings, etc.)
- Full legacy database import. Map `yuvayoga_db.sql` table-by-table before importing production records.
- Production deployment, TLS, object storage and monitoring.

## Requirements
- Python 3.11+
- Node.js 20+
- MySQL/MariaDB (or SQLite for local smoke testing)

## Backend setup (PowerShell)
```powershell
cd backend
py -3 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env: SECRET_KEY, JWT_SECRET_KEY and DATABASE_URL
flask --app run.py db init
flask --app run.py db migrate -m "initial schema"
flask --app run.py db upgrade
flask --app run.py seed-admin
flask --app run.py run --debug
```
API: `http://127.0.0.1:5000/api/v1`
Health: `GET /api/v1/health`

For an existing initialized migrations folder, skip `db init`; use migrate + upgrade.

## Frontend setup
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```
Frontend: `http://localhost:5173`
During local development, Vite proxies `/api` requests to Flask, so either Vite port (`5173` or `5174`) works without browser CORS errors. For deployments where the API is hosted separately, set `VITE_API_BASE_URL` to that API's `/api/v1` URL.

## First admin
Set `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD` in backend `.env` before running:
```powershell
flask --app run.py seed-admin
```
Do not use a shared/demo password. Change it before any production use.

## Login accounts and roles

There is **one login page** (`/login`) for **two roles**:

| Role | How the account is created | What the user can access |
|---|---|---|
| `member` | Anyone can register at `/register`. Registration assigns the member role automatically. | Public website, member dashboard (`/dashboard`), profile (`/profile`) and published online tests (`/tests`). |
| `admin` | Only the site owner provisions an administrator with `seed-admin` and the private `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` environment variables. Public registration cannot create admins. | Admin dashboard/content manager (`/admin`) plus member routes. Admin-only API operations require an admin JWT. |

### Member sign-in
1. Open the frontend at `http://localhost:5173/register`.
2. Enter a name, email and password of at least 10 characters; submit to create a member account.
3. Registration signs the member in automatically. Later, use `/login` with that email and password.
4. The member dashboard links to profile editing and online tests. Course enrolment becomes active only after a verified payment integration (not currently configured).

### Administrator sign-in
1. Set a unique admin email and password (12+ characters) in `backend/.env` as `INITIAL_ADMIN_EMAIL` and `INITIAL_ADMIN_PASSWORD`.
2. From the backend environment, run `flask --app run.py seed-admin` once.
3. Open `/login` and sign in with that provisioned email and password. There is no public admin registration form.
4. The Admin link opens `/admin`. Direct unauthenticated access redirects to login; a member trying `/admin` is sent back to the member dashboard.

The login form is shared. The backend verifies the account and attaches its role to the signed JWT; the frontend uses `/api/v1/auth/me` to restore the session after reload. The legacy demo credentials are not valid for this local application.

### Frontend page ↔ API connection

| Frontend route | Backend API used |
|---|---|
| `/`, `/courses`, `/courses/:slug`, `/teachers`, `/events`, `/gallery`, `/blog`, `/resources`, `/contact` | Public `/api/v1/public/*` endpoints |
| `/login`, `/register` | `/api/v1/auth/login`, `/api/v1/auth/register`; restored sessions use `/api/v1/auth/me` |
| `/dashboard`, `/profile`, `/tests` | Authenticated `/api/v1/member/*` endpoints (dashboard selects admin dashboard API for admins) |
| `/admin` | Admin-only `/api/v1/admin/*` content APIs |

The videos/downloads page is connected to the public content APIs. Admin-created content is published only when its status matches the relevant public API (`published`, or `active` for teachers). Password-reset endpoints exist, but password-reset email delivery is not configured, so self-service reset is not yet a complete user flow.

## Main API routes
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password`
- `GET /api/v1/auth/me`
- `GET /api/v1/public/home`
- `GET /api/v1/public/courses`
- `GET /api/v1/public/courses/<slug>`
- `GET /api/v1/public/teachers`
- `GET /api/v1/public/events`
- `GET /api/v1/public/gallery`
- `GET /api/v1/public/videos`
- `GET /api/v1/public/downloads`
- `GET /api/v1/public/articles`
- `POST /api/v1/public/course-enquiries`
- `POST /api/v1/public/contact-enquiries`
- `GET /api/v1/member/courses`
- `GET/PATCH /api/v1/member/profile`
- `POST/DELETE /api/v1/member/courses/<id>/favourite`
- `POST /api/v1/member/courses/<id>/purchase`
- `GET /api/v1/member/courses/<id>/meetings`
- `GET/POST /api/v1/admin/courses`
- `GET/PATCH/DELETE /api/v1/admin/courses/<id>`
- `GET/POST /api/v1/admin/categories`
- `GET/PATCH /api/v1/admin/members`
- `GET/POST /api/v1/admin/tests`
- `GET/POST /api/v1/admin/tests/<id>/questions`
- `GET/POST /api/v1/admin/content/<resource>`
- `PATCH/DELETE /api/v1/admin/content/<resource>/<id>`
- `GET /api/v1/admin/enquiries`
- `GET /api/v1/member/tests`
- `POST /api/v1/member/tests/<id>/attempts`
- `PUT /api/v1/member/attempts/<id>/answers/<question_id>`
- `POST /api/v1/member/attempts/<id>/submit`

## Testing
Run the backend tests from `backend/` with the project virtual environment activated:
```powershell
python -m pytest
```

Run the frontend production build from the project root:
```powershell
npm --prefix frontend run build
```

For manual Member/Admin login journeys, protected-route checks, content-management scenarios, and responsive UI checks, follow [docs/TEST_PLAN.md](docs/TEST_PLAN.md).

## Security notes
- JWT access tokens are returned from login for this starter. Store them carefully; for production browser applications consider secure HttpOnly cookies plus CSRF protection.
- Restrict CORS to the real frontend origin.
- Use HTTPS, strong unique secrets, database backups and external object storage in production.
- Never expose `.env`, database credentials, payment secrets or admin-only test answer keys.
- Payment must be verified server-side and idempotently before creating an active enrolment.
- The SQL dump contains legacy fields and status codes. This starter uses a clean schema and is not a drop-in replacement for the legacy schema.
