# ClearBrief

Turn messy client emails, chats, and notes into a clear, editable brief backed by exact client quotes.

## Setup

### 1. Supabase Database
Run these SQL files in order in your Supabase project's SQL Editor:
1. `docs/project-memory-schema.sql`
2. `docs/change-detection-schema.sql`

### 2. Backend (`backend/`)
1. Create a virtual environment and install packages:
   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\pip.exe install -r requirements.txt
   ```
2. Copy `backend/.env.example` to `backend/.env` and add your `GEMINI_API_KEY` (never commit `backend/.env`).
   - If Vite falls back to port `5174`, add `http://localhost:5174` to `FRONTEND_ORIGINS`.
3. Start FastAPI:
   ```powershell
   .\.venv\Scripts\uvicorn.exe main:app --reload --port 8000
   ```

### 3. Frontend (repo root)
1. Install packages:
   ```powershell
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in:
   - `VITE_API_BASE_URL`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - Optional for judges: `VITE_DEMO_EMAIL` and `VITE_DEMO_PASSWORD`
   (Never commit `.env`.)
3. Start Vite:
   ```powershell
   npm run dev
   ```

## Demo Account for Judges

Use a dedicated non-admin Supabase user. Never commit its password.

To create or reset the demo user and its 3 seeded projects (`Fruit Shop Website`, `Northside Bakery Landing Page`, `Freelance Logo Design`):

```powershell
$env:SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
$env:DEMO_EMAIL="demo@example.com"
$env:DEMO_PASSWORD="YOUR_CHOSEN_PASSWORD"
.\backend\.venv\Scripts\python.exe scripts\seed_demo.py
```

The script only modifies that demo user and resets only projects owned by that demo user. Because Row Level Security is enabled on all tables, the demo account cannot read or edit any real user's data.

## Tests

### Run all offline tests (one command, no API calls)
```powershell
.\backend\.venv\Scripts\pytest.exe backend -v
```

### Run live Gemini evaluation (optional, requires `GEMINI_API_KEY` in `backend/.env`)
```powershell
$env:CLEARBRIEF_RUN_LIVE="1"; .\backend\.venv\Scripts\pytest.exe backend\tests\test_live_eval.py -v -s
```
