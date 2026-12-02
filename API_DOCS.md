# NOIR API Documentation

Base URL: `http://localhost:5001/api` (deployed: `https://<your-app>.onrender.com/api`)
Protected routes need: `Authorization: Bearer <JWT>`. Roles: `customer`, `admin`.
Every response is JSON: `{ success: true|false, ... }`.

## Auth
| Method | Route | Access | Body / notes |
|---|---|---|---|
| POST | `/auth/signup` | Public | `{name, email, password}` -> `{token, user}` (role always `customer`) |
| POST | `/auth/signin` | Public | `{email, password}` -> `{token, user}` |
| GET | `/auth/me` | Signed in | Current user |
| PUT | `/auth/me` | Signed in | `{name?, password?}` |
| GET | `/auth/github` | Public | Redirects to GitHub |
| GET | `/auth/github/callback` | Public | Redirects to `/auth-success.html#token=<JWT>` |

## Events
| Method | Route | Access | Notes |
|---|---|---|---|
| GET | `/events` | Public | Query: `search`, `category`, `past=true` |
| GET | `/events/:id` | Public | Includes `takenSeats`, `capacity`, `seatsLeft` |
| POST | `/events` | **Admin** | `{title, category, venue, startsAt, ticketPrice, rows, seatsPerRow, description}` |
| PUT | `/events/:id` | **Admin** | Any field. Layout (rows / seatsPerRow) locked after first sale |
| DELETE | `/events/:id` | **Admin** | Cancels its reservations |

Seats are labelled by row letter + number, e.g. `A1`, `C10`.

## Reservations (sign-in required)
| Method | Route | Access | Notes |
|---|---|---|---|
| POST | `/reservations` | Any user | `{eventId, seats:["A1","A2"]}` max 8. 409 if a seat is taken. Sends email, emits live events |
| GET | `/reservations/mine` | Any user | Own reservations |
| GET | `/reservations` | **Admin** | All reservations |
| GET | `/reservations/:id` | Owner / Admin | One reservation |
| PUT | `/reservations/:id/cancel` | Owner / Admin | Frees the seats |

## Socket.IO
Connect: `io({ auth: { token } })`.
| Direction | Event | Payload |
|---|---|---|
| client -> server | `event:join` / `event:leave` | `eventId` |
| client -> server | `chat:send` | `{eventId, text}` |
| server -> client | `seats:changed` | `{eventId, takenSeats, seatsLeft}` (room `event:<id>`) |
| server -> client | `availability` | `{eventId, seatsLeft}` (everyone) |
| server -> client | `reservation:made` | `{code, eventTitle, seats}` (the buyer) |
| server -> client | `admin:alert` | `{customerName, eventTitle, seats}` (admins) |
| server -> client | `chat:message` | `{name, text, at}` |

## Status codes
200, 201, 400 validation, 401 not signed in, 403 wrong role, 404 not found, 409 conflict (seat taken / duplicate email), 501 GitHub not configured.

## curl examples
```bash
curl -X POST http://localhost:5001/api/auth/signin -H "Content-Type: application/json" \
  -d '{"email":"admin@noir.test","password":"Admin@123"}'

curl -X POST http://localhost:5001/api/reservations -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" -d '{"eventId":"EVENT_ID","seats":["A1","A2"]}'
```
