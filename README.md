# ShopNest

ShopNest is a full-stack e-commerce application where customers can browse products, manage their cart, place orders, and pay online. It also includes an admin dashboard for managing customers, products, orders, and cancellation requests.

## Features

### Customer
- Register and log in to a customer account
- Verify registration through email OTP
- Browse the product catalogue and manage a shopping cart
- Place orders and pay using Razorpay
- View order items, delivery address, payment reference, and order status
- Cancel eligible unpaid orders after confirmation
- Request cancellation of eligible paid orders
- View payment and refund references

### Admin
- View customer accounts
- Edit customer name and phone number
- Block, unblock, archive, and restore customer accounts
- Manage products and view order activity
- Update eligible order statuses
- Review paid-order cancellation requests
- Record a Razorpay refund ID after processing a refund
- View sales and store analytics

> **Refund note:** Paid-order refunds are not automatic. The admin must issue the refund in Razorpay and then record the refund ID in ShopNest.

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Payments:** Razorpay
- **Other services:** Cloudinary for product images and email configuration for OTP delivery

## Project structure

```text
ShopNest-Project/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   └── routes/
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/
    │   ├── pages/
    │   └── services/
    └── package.json
```

## Prerequisites

- Node.js and npm
- MongoDB, either running locally or hosted
- Razorpay keys for payment testing
- Email credentials for registration OTP
- Cloudinary credentials if using product image uploads

## Getting started

### 1. Configure the backend

Open a terminal:

```bash
cd backend
npm install
cp .env.example .env
```

Fill in the required values in `backend/.env`:

```env
PORT=8000
MONGO_URI=mongodb://127.0.0.1:27017/shopnest
JWT_SECRET=replace-with-a-long-random-secret
FRONTEND_URL=http://localhost:5173

EMAIL_USER=
EMAIL_PASS=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

SEED_DEMO_DATA=true
SEED_ADMIN_NAME=
SEED_ADMIN_EMAIL=
SEED_ADMIN_PASSWORD=
SEED_USER_PASSWORD=
```

Use your own secure values. Do not commit `.env` or expose API keys, passwords, or other secrets.

Start the backend:

```bash
npm run dev
```

The backend runs on `http://localhost:8000` by default.

### 2. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`.

During local development, Vite proxies `/api` requests to the backend on port `8000`.

## Razorpay setup

1. Add your Razorpay **test-mode** key ID and key secret to the backend environment.
2. For webhook verification, set `RAZORPAY_WEBHOOK_SECRET` to the webhook secret configured in Razorpay.
3. Configure the Razorpay webhook to send the `payment.captured` event to:

   ```text
   https://<your-public-domain>/api/payment/webhook
   ```

The webhook must be publicly reachable over HTTPS. Use Razorpay test credentials while developing.

## Production build

To create a production frontend build:

```bash
cd frontend
npm run build
```

For a separately hosted frontend and backend, configure the frontend API base URL with `VITE_API_URL` and set `FRONTEND_URL` on the backend to the deployed frontend origin.

## Important security notes

- Keep `.env` files and credentials out of GitHub.
- Use strong, unique secrets for production.
- Configure production URLs and HTTPS before accepting live payments.
- A refund is only recorded in ShopNest after the admin issues it through Razorpay and enters its refund ID.

## License

No license has been specified for this project.
