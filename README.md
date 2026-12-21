<<<<<<< HEAD
# ShopEase Link - https://shopease-fullstack-ecommerce.vercel.app/

A full-stack e-commerce demo: **Spring Boot 4.1.1 (Java 25)** REST API + **React 19.3 / Vite 8.3** storefront and admin area, backed by **MySQL 8.4**.

Customers can register, browse and search the catalogue, filter by category, manage a cart, check out with a **simulated** payment and track their orders. Admins manage products, categories and orders from a dashboard.


> This is a demo project. Payments are simulated, the seeded credentials below are for **local development only**, and the schema is managed with Hibernate `ddl-auto: update` rather than migrations.

## Tech stack

| Layer    | Technology |
|----------|------------|
| Backend  | Java 25, Spring Boot 4.1.1, Spring Web MVC, Spring Security 7 (stateless JWT, HS256 via the OAuth2 resource server), Spring Data JPA / Hibernate 7, Bean Validation, Maven |
| Frontend | React 19.3, Vite 8.3, React Router 7, Bootstrap 5.3 + Bootstrap Icons, plain JavaScript |
| Database | MySQL 8.4 |

## Repository layout

```
shopease/
├── backend/                     Spring Boot API (Maven)
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/shopease/
│       │   ├── config/          AppProperties, SecurityConfig (JWT, CORS, route rules)
│       │   ├── security/        TokenService (issues JWTs)
│       │   ├── entity/          User, Category, Product, Cart, CartItem, Order, OrderItem + enums
│       │   ├── repository/      Spring Data repositories
│       │   ├── dto/             Request/response records + Mapper
│       │   ├── service/         Business logic, @Transactional boundaries, simulated payments, seeder
│       │   ├── controller/      REST controllers
│       │   └── exception/       Typed exceptions + GlobalExceptionHandler
│       ├── main/resources/application.yml
│       └── test/java/…          Unit tests (Mockito/JUnit)
├── frontend/                    React + Vite SPA
│   └── src/ { api, context, components, pages, admin, utils, styles }
├── docker-compose.yml           Optional MySQL 8.4 for local development
├── .gitignore
└── README.md
```

## Data model

```
User 1───1 Cart 1───* CartItem *───1 Product *───1 Category
User 1───* Order 1───* OrderItem *───1 Product
```

* **User** – `USER` or `ADMIN` role, BCrypt-hashed password, unique email.
* **Cart / CartItem** – one cart per user; one line per product (unique constraint), quantity capped by stock.
* **Order / OrderItem** – `OrderItem` is the supporting entity; it snapshots name, image and unit price so history survives later product edits. The `Order` entity is named `ShopOrder` in JPQL (ORDER is a reserved word) and stored in the `orders` table.
* **Product** – soft-deleted via `active=false` ("archive") because past orders reference it.

## Prerequisites

* JDK **25**
* Maven **3.9+**
* Node.js **20.19+** (or 22.12+) and npm (required by Vite 8)
* MySQL **8.4** – either Docker (below) or your own server

## 1. Start MySQL

**Option A – Docker (recommended)**

```bash
docker compose up -d
```

This creates database `shopease` with user `shopease` / password `shopease_pw`, matching the backend defaults.

**Option B – existing MySQL 8.4**

```sql
CREATE DATABASE shopease CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'shopease'@'%' IDENTIFIED BY 'shopease_pw';
GRANT ALL PRIVILEGES ON shopease.* TO 'shopease'@'%';
```

Tables are created automatically on first start. To use different credentials, set `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`.

## 2. Run the backend

```bash
cd backend
mvn spring-boot:run
```

The API listens on <http://localhost:8080>. On first start it seeds demo accounts and **27 sample products in 6 categories** (idempotent; disable with `SEED_ENABLED=false`).

## 3. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. In development Vite proxies `/api` to `http://localhost:8080`, so no CORS configuration is needed.

Production build: `npm run build` (output in `frontend/dist`). If you host it on a different origin than the API, set `VITE_API_URL` at build time and add the site's origin to `CORS_ORIGINS` on the backend.

## Demo credentials (local development only)

| Role     | Email                  | Password     |
|----------|------------------------|--------------|
| Admin    | `admin@shopease.local` | `Admin@12345` |
| Customer | `user@shopease.local`  | `User@12345`  |

The sign-in page has buttons that fill these in. Change them in `application.yml` (`app.seed.*`) and never reuse them anywhere real. Self-registration always creates a regular customer.

## Simulated payment

No payment gateway is contacted and card data is never stored or logged.

* **Card (simulated):** any card number of 13–19 digits (e.g. `4242 4242 4242 4242`), a future `MM/YY` expiry and a 3–4 digit code is approved and receives a `SIM-…` reference.
* **Declined test card:** `4000 0000 0000 0002` is always declined. Checkout then fails with HTTP 402 and the transaction rolls back, so stock and cart are untouched.
* **Cash on delivery:** order is accepted with payment `PENDING`; it becomes `PAID` when an admin marks the order `DELIVERED`.

