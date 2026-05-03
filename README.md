# FileShare

Secure file sharing app — Express + MongoDB + React.

## Stack
- **Backend**: Node.js, Express, Mongoose, JWT, Multer, bcryptjs
- **Frontend**: React, Axios
- **Database**: MongoDB Atlas (free tier)

## Project Structure
```
fileshare/
├── backend/
│   ├── models/         # Mongoose schemas (User, File)
│   ├── routes/         # Auth and file routes
│   ├── middleware/     # JWT auth, Multer upload
│   ├── uploads/        # Stored files (git-ignored)
│   └── server.js       # Express entry point
└── frontend/
    ├── public/
    └── src/
        ├── pages/      # AuthPage, Dashboard
        └── utils/      # api.js, AuthContext.js
```

## Local Development

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)

### Setup

1. Clone the repo
2. Backend setup:
```bash
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret
npm install
npm run dev
```

3. Frontend setup (new terminal):
```bash
cd frontend
npm install
npm start
```

Frontend runs on `http://localhost:3000`, proxies API calls to `http://localhost:5000`.

## Deploy to Render (Free)

### One-service deployment (recommended)

1. Push this repo to GitHub
2. Go to [render.com](https://render.com) → New → Web Service
3. Connect your GitHub repo
4. Settings:
   - **Root Directory**: (leave blank)
   - **Build Command**: `npm install --prefix backend && npm install --prefix frontend && npm run build --prefix frontend`
   - **Start Command**: `cd backend && node server.js`
   - **Environment**: `Node`
5. Add Environment Variables:
   - `NODE_ENV` = `production`
   - `MONGO_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = a long random secret
   - `MAX_FILE_SIZE_MB` = `10`
   - `ALLOWED_TYPES` = `image/jpeg,image/png,image/gif,image/webp,application/pdf,text/plain,video/mp4,application/zip,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document`

### MongoDB Atlas (free)
1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create a free M0 cluster
3. Add your IP to the allowlist (or `0.0.0.0/0` for all)
4. Create a database user and copy the connection string

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/signup` | No | Register new user |
| POST | `/api/auth/login` | No | Login, returns JWT |
| POST | `/api/files/upload` | JWT | Upload a file |
| GET | `/api/files` | JWT | List your files |
| GET | `/api/files/:id` | No | Download file by UUID |
