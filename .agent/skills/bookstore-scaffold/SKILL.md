---
name: bookstore-scaffold
description: Use when asked to scaffold or set up the bookstore project layout (FastAPI backend, React frontend, MySQL database scripts) in this repo. Do not use for implementing features or editing existing files.
---

# Bookstore project scaffold

Create the folders and starter files below in the repo root. Keep everything
minimal. Do not add extra layers (no services, models, or repository folders).
Never overwrite a file that already exists and has content.

## Stack
- Backend: Python FastAPI, PyMySQL, python-dotenv
- Database: MySQL 8 (plain .sql scripts)
- Frontend: React with Vite, react-router-dom

## Layout to create

```
README.md
.gitignore
database/
  schema.sql
  triggers.sql
  sample_data.sql
  tests.sql
backend/
  requirements.txt
  .env.example
  main.py
  db.py
  schemas.py
  routers/
    auth.py
    books.py
    cart.py
    orders.py
    admin.py
    reports.py
frontend/        (create with: npm create vite@latest frontend -- --template react)
  src/
    api.js
    components/
    pages/
      Login.jsx Signup.jsx Profile.jsx PastOrders.jsx
      AddBook.jsx ModifyBook.jsx PendingOrders.jsx
      Search.jsx Cart.jsx Checkout.jsx Reports.jsx
docs/
```

## File contents

- `backend/requirements.txt`: fastapi, uvicorn, pymysql, python-dotenv
- `backend/.env.example`: DB_HOST, DB_USER, DB_PASSWORD, DB_NAME=bookstore
- `backend/db.py`: `get_db()` returning a PyMySQL connection with DictCursor,
  reading credentials from .env
- `backend/main.py`: FastAPI app, CORS enabled for http://localhost:5173,
  includes all six routers
- Each file in `routers/`: an `APIRouter` with a prefix and one placeholder
  GET endpoint returning `{"status": "todo"}`
- `frontend/src/api.js`: small fetch helper with base URL
  http://localhost:8000 and the auth token from localStorage
- Each page in `pages/`: a function component returning its page name in an
  `<h1>`. Add a route for each page in `App.jsx`
- `database/*.sql`: only a header comment. `schema.sql` starts with
  `CREATE DATABASE IF NOT EXISTS bookstore; USE bookstore;`
- `.gitignore`: .env, __pycache__/, venv/, node_modules/
- `README.md`: how to run, in order: SQL scripts, backend
  (`uvicorn main:app --reload`), frontend (`npm run dev`)

## When done
List the files created and the commands to run the backend and frontend.
Do not implement real business logic.