## Features

**Storefront:** registration and login · product catalogue with keyword search, category filter, price range, sorting and pagination · product detail · cart (add / change quantity / remove) with stock limits · checkout with delivery details and payment · order confirmation, order history, order detail with progress, customer cancellation while the order is still *Placed*.

**Admin (`/admin`, ADMIN role only):** dashboard (revenue, order counts by status, low-stock list, recent orders) · product create / edit / archive · category create / edit / delete (blocked while products exist) · order list with status filter and guarded status transitions (Placed → Processing → Shipped → Delivered; cancel allowed before shipping; cancelling restores stock and marks paid orders as refunded).

## REST API summary

| Method | Path | Access | Purpose |
|--------|------|--------|---------|
| POST | `/api/auth/register`, `/api/auth/login` | public | Returns `{ token, expiresAt, user }` |
| GET | `/api/auth/me` | user | Current user |
| GET | `/api/products?q&categoryId&minPrice&maxPrice&sort&page&size` | public | Paged catalogue (`sort`: `newest`, `price_asc`, `price_desc`, `name`) |
| GET | `/api/products/{id}` | public | Product detail |
| GET | `/api/categories` | public | Categories with active product counts |
| GET/POST | `/api/cart`, `/api/cart/items` | user | View cart / add item |
| PUT/DELETE | `/api/cart/items/{itemId}` | user | Change quantity / remove |
| DELETE | `/api/cart` | user | Empty cart |
| POST | `/api/orders/checkout` | user | Place order (simulated payment) |
| GET | `/api/orders`, `/api/orders/{id}` | user | Own order history / detail |
| POST | `/api/orders/{id}/cancel` | user | Cancel while `PLACED` |
| GET | `/api/admin/dashboard` | admin | Statistics |
| GET/POST/PUT/DELETE | `/api/admin/products[/{id}]` | admin | Manage products (DELETE archives) |
| GET/POST/PUT/DELETE | `/api/admin/categories[/{id}]` | admin | Manage categories |
| GET | `/api/admin/orders?status&page&size` | admin | All orders |
| PUT | `/api/admin/orders/{id}/status` | admin | Move an order to its next status |

Errors always have the shape `{ timestamp, status, error, message, path, fieldErrors? }`.

## Design notes

* **Security:** stateless JWT bearer auth, BCrypt passwords, CSRF disabled because no cookies are used, role rules in `SecurityConfig`, JSON 401/403 bodies, configurable CORS. Set a strong `JWT_SECRET` (≥ 32 bytes) outside local development.
* **Transactions:** checkout is a single transaction – lock product rows (`PESSIMISTIC_WRITE`, in id order to avoid deadlocks), decrement stock, take simulated payment, store order, clear cart. Any failure rolls everything back.
* **Persistence:** `open-in-view` is off; DTO mapping happens inside services; list queries avoid N+1 with fetch joins and batch fetching.
* **Product images:** products render a generated tile (category icon on a tinted background) unless an `imageUrl` is set, so the demo needs no external image hosting.

## Configuration (environment variables)

| Variable | Default |
|----------|---------|
| `DB_URL` | `jdbc:mysql://localhost:3306/shopease?...` |
| `DB_USERNAME` / `DB_PASSWORD` | `shopease` / `shopease_pw` |
| `JWT_SECRET` | local-development value in `application.yml` |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` |
| `SEED_ENABLED` | `true` |

## Tests

```bash
cd backend && mvn test
```

Unit tests cover checkout (approved card, COD, declined card, insufficient stock, empty cart, malformed card), cancellation (stock restoration and refund), status-transition rules and the simulated payment service.

## Verification status of this package

The package was produced in a sandbox with **no network access, no Maven, no MySQL and only a Java 21 runtime**. It has therefore **not** been built end to end. What was and was not checked:

| Check | Result |
|-------|--------|
| Backend: all 65 Java files parsed with the JDK compiler | **Passed** – no syntax errors; only unresolved-dependency errors (Spring, JPA, JUnit, Mockito jars unavailable offline) |
| Backend: `mvn package` / `mvn test`, application start-up, MySQL schema creation, HTTP calls | **Not run** |
| Frontend: all 28 JS/JSX files transpile without syntax errors; every relative import and named export resolves | **Passed** |
| Frontend: server-side render of format utilities, `Ui` components and `ProductImage` with real React | **Passed** |
| Frontend: `npm install`, `vite build`, browser behaviour, React Router pages | **Not run** |

Treat the first `mvn spring-boot:run` and `npm run build` on your machine as the real compile. Spring Boot 4 reorganised several packages and starters; if the compiler flags a mismatch, it will most likely be an import or starter name, which is quick to adjust.
=======
# shopease-fullstack-ecommerce
Full Stack E-commerce Application using Spring Boot and React
>>>>>>> d5d4e2ecf0edd9bdbac7d653d2ac4cb66ae51e3a
