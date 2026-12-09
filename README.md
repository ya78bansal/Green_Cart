# GreenCart

GreenCart is a local produce marketplace that connects customers with farmers. The project contains a React web client and an Express/TypeScript API backed by MongoDB.

## Features

- Browse and search produce, view categories, and inspect product details.
- Customer registration and login, profile and location updates, carts, checkout, order history, and order tracking.
- Farmer product and order management.
- Admin views for users, farmers, products, orders, and withdrawal requests.
- Product image uploads through Cloudinary, Google OAuth when configured, Razorpay payment integration, and location and delivery support.
- Localized client content and map components.

Integrations that need external credentials remain unavailable until configured in local environment files.

## Technology

- Client: React 19, TypeScript, Vite, React Router, i18next, Leaflet and Google Maps integrations.
- Server: Node.js, TypeScript, Express, MongoDB with Mongoose, JWT authentication, Passport Google OAuth, Cloudinary uploads, and Razorpay.

## Project structure

```text
client/                 React application, UI, pages, services, and translations
  src/app/              Customer, farmer, and admin screens
  src/components/       Shared UI and map components
  src/features/         Authentication, cart, product, and user services
  src/i18n/             Translation resources
server/                 Express API
  src/controllers/      Request handlers
  src/routes/           API route definitions
  src/models/            Mongoose models
  src/services/          Business and integration services
  src/middlewares/       Authentication, validation, and error handling
  src/scripts/           Database maintenance utilities
  seed/                  Product and category sample data
```

## Requirements

Use a current Node.js release compatible with Vite 8 and TypeScript 6, plus a MongoDB instance. Optional integrations need credentials from their providers.

## Local setup

1. Create local environment files from the placeholders:

   ```sh
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

   On Windows, copy the files with PowerShell instead. Set a private random `JWT_SECRET` and your development `MONGO_URI` in `server/.env`. Add external service values only when using those integrations. Never commit `.env` files.

2. Install dependencies and start the API:

   ```sh
   cd server
   npm ci
   npm run dev
   ```

   The API listens on port `5001` by default. Its health check is `GET http://localhost:5001/health`.

3. In another terminal, install dependencies and start the client:

   ```sh
   cd client
   npm ci
   npm run dev
   ```

   Vite prints the local client URL. The default API URL in the client example points at `http://localhost:5001/api`.

The root `package.json` does not define application scripts; install and run each package separately.

## Environment variables

The checked-in `server/.env.example` and `client/.env.example` use placeholders. Main server variables are `PORT`, `NODE_ENV`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `CLIENT_URL`. Optional server integrations use `CLOUD_NAME`, `API_KEY`, `API_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_MAPS_API_KEY`, `PORTER_API_KEY`, `PORTER_BASE_URL`, `RAZORPAY_KEY_ID`, and `RAZORPAY_KEY_SECRET`.

Client variables are `VITE_API_URL`, `VITE_GOOGLE_CLIENT_ID`, `VITE_GOOGLE_MAPS_API_KEY`, and `VITE_RAZORPAY_KEY_ID`. Any `VITE_` value is included in the browser build; use only provider keys intended for client-side use and restrict them with the provider.

## API overview

Routes are mounted under `/api`:

| Prefix | Purpose |
| --- | --- |
| `/auth` | Registration, login, current user, profile/location updates, and optional Google OAuth |
| `/products` | Product listing, categories, locations, farmer products, and product management |
| `/orders` | Delivery quotes, order creation, customer/farmer/admin orders, status, cancellation, and rider location |
| `/payments` | Razorpay order creation and payment verification |
| `/upload` | Product image upload |
| `/location` | Location and directions support |
| `/users` | User profile and user management |
| `/admin` | Administrative operations |
| `/farmers` | Farmer operations |

The route source in `server/src/routes/` is authoritative for methods, paths, roles, and request details. `GET /health` is outside the `/api` prefix.

## Build and quality commands

From `client/`, run `npm run build` and `npm run lint`. From `server/`, run `npm run build`. No test script is currently defined in either package.

## Sample catalog

`server/seed/seed.js` loads `products.json`, clears the products collection, and inserts the sample catalog. Run it only against a disposable development database. No user seed records or shared test login credentials are included.
