# Corner Slice – MERN Pizza Delivery App 

A full-stack pizza ordering and inventory management application built with React.js, Node.js, Express.js, and MongoDB. Features include custom pizza building, Stripe test-mode payments, real-time order tracking, admin inventory management, and automated low-stock email notifications.

## 1. Requirements

- Node.js 18+
- MongoDB running locally or a MongoDB Atlas URI
- Stripe account for test-mode payment integration
- Gmail App Password for email notifications (optional)

## 2. Backend Setup

```bash
cd server
npm install
cp .env.example .env
```

Configure your environment variables in `server/.env`, including MongoDB, JWT, and Stripe test credentials.

```bash
npm run seed
npm run dev
```

Backend runs at `http://localhost:5000`.

The seed command creates the default admin account and initial pizza ingredients, inventory items, and sample pizzas.

## 3. Frontend Setup

Open a new terminal:

```bash
cd client
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

## 4. Login

- **User:** Register at `/register` and verify your email.
- **Admin:** Open `http://localhost:5173/admin/login`.

Default admin credentials (if configured in `.env`):

- Email: `admin@pizza.com`
- Password: `Admin@123`

Change the default admin password before deploying the application.

## 5. Stripe Test Payments

The application is configured to use Stripe test mode.

Add your Stripe test secret key to `server/.env`:

```env
PAYMENT_MODE=stripe
STRIPE_SECRET_KEY=sk_test_your_secret_key
```

Use Stripe test credentials and test card details from the official Stripe documentation to simulate successful or failed payments without processing real charges.

**Important:** Never expose your Stripe secret key in frontend code or commit your `.env` file to GitHub.

Stripe documentation: https://docs.stripe.com/testing

## 6. Automated Low-Stock Notifications

The application can check inventory levels on a scheduled basis using `node-cron` and notify the admin by email using Nodemailer.

Configure the schedule in `server/.env`:

```env
STOCK_CRON="*/30 * * * *"
```

For testing, use:

```env
STOCK_CRON="* * * * *"
```

Restart the backend after changing the schedule. Lower an inventory item's stock below its configured threshold to test the alert. If SMTP is not configured, notification details may be printed in the server console, depending on the implementation.

## 7. Features

### Customer Side
- User registration and email verification
- JWT-based authentication
- Forgot-password flow
- Pizza menu and available varieties
- Custom pizza builder with ingredient selection
- Order summary and Stripe test-mode checkout
- Real-time order status updates

### Admin Side
- Separate admin login
- Inventory dashboard for bases, sauces, cheeses, and vegetables
- Manual stock updates
- Automatic stock deduction for orders
- Scheduled low-stock email notifications
- Order management and status updates

### Additional Functionality
- REST API with Node.js and Express.js
- MongoDB database
- Socket.IO for real-time updates
- `node-cron` for scheduled inventory checks
- Nodemailer for email notifications
- React.js and Vite frontend

## 8. Project Structure

```text
Corner-Slice/
├── server/
│   ├── models/
│   ├── routes/
│   │   ├── auth
│   │   ├── inventory
│   │   └── orders
│   ├── jobs/
│   │   └── stockCheck.js
│   └── server.js
│
└── client/
    └── src/
        └── pages/
            ├── Auth.jsx
            ├── Customer.jsx
            └── Admin.jsx
```

*Note: The structure above is based on the project details provided. Adjust file names and features to match your actual implementation.*
