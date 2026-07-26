# Smart Bookmarks - Production-Grade Read-It-Later Web App

Smart Bookmarks is a web application that automatically scrapes pages, extracts keywords, auto-tags, and clusters saved bookmarks by similarity so you never have to organize your reads manually.

It features a bold **Neobrutalism + Minimalism** responsive dashboard interface built in Next.js, backed by a layered Python FastAPI server and MongoDB storage.

---

## Technical Stack & Architecture

### Backend (Python FastAPI)
- **Layered Architecture:** Division of concerns across REST controllers (`app/api`), business components (`app/services`), data handlers (`app/repositories`), and serialization models (`app/schemas`).
- **Background Extraction Pipeline:** Immediately returns `202 Accepted` to client and schedules async download, title/OG meta tags parsing (BeautifulSoup), word count and reading time evaluation.
- **NLP Auto-Tagging:** Clean, stop-words filter, character normalization, suffix-stripping word stemming, and frequency-location scoring.
- **Topic Clustering:** Jaccard similarity Leader algorithm matches bookmark tags/terms against aggregate cluster keywords and auto-groups bookmarks under dynamic titles (e.g. "javascript Group").
- **OWASP Session Management:** Validates active logins, logs device/browser/IP metrics on login, slides 15-minute inactivity timeouts, handles absolute 4-hour expirations, invalidates sessions on tab close, and enables session revocations.

### Frontend (Next.js App Router + Custom CSS)
- **Neobrutalist Styling:** Custom CSS token variables in `globals.css` (warm backgrounds, borders, thick shadows, neon color blocks).
- **Reusable Component Library:** Button, Card, Input, Modal, Badge, Skeleton loader, and Dialog components with ARIA focus support.
- **Command Palette:** `Ctrl + K` (or `Cmd + K`) launchable menu allowing quick page jumps, search filters, and logouts.
- **Activity Heartbeats:** React component listening to key/mouse events, popping warnings at 14m, and forcing logout at 15m.

---

## Quick Start Guide

### Prerequisites
- **Node.js** (v18.0 or later)
- **Python** (v3.9 or later)
- **MongoDB** (Local instance running on `mongodb://localhost:27017` or Atlas connection string). 
  *Note: If MongoDB is not running, the backend automatically falls back to an in-memory database with local JSON file persistence inside `backend/data/` so the app is immediately testable without any setup!*

---

### Step 1: Start Python Backend
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
3. Run the development server:
   ```bash
   python run.py
   ```
   The API will start on **`http://localhost:8000`**. You can inspect the Swagger documentation at `/docs`.

---

### Step 2: Start Next.js Frontend
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install Node packages:
   ```bash
   npm install
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
   The site will load on **`http://localhost:3000`**.

---

## Authentication & Security Guide

1. **OAuth SSO Integrations:** You can configure OAuth API Credentials for Google, GitHub, or Microsoft in a `.env` file in the `backend/` folder.
2. **Local Mock Credentials:** To simplify local evaluation, the Login page contains a **Mock Developer Console**. Simply input any username and email, and the system will:
   - Perform registration/lookup.
   - Establish active session logs (parsing your Browser/OS user-agent and IP).
   - Write a secure HTTP-Only cookie `sb_session` with `SameSite=Strict` flags.
3. **Device Auditing:** Visit the **Device Audits** section (`/sessions`) to see active logins. You can revoke specific device sessions to force logouts on those devices, or terminate all other devices in bulk.
