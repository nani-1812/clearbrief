# AI Usage Log

This file tracks parts of the ClearBrief **Extract and Validate** work that were drafted or assisted by AI tools.

## Phase 1 (Branch: `praneeth/extract-validate`)
- **Backend (`backend/`)**
  - `backend/schemas.py`: Pydantic request/response models enforcing the `POST /extract` contract (allowed categories/statuses, non-empty/5000-character limits, exact quote rule for `confirmed`/`unclear`, `quote: ""` and `text: "To be confirmed"` for `missing`).
  - `backend/main.py`: FastAPI app with `GET /health`, `POST /extract` Phase 1 sample-data stub, and local CORS middleware.
  - `backend/requirements.txt` and `backend/.env.example`: dependency list and environment variable template.
- **Frontend (`src/`)**
  - `src/api/extractApi.js`: `POST /extract` client with dev-only default `http://localhost:8000` and production error when `VITE_API_BASE_URL` is unset.
  - `src/context/AppContext.jsx`: added `extractResult` state and `saveExtractResult` helper.
  - `src/pages/NewRequestPage.jsx`: wired form submit to `POST /extract` with character count, `Extract` button, loading state, and error display (no fallback to mock data).
  - `src/pages/ReviewBriefPage.jsx`: updated Original Message panel and Confirmed/Unclear/Missing cards to render API results with written status labels, categories, quotes, warnings, and rejected items; added `Sample content` labels on the mock brief editor, checklist, and client questions.
- **Repo config**
  - `.gitignore`: added Python ignores and `!.env.example`.
  - `.env.example`: added `VITE_API_BASE_URL` template.

## Verification
- Review and manually check every AI-generated file before presenting or merging.
