# TradeFlow

TradeFlow is a full-stack paper trading web app for the Indian stock market (NSE). Users can sign up, get ₹10,00,000 in virtual cash, buy and sell stocks, track profit and loss, manage a watchlist, and check the leaderboard.

**Live Demo:** https://trade-on-psi.vercel.app

## Features
- User register, login, and JWT authentication (plus a demo account button)
- Market terminal with live-updating NSE stock prices, search, and a simple SVG price chart
- Buy and Sell orders with balance, share, and quantity validation
- Portfolio dashboard with cash balance, holdings, unrealized P&L, and realized P&L
- Order history with profit column for sell orders
- Personal watchlist (add/remove stocks)
- Leaderboard showing the top 10 traders sorted by portfolio return %
- Basic API security with `helmet` and `express-rate-limit`

## Tech Stack
- **Frontend:** React, Vite, CSS
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose (falls back to in-memory store if `MONGO_URI` is not set)
- **Auth & Security:** JWT, bcryptjs, helmet, express-rate-limit
- **Caching:** node-cache

## Local Setup

### 1. Backend
```bash
cd server
npm install
cp .env.example .env
npm start
```
Server runs on `http://localhost:5000`.

### 2. Frontend
```bash
cd client
npm install
cp .env.example .env
npm run dev
```
Frontend runs on `http://localhost:5173`.

## API Endpoints
- `GET /api/health` - Check server status
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get logged-in user (protected)
- `GET /api/stocks?q=` - Get or search stocks
- `GET /api/stocks/:symbol` - Get stock details and price history
- `GET /api/portfolio` - Get portfolio, holdings, unrealized and realized P&L (protected)
- `POST /api/trades` - Execute a BUY or SELL order (protected)
- `GET /api/trades` - Get user order history (protected)
- `GET /api/watchlist` - Get user watchlist (protected)
- `POST /api/watchlist` - Add stock to watchlist (protected)
- `DELETE /api/watchlist/:symbol` - Remove stock from watchlist (protected)
- `GET /api/leaderboard` - Get top 10 users by return %

## Deployment Steps
1. **MongoDB Atlas:** Create a free cluster, add a database user, allow network access (`0.0.0.0/0` for testing), and copy the connection string.
2. **Backend (Render):** Create a new Web Service pointing to `server/`, build command `npm install`, start command `npm start`. Add environment variables: `PORT`, `MONGO_URI`, `JWT_SECRET`, and `CLIENT_URL` (your Vercel URL).
3. **Frontend (Vercel):** Import the repo, set root directory to `client`, and add environment variable `VITE_API_URL` pointing to `https://your-render-url.onrender.com/api`.

## Limitations
Stock prices are simulated in the backend for learning and demo purposes. Connecting a real NSE live market data API is planned as future scope.
