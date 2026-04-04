# TODO 06 — Writeups God File Decomposition

## Status: NOT STARTED

## Goal
Break the 977-line `app/routes/writeups.py` into focused modules.

---

## Tasks

### 6.1 Extract PDF-Related Endpoints
Move to `app/routes/writeup_pdfs.py`:
- [ ] `POST /writeups/{id}/upload-pdf` — PDF upload
- [ ] `POST /writeups/split-pdf` — PDF split & match
- [ ] `GET /writeups/{id}/preview-pdf` — PDF preview/serve
- [ ] `POST /writeups/merge-pdfs` — PDF merge
- [ ] `GET /writeups/{id}/pdf-url` — PDF URL generation

### 6.2 Extract Report Endpoints
Move to `app/routes/writeup_reports.py`:
- [ ] `GET /writeups/reports/case-manager` — case manager JSON report
- [ ] `GET /writeups/reports/case-manager/pdf` — case manager PDF
- [ ] `GET /writeups/reports/pending-board-review/pdf` — pending board review PDF
- [ ] `GET /writeups/point-totals` — point totals aggregation

### 6.3 Extract Pending Dboard Endpoint
Move to `app/routes/dboard.py`:
- [ ] `GET /writeups/pending-dboard` — pending dboard queue
- [ ] `POST /writeups/bulk-upload` — bulk PDF upload + matching

### 6.4 Create Writeup Service
- [ ] Move PDF file operations to `WriteupService` or `PDFService`
- [ ] Move report aggregation logic to service layer
- [ ] Move status transition logic to service layer

### 6.5 Clean Up Core Writeups Route
After extractions, `app/routes/writeups.py` should only contain:
- [ ] `GET /writeups/` — list
- [ ] `GET /writeups/{id}` — detail
- [ ] `POST /writeups/` — create
- [ ] `PUT /writeups/{id}` — update
- [ ] `DELETE /writeups/{id}` — delete
- [ ] `GET /writeups/offense-categories` — reference data
- [ ] `GET /writeups/resident-responses` — reference data
- [ ] `GET /writeups/board-outcomes` — reference data

Target: reduce from 977 lines to ~150 lines.

---

## Expected Outcome
- No single route file over 200 lines
- PDF logic isolated and testable
- Report logic reusable between JSON and PDF endpoints
