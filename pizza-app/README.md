# Corner Slice – MERN Pizza Delivery App

React (Vite) + Node/Express + MongoDB + Razorpay (test mode) + Socket.IO + node-cron + Nodemailer.

## 1. Requirements
- Node.js 18+
- MongoDB running locally (or a free MongoDB Atlas URI)
- Razorpay account (free) -> Dashboard -> Test Mode -> Settings -> API Keys

## 2. Backend
```
cd server
npm install
cp .env.example .env      # then fill in the values
npm run seed              # creates admin + 5 bases, 5 sauces, cheeses, veggies, 5 pizzas
npm run dev               # http://localhost:5000
```

## 3. Frontend
```
cd client
npm install
npm run dev               # http://localhost:5173
```

## 4. Logins
- User: register at /register, click the verification link (sent by email; if SMTP is empty the link is printed in the server console).
- Admin: http://localhost:5173/admin/login  (default admin@pizza.com / Admin@123 - from .env)

## 5. Payments
Default is demo mode (`PAYMENT_MODE=demo`): Pay opens a practice popup with Success / Fail.
For real Razorpay test mode set `PAYMENT_MODE=razorpay` and add your keys.

### Razorpay test mode
Use test keys (rzp_test_...). In the Razorpay popup choose Netbanking/Wallet and click "Success",
or use card 4111 1111 1111 1111, any future expiry, any CVV.

## 6. Test the low-stock email
Set `STOCK_CRON="* * * * *"` in server/.env, restart, then lower a stock value below its threshold in Admin -> Inventory.
Within a minute the admin gets an email (or it prints in the console). The alert re-arms after you restock.

## Structure
server/ models, routes (auth, inventory, orders), jobs/stockCheck.js (cron), server.js (Socket.IO)
client/src/pages Auth.jsx, Customer.jsx (menu, builder, summary+payment), Admin.jsx (inventory, orders)
