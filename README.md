**PrintBridge API**

A backend-only REST API for a print brokerage shop. Customers order print jobs the shop cannot produce itself, the shop outsources them to bigger print shops (vendors), collects the finished work, and the customer inspects it and pays the balance on pickup. The API tracks every order, every payment and every status change, emails customers automatically, and uses AI to turn a customer's message into a draft order.

**Stack:** Node.js (ESM, no TypeScript), Express 5, SQLite (or PostgreSQL), Sequelize, express-validator, cookie-based JWT auth, role based access control (RBAC), Winston logging, Resend (email), Groq (AI), dotenv.

**Quick start**

You need Node.js 20 or newer. There is no database server to install: the default database is a single SQLite file.

```bash
npm install
cp .env.example .env          # Windows: copy .env.example .env. Then edit JWT_SECRET

npm run migrate               # creates the tables
npm run seed -- --demo        # creates the admin account, a staff user, a customer, a vendor and an order
npm run dev                   # starts the API with auto restart on http://localhost:3000
```

Default seeded accounts (ensure to change them in your `.env` and `scripts/seedDatabase.js`, if you are coding along with me):

```
Role          Email                  Password
admin        admin@example.com      ChangeMe123
staff        staff@example.com      Password123
```

These logins are for local testing only. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env before seeding a real deployment.

Run the unit tests with `npm test`. They need no database and no `.env`.

**About email in development**

