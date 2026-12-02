# NOIR - Live Event Ticketing

Black, multi-page ticketing site. Sign in first, then use the navigation bar to move between **Events**, **Seat selection**, **My tickets** and **Admin**.

**Stack:** Node.js, Express, MongoDB + Mongoose, JWT + bcrypt, GitHub OAuth (Passport), Nodemailer, Socket.IO.

## Pages
| Page | URL | Who |
|---|---|---|
| Sign in / Create account | `/login.html` (opens first) | Everyone |
| Events list | `/events.html` | Signed in |
| Seat picker + live chat | `/event.html?id=...` | Signed in |
| My tickets | `/tickets.html` | Signed in |
| Admin dashboard | `/admin.html` | Admin only |

Visiting any page while signed out sends you to the login page.

## Folder structure (feature modules + MVC)
```
server.js                    boot: env -> DB -> HTTP -> Socket.IO
src/app.js                   Express app and routes
src/config/                  db.js, passport.js (GitHub)
src/modules/auth/            user.model, auth.controller, auth.routes
src/modules/events/          event.model, event.controller, event.routes
src/modules/reservations/    reservation.model, controller, routes
src/middleware/              requireAuth (JWT), requireRole (RBAC), errorHandler
src/realtime/socket.js       Socket.IO + event bus bridge
src/utils/                   mailer, bus, httpError, wrap
scripts/seed.js              demo data
public/                      the pages (HTML), css/, js/
```

## Run locally
1. Install Node.js 18+, MongoDB Community Server and MongoDB Compass. Make sure MongoDB is running.
2. In this folder:
   ```
   npm install
   copy .env.example .env        (Mac/Linux: cp .env.example .env)
   ```
3. Edit `.env` and set `JWT_SECRET` to a long random text.
4. `npm run seed`
5. `npm run dev`, then open http://localhost:5001
6. Compass: connect to `mongodb://127.0.0.1:27017` and open database `noirtickets`.

Demo logins: `customer@noir.test / Guest@123` and `admin@noir.test / Admin@123`.

This project uses port **5001** and database **noirtickets**, so it can run next to another Node project that uses 5000.

## GitHub OAuth
1. GitHub -> Settings -> Developer settings -> OAuth Apps -> New OAuth App.
2. Homepage: `http://localhost:5001` | Callback: `http://localhost:5001/api/auth/github/callback`
3. Put Client ID and Secret in `.env`, restart.

## Email
Create a Gmail App Password (needs 2-Step Verification) and set `EMAIL_USER` and `EMAIL_PASS` in `.env`. Without them emails are only logged in the console.

## Test checklist
- Open `/` while signed out: it must land on the login page.
- Sign in: it must go to Events. Use the navbar to visit My tickets.
- Customer cannot open `/admin.html` (redirected) and `POST /api/events` returns 403.
- Two browsers: reserve a seat in one, the other seat map and "seats left" change instantly.
- Reserve the same seat twice: 409 message.
- Cancel a ticket: seats free up live. Check your email for the confirmation.

## GitHub repo
```
git init
git add .
git commit -m "Initial commit: NOIR ticketing backend"
git branch -M main
git remote add origin https://github.com/<you>/noir-tickets.git
git push -u origin main
```
Commit after each phase. Never commit `.env`.

## Deploy
Use a free MongoDB Atlas cluster for the live site (a local DB is not reachable from the internet). On Render: build `npm install`, start `npm start`, and set env vars `MONGO_URI`, `JWT_SECRET`, `EMAIL_USER`, `EMAIL_PASS`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL=https://<app>.onrender.com/api/auth/github/callback`. Create a second GitHub OAuth app for the live URL. Run `npm run seed` once against Atlas.

## Viva notes
- Flow: route -> `requireAuth` -> `requireRole` -> controller -> model -> JSON; errors go to `errorHandler`.
- Passwords: bcrypt hash in the User `pre('save')` hook; login returns a JWT.
- No double booking: `findOneAndUpdate({ takenSeats: { $nin: wanted } }, { $push })` is atomic.
- Real time: controllers emit on `utils/bus.js`; `realtime/socket.js` forwards to Socket.IO rooms.
- Front-end guard: every page calls `Noir.requireLogin()` which checks the token with `/api/auth/me`.
