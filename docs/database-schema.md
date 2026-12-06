**The Database Schema**

SQLite by default (a single file, `database.sqlite`), or PostgreSQL when `DATABASE_URL` is set. Both are managed through Sequelize models in `src/models/`. Column names are snake_case in the database and camelCase in JavaScript. Types below are the PostgreSQL names. SQLite stores them with its own, more flexible types (for example, enums are saved as text).

users 1 ───< orders >─── 1 customers
vendors 1 ───< orders
orders 1 ───< payments
orders 1 ───< status_history
orders 1 ───< notifications
users 1 ───< payments, status_history (who recorded it)

All money columns are whole numbers of **kobo** (100 kobo = 1 naira), so `18500000` means NGN 185,000.

**users**

The shop's staff and admins. There is no public sign-up: an admin creates accounts.

Column Type Notes
id UUID, primary key
name varchar(100)
email varchar(255), unique Stored in lower case
password_hash varchar(255) bcrypt hash. Never returned by the API
role enum(`staff`, `admin`) Default `staff`. Drives RBAC
is_active boolean `false` blocks login and every authenticated request
last_login_at timestamp, nullable  
created_at, updated_at timestamp

**customers**

The people who place print orders.

Column Type Notes
id UUID, primary key
name varchar(100)
phone varchar(20), nullable
email varchar(255), nullable Needed to email the customer. Without it the notification is saved as `SKIPPED`
address varchar(255), nullable
created_at, updated_at timestamp

Index: `name`.

**vendors**

The bigger print shops that produce the jobs the shop cannot print itself.

Column Type Notes
id UUID, primary key
name varchar(100)
contact_person varchar(100), nullable
phone varchar(20), nullable
address varchar(255), nullable
created_at, updated_at timestamp

**orders**

One row per customer order. The core table of the system.

| Column                 | Type                                   | Notes                                                                                                          |
| ---------------------- | -------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| id                     | UUID, primary key                      |                                                                                                                |
| reference              | varchar(32), unique                    | Readable code such as `PB-2026-48213`. The database enforces uniqueness and the service retries on a collision |
| customer_id            | UUID, foreign key to customers         | `RESTRICT`: a customer who has orders cannot be deleted                                                        |
| vendor_id              | UUID, foreign key to vendors, nullable | `SET NULL`. Set before the order is sent out                                                                   |
| created_by             | UUID, foreign key to users, nullable   | `SET NULL`                                                                                                     |
| title                  | varchar(200)                           | For example `500 brochures A4 tri-fold`                                                                        |
| quantity               | integer                                |                                                                                                                |
| specs                  | text, nullable                         | Paper, finish and other details                                                                                |
| quote_amount           | integer                                | What the customer pays, in kobo                                                                                |
| vendor_cost            | integer, nullable                      | What the vendor charges the shop, in kobo                                                                      |
| due_date               | date, nullable                         |                                                                                                                |
| status                 | enum                                   | See the workflow below. Default `QUOTED`                                                                       |
| created_at, updated_at | timestamp                              |                                                                                                                |

Indexes: unique on `reference`, plus `customer_id`, `status` and `created_at`.

**Status workflow**

`ORDER_TRANSITIONS` in `src/utils/constants.js` is the single source of truth.

| From               | May move to                   |
| ------------------ | ----------------------------- |
| `QUOTED`           | `DEPOSIT_PAID`, `CANCELLED`   |
| `DEPOSIT_PAID`     | `SENT_TO_VENDOR`, `CANCELLED` |
| `SENT_TO_VENDOR`   | `IN_PRODUCTION`, `CANCELLED`  |
| `IN_PRODUCTION`    | `COLLECTED`                   |
| `COLLECTED`        | `READY_FOR_PICKUP`            |
| `READY_FOR_PICKUP` | `COMPLETED`                   |
| `COMPLETED`        | nothing (final)               |
| `CANCELLED`        | nothing (final)               |

Business rules checked in `applyStatusChange` in `src/services/orderService.js`:

- `DEPOSIT_PAID` needs payments of at least `MIN_DEPOSIT_PERCENT` (default 30) percent of the quote.
- `SENT_TO_VENDOR` needs a vendor and a vendor cost.
- `COMPLETED` needs a balance of exactly zero.

**payments**

One row per payment. Rows are never edited. A mistake is corrected with a `REFUND` row.

| Column      | Type                                 | Notes                                                                         |
| ----------- | ------------------------------------ | ----------------------------------------------------------------------------- |
| id          | integer, auto increment, primary key |                                                                               |
| order_id    | UUID, foreign key to orders          | Deleting an order deletes its payments                                        |
| type        | enum(`DEPOSIT`, `BALANCE`, `REFUND`) |                                                                               |
| amount      | integer                              | In kobo. Always positive. A refund is subtracted when the total is calculated |
| method      | enum(`CASH`, `TRANSFER`, `POS`)      |                                                                               |
| recorded_by | UUID, foreign key to users, nullable | `SET NULL`                                                                    |
| created_at  | timestamp                            | The time of the payment. The table has no `updated_at`                        |

Index: `order_id`.

**status_history**

A log of every status change, written in the same database transaction as the change itself.

| Column | Type | Notes |
| id | integer, auto increment, primary key | |
| order_id | UUID, foreign key to orders | Deleting an order deletes its history |
| from_status | varchar(20), nullable | Empty for the first row, when the order is created |
| to_status | varchar(20) | |
| changed_by | UUID, foreign key to users, nullable | `SET NULL` |
| note | varchar(255), nullable | |
| created_at | timestamp | The table has no `updated_at` |

Index: `(order_id, created_at)`.

**notifications**

One row per email the system tried to send to a customer.

| Column | Type | Notes |
| id | integer, auto increment, primary key | |
| order_id | UUID, foreign key to orders | Deleting an order deletes its notifications |
| recipient | varchar(255), nullable | The email address |
| subject | varchar(255), nullable | |
| status | enum(`SENT`, `FAILED`, `SKIPPED`) | `SKIPPED` means the customer has no email address |
| provider_id | varchar(100), nullable | The message id returned by Resend |
| error | text, nullable | Why it failed or was skipped |
| created_at | timestamp | The table has no `updated_at` |

Index: `order_id`.

**Values that are calculated, not stored**

`amountPaid`, `balanceDue` and `allowedNextStatuses` are calculated every time an order is read, from the `payments` table and the status workflow. Profit (the quote minus the vendor cost) is calculated in `getShopStats` for completed orders. Storing them would create a second place that could disagree with the payments.

**Why `status_history` and `payments` are separate tables**

`orders.status` answers "where is this order now?" instantly. `status_history` answers "who moved it, when, and why?". `payments` keeps every naira that came in or went out, so the balance can always be proved by adding the rows. Neither table is ever edited, which makes them a trustworthy record when a customer disputes a payment.
