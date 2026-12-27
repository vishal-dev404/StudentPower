# StudentPower – College Election Management System
**Project Type:** Team-Based Internship Project

## Project Overview
StudentPower is a college e-voting application developed collaboratively as part of an internship project. It aims to simplify the college election process through an online voting platform.

## Technologies Used

- **Frontend:** HTML (Static Web Pages)
- **Backend:** Node.js, Express.js
- **Database:** MongoDB

## Project Information
This project was developed as a team-based internship project.

## Prerequisites

- Node.js 18 or newer
- MongoDB running locally, or a MongoDB connection URI

## Run Locally

```
cd backend
Copy-Item ..\.env.example ..\.env
npm install
npm start
```
Open `http://localhost:3000` in your browser.

## Environment Configuration
Set the following environment variables in your `.env` file:

- `JWT_SECRET`
- `ADMIN_PASSWORD`
- `MONGODB_URI`
For deployment, configure these variables through your hosting provider. Environment variables must be loaded by the application process.

**Note:** Never upload your actual `.env` file, passwords, or secret keys to GitHub.
