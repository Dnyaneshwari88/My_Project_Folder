# SocialPlanet — Mini Social Post Application

A full-stack social feed application inspired by the **TaskPlanet** Social Page, built for the **3W Full Stack Internship Assignment (Task 1)**.

Users can create accounts, log in, publish text posts, image posts, or both, browse the public paginated feed, search/filter posts, and instantly like or comment with full username tracking — all backed by **strictly two MongoDB collections (`users` and `posts`)**.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 18 (Vite), **Basic CSS** (custom design system), `lucide-react` icons — **No TailwindCSS** |
| **Backend** | Node.js, Express.js, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Helmet, CORS |
| **Database** | MongoDB + Mongoose (**2 collections only**: `users`, `posts`) |
| **Deployment** | Frontend: Vercel / Netlify • Backend: Render • Database: MongoDB Atlas |

---

## Key Features

- **Account Creation & Auth**: Sign up and log in with username, email, and password (bcrypt-hashed passwords + JWT sessions restored across reloads).
- **Flexible Post Composer**: Create posts with **text only**, **image only**, or **both** (neither field is mandatory individually). Supports direct image file uploads (auto-compressed client-side) **or** pasting an image URL.
- **TaskPlanet-Inspired Responsive Feed**: Clean mobile-first cards, brand blue & emerald palette, sticky top bar, desktop 3-column layout, and sticky mobile bottom navigation bar with a quick-create `+` button.
- **Instant Likes & Comments**:
  - Optimistic like toggle updates the UI immediately and rolls back gracefully on error.
  - Saves the **usernames of everyone who liked** inside `post.likes` (click the likes summary to view the full list!).
  - Saves the **usernames of everyone who commented** inside `post.comments`.
  - Owners can delete their own posts and comments (with confirmation modal).
- **Pagination, Filters & Search**: Server-side pagination (`Load More Posts`), debounced search across post text, usernames, and comments, filter tabs (`All Posts`, `Photos`, `Liked`, `My Posts`), and sorting (`Latest First` / `Most Liked`).
- **Extras**: Fullscreen image lightbox, community pulse stats card, newest members list, loading skeletons, toast notifications, and share link copy.

---

## MongoDB Schema (Strictly 2 Collections)

1. **`users`**
   - `username` (unique, trimmed)
   - `email` (unique, lowercase)
   - `password` (bcrypt hash, excluded from queries by default)
   - `avatarColor`, `bio`
   - `createdAt`, `updatedAt`

2. **`posts`**
   - `author`: `{ userId, username, avatarColor }`
   - `content`: `String` (optional if `imageUrl` is provided)
   - `imageUrl`: `String` (optional if `content` is provided)
   - `likes`: `[{ userId, username, likedAt }]`
   - `comments`: `[{ userId, username, avatarColor, text, createdAt }]`
   - `likesCount`, `commentsCount`
   - `createdAt`, `updatedAt`

---

## Project Structure

```text
Project_Folder/
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   └── postController.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── errorHandler.js
│   │   │   └── upload.js
│   │   ├── models/
│   │   │   ├── Post.js        # `posts` collection
│   │   │   └── User.js        # `users` collection
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   └── postRoutes.js
│   │   ├── seed.js            # Optional sample data script
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/_redirects      # Netlify SPA routing
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/        # Reusable UI components
│   │   ├── context/           # AuthContext & ToastContext
│   │   ├── styles/index.css   # Custom Basic CSS design system
│   │   ├── utils/format.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── vercel.json            # Vercel SPA routing
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## Local Setup

### 1. Backend
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB Atlas URI and a strong JWT_SECRET
npm run seed   # (Optional) Adds 4 demo users & 6 sample posts
npm run dev
```
The API starts at `http://localhost:5000` (health check: `GET /api/health`).

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite automatically proxies `/api` requests to `http://localhost:5000`.

### Demo Account (after running `npm run seed`)
- Email: `aarav@example.com`
- Password: `password123`

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/signup` | Public | Create user account in `users` |
| `POST` | `/api/auth/login` | Public | Log in & receive JWT |
| `GET` | `/api/auth/me` | Required | Get current authenticated user |
| `GET` | `/api/posts` | Optional | Paginated feed (`page`, `limit`, `sort`, `filter`, `q`) |
| `GET` | `/api/posts/stats` | Public | Community counts & newest members |
| `GET` | `/api/posts/:id` | Optional | Fetch single post |
| `POST` | `/api/posts` | Required | Create post (text, image file/URL, or both) |
| `DELETE` | `/api/posts/:id` | Owner | Delete a post |
| `POST` | `/api/posts/:id/like` | Required | Toggle like & save/remove username |
| `POST` | `/api/posts/:id/comments` | Required | Add comment with commenter username |
| `DELETE` | `/api/posts/:id/comments/:commentId` | Owner / Post Owner | Delete a comment |

---

## Deployment Guide

### 1. MongoDB Atlas
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user and allow network access (`0.0.0.0/0` for Render).
3. Copy the connection string into `MONGO_URI`.

### 2. Backend on Render
1. Push this repo to a **public GitHub repository**.
2. Create a new **Web Service** on Render pointing to the repo.
3. Set **Root Directory** to `backend`.
4. **Build Command**: `npm install`
5. **Start Command**: `npm start`
6. Add Environment Variables:
   - `NODE_ENV=production`
   - `MONGO_URI=<your-atlas-uri>`
   - `JWT_SECRET=<strong-random-secret>`
   - `CLIENT_URL=https://<your-vercel-or-netlify-domain>`
   - *(Optional)* `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

### 3. Frontend on Vercel (or Netlify)
1. Import the same GitHub repository in Vercel or Netlify.
2. Set **Root Directory** to `frontend`.
3. **Build Command**: `npm run build`
4. **Output Directory**: `dist`
5. Add Environment Variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com`
6. Deploy and update `CLIENT_URL` in Render with your live frontend URL.
