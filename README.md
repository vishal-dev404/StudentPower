# StudentPower

College Election Management System

A small MongoDB/Express e-voting application with a static HTML frontend.

## Prerequisites

- Node.js 18 or newer
- MongoDB running locally, or a MongoDB connection URI

## Run locally

```powershell
cd backend
Copy-Item ..\.env.example ..\.env
npm install
npm start
```

Open `http://localhost:3000`.

Set `JWT_SECRET`, `ADMIN_PASSWORD`, and `MONGODB_URI` in `.env` for deployments. Environment variables must be loaded by the process or hosting provider.