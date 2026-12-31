# Extract and Validate API (`POST /extract`)

Documentation for teammates integrating with the ClearBrief **Extract and Validate** backend.

## Base URL & Environment Variables

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env` (never commit `backend/.env`).

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Yes (for `POST /extract`) | — | Google Gemini API key |
| `GEMINI_MODEL` | No | `gemini-3.5-flash-lite` | Primary Gemini model ID |
| `GEMINI_FALLBACK_MODEL` | No | `gemini-3.1-flash-lite` | Fallback Gemini model ID used when the primary model stays busy (`429`/`503`) |
| `FRONTEND_ORIGINS` | No | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed CORS origins (trailing slashes are stripped automatically) |

### Frontend (`.env` at repo root or deployment env)
| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Yes in production builds | `http://localhost:8000` (dev only) | Base URL of the FastAPI server |

If `VITE_API_BASE_URL` is missing in a production build, the frontend shows an error instead of calling localhost or falling back to mock data.

## Endpoints

### `GET /health`
Returns server health status.

**Response `200 OK`**
```json
{
  "status": "ok"
}
```

### `POST /extract`
Extracts structured brief items from a pasted client message using Gemini structured JSON output, then verifies every item in Python.

**Request Body**
```json
{
  "message": "We need a 5-page website for our bakery before Diwali. Make it modern. No login needed."
}
```

Input rules:
- Empty or whitespace-only messages are rejected (`422`).
- Messages longer than `5000` characters are rejected (`422`).

**Response `200 OK`**
```json
{
  "original_message": "We need a 5-page website for our bakery before Diwali. Make it modern. No login needed.",
  "items": [
    {
      "category": "deliverable",
      "text": "5-page bakery website",
      "status": "confirmed",
      "quote": "5-page website for our bakery",
      "warning": null
    },
    {
      "category": "content",
      "text": "To be confirmed",
      "status": "missing",
      "quote": "",
      "warning": null
    }
  ],
  "rejected": [
    {
      "text": "Online payment checkout",
      "quote": "Include Stripe payment checkout",
      "reason": "Quote does not exist in the original message."
    }
  ]
}
```

### Field Rules
- **`category`**: `deliverable` | `pages` | `feature` | `constraint` | `date` | `responsibility` | `content` | `definition_of_done`
  - Stated page counts or page names go under `pages`.
  - Style words such as `simple` or `modern` go under `constraint` (not `feature`).
- **`status`**: `confirmed` | `unclear` | `missing`
- **`confirmed` / `unclear` items**: must include a non-empty verbatim `quote` copied from `original_message`.
- **`missing` items**: always have `quote: ""` and `text: "To be confirmed"`.
- **`warning`**: `null` unless the Python negation checker finds a mismatch between the source sentence and `text`.
- **`rejected`**: items removed because their quote could not be found in `original_message`.

## Error Responses

| Status | Meaning |
| --- | --- |
| `422` | Empty/whitespace message or message longer than `5000` characters |
| `502` | Gemini API error, empty response, or invalid structured output after 1 retry |
| `503` | `GEMINI_API_KEY` is missing from `backend/.env`, or the AI service is busy (`429`/`503`) after retrying 3 times (`1s`, `2s`, `4s`) and trying `GEMINI_FALLBACK_MODEL` (`"The AI service is busy. Please try again in a minute."`) |

The API never falls back to mock data on error.

## Validation Pipeline (in order)

1. **Request validation (Pydantic):** rejects empty/whitespace-only and `> 5000` char messages.
2. **Gemini structured JSON call (`google-genai`, `temperature=0.0`):** treats the pasted message as untrusted data inside `<client_message>...</client_message>`, includes few-shot examples, enforces one fact per item, separates undecided choices, flags currency-less amounts, date-less deadlines, and approval-dependent statements as `unclear`, and marks absent core fields (`pages`, `feature`, `content`, `date`, `definition_of_done`) as `missing`.
3. **Output validation + 1 retry (Pydantic):** validates JSON against `LLMExtractResult` / `LLMItem`. On invalid JSON or schema errors, retries once with validation error feedback; if the second attempt also fails, returns HTTP `502`.
4. **Quote check (Python):** normalizes curly/straight quotes and extra whitespace while preserving case and punctuation. Any `confirmed`/`unclear` item whose quote is not found in `original_message` is moved to `rejected`.
5. **Negation & support check (Python + Gemini, English-only):** checks only `confirmed` items. Flags sentences containing negation words (`no`, `not`, `never`, `without`, `don't`, `doesn't`) and calls Gemini once per flagged item for `{"supported": bool, "reason": str}`. Unsupported or failed checks are downgraded to `unclear` with a warning. Deterministic checks also downgrade currency-less amounts, date-less deadlines, and agreement-dependent statements to `unclear`.
6. **Duplicate merging (Python):** merges exact and near-duplicate items within the same `(status, category)` while preserving distinct undecided choices that share a quote.
7. **Missing-details check (Python, `/extract` only):** if there is no verified item for any of `pages`, `feature`, `content`, `date`, or `definition_of_done`, Python appends a `missing` item with `text: "To be confirmed"` and `quote: ""`. `/compare` disables this backstop for `added_items` and also verifies quotes/negations on `conflicts[].new_item`.

## Local Run & Tests

### Start backend
```powershell
cd backend
.\.venv\Scripts\uvicorn.exe main:app --reload --port 8000
```

### Run offline unit tests (no API calls)
```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

## Deployment Checklist (Dec 31)
1. Set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) on the backend host.
2. Set `FRONTEND_ORIGINS` on the backend host to the deployed frontend URL (comma-separated if multiple, e.g., `https://clearbrief.example.com`).
3. Set `VITE_API_BASE_URL` on the frontend build environment to the deployed backend URL before running `npm run build`.