Leave `RESEND_API_KEY` empty and no email is sent. Each email is printed in the terminal and saved in `logs/combined.log` instead. To send real email, create a free [Resend](https://resend.com) account, make an API key, and put it in `.env`.

The demo customer has no email address unless you set `DEMO_CUSTOMER_EMAIL` in `.env` before running `npm run seed -- --demo`. Set it to **your own address** to receive the emails.

Resend's free plan has sending limits, and until you verify a domain it may only deliver to the email address you registered with. Check Resend's current rules. If you test with your own Resend key, use your own email address on the demo customer.

**About AI**

`POST /api/v1/ai/order-draft` calls the [Groq](https://console.groq.com) API. Create a free account, make an API key and put it in `GROQ_API_KEY`. Without a key, or when Groq is down or rate limited, the endpoint answers `503` and the shop enters the order by hand. If a model name stops working, choose a current one from the Groq console and set `GROQ_MODEL`.

**Try it with curl**

```bash
# 1. Log in as the seeded admin. -c saves the cookie to a file
curl -c jar.txt -X POST localhost:3000/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"ChangeMe123"}'

# 2. Create a customer (use your own email) and note the id in the response. -b sends the saved cookie
curl -b jar.txt -X POST localhost:3000/api/v1/customers -H 'Content-Type: application/json' \
  -d '{"name":"Ada Okafor","phone":"08012345678","email":"you@example.com"}'

# 3. Create an order for that customer (amounts are in kobo)
curl -b jar.txt -X POST localhost:3000/api/v1/orders -H 'Content-Type: application/json' \
  -d '{"customerId":"<customer-id>","title":"500 brochures A4 tri-fold","quantity":500,"quoteAmount":18500000}'

# 4. Pay a deposit of 30 percent or more. The order confirms itself
curl -b jar.txt -X POST localhost:3000/api/v1/orders/<order-id>/payments -H 'Content-Type: application/json' \
  -d '{"type":"DEPOSIT","amount":5550000,"method":"TRANSFER"}'

# 5. Ask the AI to draft an order from a message
curl -b jar.txt -X POST localhost:3000/api/v1/ai/order-draft -H 'Content-Type: application/json' \
  -d '{"text":"I need 200 wedding invitation cards, cream paper, gold foil, by 12 December"}'
```

In Postman or Insomnia the cookie is stored automatically after login.

**Endpoints**

All API routes live under `/api/v1`. The health check is at the root.

Method Path Access Purpose |

| GET | `/health` | public | Health check |
| POST | `/api/v1/auth/login` | public | Log in and set the auth cookie |
| POST | `/api/v1/auth/logout` | public | Clear the auth cookie |
| GET | `/api/v1/auth/me` | logged in | The current user |
| POST | `/api/v1/auth/register` | admin | Create a staff or admin account |
| POST | `/api/v1/customers` | staff, admin | Create a customer |
| GET | `/api/v1/customers` | staff, admin | List customers (`page`, `limit`, `q`) |
| GET | `/api/v1/customers/:id` | staff, admin | One customer |
| PATCH | `/api/v1/customers/:id` | staff, admin | Update a customer |
| POST | `/api/v1/vendors` | admin | Create a vendor |
| GET | `/api/v1/vendors` | staff, admin | List vendors (`page`, `limit`, `q`) |
| GET | `/api/v1/vendors/:id` | staff, admin | One vendor |
| PATCH | `/api/v1/vendors/:id` | admin | Update a vendor |
| POST | `/api/v1/orders` | staff, admin | Create an order (starts as `QUOTED`) |
| GET | `/api/v1/orders` | staff, admin | List orders (`page`, `limit`, `q`, `status`) |
| GET | `/api/v1/orders/:id` | staff, admin | One order with customer, vendor, payments and history |
| PATCH | `/api/v1/orders/:id` | staff, admin | Set the vendor, vendor cost or due date |
| POST | `/api/v1/orders/:id/status` | staff, admin | Move the order to its next status |
| POST | `/api/v1/orders/:id/payments` | staff, admin | Record a deposit, balance or refund |
| GET | `/api/v1/orders/:id/payments` | staff, admin | Payments, amount paid and balance due |
| POST | `/api/v1/orders/:id/notify` | staff, admin | Send the "ready for pickup" email again |
| POST | `/api/v1/ai/order-draft` | staff, admin | Draft an order from free text (a suggestion only) |
| GET | `/api/v1/admin/stats` | admin | Orders by status, outstanding balance, profit |
| GET | `/api/v1/admin/users` | admin | List users (`q`, `role`, pagination) |
| PATCH | `/api/v1/admin/users/:id/role` | admin | Make someone `staff` or `admin` |
| PATCH | `/api/v1/admin/users/:id/status` | admin | Activate or deactivate an account |

The full contract is in `docs/api-spec.yaml` (open it in Swagger Editor). The tables are described in `docs/database-schema.md`.

**Response format**

```json
{ "success": true,  "message": "Order created", "data": { "order": { } }, "meta": { } }
{ "success": false, "message": "Validation failed", "errors": [{ "field": "title", "message": "title must be at least 3 characters" }] }
```

Lists add a `meta` object: `page`, `limit`, `totalItems`, `totalPages`, `hasNextPage`, `hasPreviousPage`. Every order response includes `amountPaid`, `balanceDue` and `allowedNextStatuses`, so a frontend never has to copy the business rules.

Money is always a whole number of kobo (100 kobo = 1 naira).

**Order workflow**

```
QUOTED → DEPOSIT_PAID → SENT_TO_VENDOR → IN_PRODUCTION → COLLECTED → READY_FOR_PICKUP → COMPLETED
```

`QUOTED`, `DEPOSIT_PAID` and `SENT_TO_VENDOR` orders can also become `CANCELLED`. `COMPLETED` and `CANCELLED` are final.

Moving to Rule
`DEPOSIT_PAID` Payments must reach `MIN_DEPOSIT_PERCENT` (default 30) percent of the quote. This happens automatically when that payment is recorded
`SENT_TO_VENDOR` The order needs a vendor and a vendor cost
`COMPLETED` The balance must be exactly zero

The customer is emailed when the order becomes `DEPOSIT_PAID` and `READY_FOR_PICKUP`.

**Folder structure**

```
printbridge-api/
├── src/
│   ├── config/
│   │   ├── env.js                 reads and validates environment variables
│   │   ├── database.js            Sequelize connection (SQLite, or PostgreSQL with DATABASE_URL)
│   │   └── middleware.js          global middleware (helmet, cors, parsers, logging, cookies)
│   ├── controllers/               read the request, call a service, send the response
│   │   ├── authController.js
│   │   ├── customerController.js
│   │   ├── vendorController.js
│   │   ├── orderController.js
│   │   ├── aiController.js
│   │   └── adminController.js
│   ├── models/                    Sequelize models and relationships
│   │   ├── User.js  Customer.js  Vendor.js  Order.js
│   │   ├── Payment.js  StatusHistory.js  Notification.js
│   │   └── index.js
│   ├── routes/                    URL paths wired to middleware and controllers
│   │   ├── authRoutes.js  customerRoutes.js  vendorRoutes.js
│   │   ├── orderRoutes.js  aiRoutes.js  adminRoutes.js
│   │   └── index.js
│   ├── services/                  business logic and database work
│   │   ├── authService.js  customerService.js  vendorService.js
│   │   ├── orderService.js  adminService.js
│   │   ├── notificationService.js   sends and records customer emails
│   │   ├── aiService.js             builds the prompt and checks the answer
│   │   └── tokenService.js          JWT helpers
│   ├── middlewares/
│   │   ├── authMiddleware.js      authenticate: who are you?
│   │   ├── roleMiddleware.js      authorize: what may you do? (RBAC)
│   │   ├── validationMiddleware.js
│   │   ├── errorMiddleware.js     404 handler and central error handler
│   │   └── rateLimiter.js
│   ├── utils/
│   │   ├── validation.js          express-validator rules
│   │   ├── logger.js              Winston logger
│   │   ├── reference.js           order reference generator
│   │   ├── pagination.js
│   │   ├── response.js
│   │   ├── AppError.js
│   │   ├── money.js
│   │   └── constants.js
│   ├── helpers/
│   │   ├── emailHelper.js         Resend and the email templates
│   │   └── groqHelper.js          calls the Groq API with fetch
│   ├── app.js                     builds the Express app (no listening, easy to test)
│   └── server.js                  connects to the database and starts listening
├── tests/
│   ├── unit/                      pagination, order reference and workflow tests
│   ├── integration/
│   └── e2e/
├── docs/
│   ├── api-spec.yaml
│   └── database-schema.md
├── logs/                          combined.log and error.log are written here
├── scripts/
│   ├── migrate.js
│   └── seedDatabase.js
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

**How a request flows**

```
Request
  → global middleware (request id, helmet, cors, body parsers, cookies, logging)
  → router (/api/v1/orders)
  → authenticate (verify cookie, load user)
  → authorize (check role)
  → validate (express-validator rules)
  → controller (thin)
  → service (business logic, Sequelize)
  → response  { success, message, data }

Any error thrown along the way → errorHandler → { success: false, message }
```

Express 5 forwards errors from `async` handlers to the error handler by itself, so there is no `try/catch` or `asyncHandler` wrapper in the controllers. Throw an `AppError` and the client gets the right status code.

**Where each concept lives**

Concept Files

| ESM, dotenv | `"type": "module"` in `package.json`, `src/config/env.js` |
| Sequelize models and relations | `src/models/` |
| Validation and sanitising | `src/utils/validation.js`, `src/middlewares/validationMiddleware.js` |
| Cookies | `src/controllers/authController.js`, `src/config/middleware.js` |
| Authentication (JWT in an httpOnly cookie) | `src/middlewares/authMiddleware.js`, `src/services/tokenService.js` |
| RBAC | `src/middlewares/roleMiddleware.js`, `src/routes/adminRoutes.js`, `src/routes/vendorRoutes.js` |
| Business rules and the order workflow | `src/services/orderService.js`, `ORDER_TRANSITIONS` in `src/utils/constants.js` |
| Logging | `src/utils/logger.js`, request logging in `src/config/middleware.js` |
| Email (external service 1: Resend) | `src/helpers/emailHelper.js`, `src/services/notificationService.js` |
| AI (external service 2: Groq) | `src/helpers/groqHelper.js`, `src/services/aiService.js` |
| Centralised error handling | `src/utils/AppError.js`, `src/middlewares/errorMiddleware.js` |
| Pagination | `src/utils/pagination.js` |
| Rate limiting | `src/middlewares/rateLimiter.js` |

**Design decisions worth discussing in class**

1. **A state machine, not free-form status changes.** `ORDER_TRANSITIONS` puts the allowed path in one readable table, and the deposit, vendor and balance rules sit in one function (`applyStatusChange`). The API also returns `allowedNextStatuses`, so a frontend never has to copy them.
2. **A database transaction around the status and its history.** A status can never change without its history row, and a payment and the automatic confirmation it triggers succeed or fail together.
3. **Money in whole kobo.** Decimals can cause rounding errors. Whole numbers cannot.
4. **Emails are sent after the database change and are not awaited.** The request does not wait for the mail provider. A failure is logged and saved as `FAILED` in the `notifications` table, and never breaks a payment or a status change.
5. **The database enforces unique order references.** Instead of "check, then insert" (which two requests can race through), the service inserts and retries with a new random reference if the unique constraint fails.
6. **AI output is a suggestion.** The draft is checked field by field, labelled `needsReview`, and never saved automatically. If Groq fails, the endpoint answers `503` and the shop carries on by hand.
7. **The user is loaded from the database on every authenticated request.** A role change or a deactivated account takes effect immediately instead of when the token expires.
8. **Login takes the same time for an unknown email and a wrong password,** so nobody can discover which emails are registered.
9. **RBAC at route level.** Vendor writes, user management and statistics are admin-only. There is no public sign-up: an admin creates staff accounts.
10. **Shop-wide orders.** All staff see all orders, because the work is shared. Only admin actions are restricted.
11. **Payments are never edited.** A mistake is corrected with a `REFUND` row, so the balance can always be proved by adding the rows.
12. **The database is chosen by configuration.** SQLite by default, PostgreSQL when `DATABASE_URL` is set. Nothing else in the code changes.

**Production notes**

- Set `NODE_ENV=production`, a long random `JWT_SECRET` (at least 32 characters is enforced), `BASE_URL` to your real domain, and serve over HTTPS. Cookies are `Secure` automatically in production.
- Behind Nginx or a load balancer set `TRUST_PROXY=1`, otherwise rate limiting sees only the proxy.
- If the frontend is on a different site, set `COOKIE_SAMESITE=none` (HTTPS required) and list the frontend in `CORS_ORIGINS`. Add CSRF protection in that case.
- `npm run migrate` uses `sequelize.sync()`, which is fine for learning. Real projects should move to versioned migrations (`sequelize-cli` or `umzug`).
- SQLite is one file. Back it up regularly (copy `database.sqlite` every night, and keep one copy off the server). To move to PostgreSQL, run `npm i pg pg-hstore` and set `DATABASE_URL`, then `npm run migrate`.
- To email any customer, verify a domain in Resend and set `EMAIL_FROM` to an address on it. The free plans of Resend and Groq have limits, so the system treats a failed email or an unavailable AI as normal and keeps working.
- Run with a process manager such as PM2, or in Docker. `server.js` already shuts down gracefully on SIGTERM.

**Ideas for future work**
Customer order tracking page, artwork file uploads, scheduled reminders for uncollected jobs, SMS or WhatsApp notifications, profit and vendor scorecard reports, printable receipts, email verification and password reset, caching of vendor lists, versioned migrations, integration and end-to-end tests.
