# google-todo-infra

A web client for **Google Tasks** that shows your task lists side by side, like a board.

Pick which lists to show in the sidebar, then check off, rename and create tasks right in the columns. Every change is saved straight to your Google account.

## Features

- Sign in with Google (OAuth 2.0, authorization code flow)
- Session kept in an `httpOnly` cookie. Google tokens never reach the browser
- Sidebar with every task list and an on/off toggle per list (remembered across reloads)
- Lists shown as side-by-side columns: they share the width up to 4, then scroll horizontally
- Create lists and tasks through a modal
- Check off and rename tasks inline, with optimistic updates
- Delete lists from the column menu, with a confirmation step
- Runs with a single `docker compose up`

## Tech stack

| Part | Tech |
| --- | --- |
| Front end (`web/`) | React, TypeScript, Vite, `@react-oauth/google` |
| API (`api/`) | Node.js, Express, `google-auth-library` |
| Infra | Docker, Docker Compose, nginx |

## How it works

```
Browser ──► web (nginx) ──/api──► api (Express) ──► Google Tasks API
                │                     │
         static React app      keeps the Google tokens
                               and refreshes them when they expire
```

1. The front end opens Google's sign-in popup and gets a one-time **authorization code**.
2. It sends the code to `POST /api/auth/google`.
3. The API trades the code for access and refresh tokens (using the client secret), stores them and sets a session cookie.
4. From then on the front end only calls `/api/...`, and the API calls Google on the user's behalf.

## Project structure

```
google-todo-infra/
├── api/                 # Express API
│   ├── server.js
│   └── Dockerfile
├── web/                 # React front end
│   ├── src/
│   ├── nginx.conf
│   └── Dockerfile
├── docker-compose.yml
└── .env.example
```

## Getting started

```bash
git clone https://github.com/evaldosantos/google-todo-infra.git
cd google-todo-infra
```

### 1. Google Cloud setup

1. Create a project in the [Google Cloud Console](https://console.cloud.google.com).
2. Enable the **Google Tasks API** (*APIs & Services > Library*).
3. Set up the OAuth consent screen (*Google Auth Platform*):
   - Audience: **External**, and add your Google account under **Test users**
   - Data access: add the scope `https://www.googleapis.com/auth/tasks`
4. Create an OAuth client (*Clients > Create client*):
   - Type: **Web application**
   - Authorized JavaScript origins: `http://localhost:5173` (dev) and `http://localhost:8080` (Docker)
5. Copy the **Client ID** and the **Client secret**.

### 2. Environment variables

```bash
cp .env.example .env
```

```
GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-secret
```

### 3a. Run with Docker

```bash
docker compose up --build
```

Open http://localhost:8080.

### 3b. Run for development

Requires Node.js 20 or newer.

```bash
# terminal 1: API
cd api
npm install
node --env-file=../.env --watch server.js
```

```bash
# terminal 2: front end
cd web
npm install
echo "VITE_GOOGLE_CLIENT_ID=your-id.apps.googleusercontent.com" > .env
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` to `http://localhost:3000`.

## API routes

All routes except sign-in need the session cookie.

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/auth/google` | Trades the Google code for a session |
| `GET` | `/api/auth/me` | Checks whether there is an active session |
| `POST` | `/api/auth/logout` | Ends the session |
| `GET` | `/api/lists` | Lists all task lists |
| `POST` | `/api/lists` | Creates a task list |
| `DELETE` | `/api/lists/:listId` | Deletes a task list |
| `GET` | `/api/lists/:listId/tasks` | Lists the tasks of a list |
| `POST` | `/api/lists/:listId/tasks` | Creates a task |
| `PATCH` | `/api/lists/:listId/tasks/:taskId` | Updates a task's title, status or notes |

## Known limitations

- Sessions are kept in memory, so restarting the API signs everyone out.
- The on/off state of each list is stored in the browser (`localStorage`), because the Google Tasks API doesn't expose it.
- Google's default list can't be deleted.
- While the OAuth app is in *Testing* mode, only accounts listed as test users can sign in.

## Roadmap

- [ ] Delete and reorder tasks
- [ ] Store sessions in a database (SQLite or Redis)
- [ ] Sync list toggles through the API
- [ ] Deploy
