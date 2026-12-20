# SlotSwapper: Peer-to-Peer Time Slot Exchange Application

SlotSwapper is a full-stack peer-to-peer calendar scheduling application built with the **MERN stack (MongoDB, Express, React, Node.js)** and **TypeScript**. Users manage their personal calendar slots, mark busy slots as **Swappable**, browse the marketplace, and trade slots atomically with real-time updates.

---

## Application Overview & Architecture

### Core Features

* **Atomic Slot Swaps:** Swap requests lock both involved slots (`SWAP_PENDING`) and execute owner exchanges inside Mongoose transactions (with automatic fallback to atomic conditional updates on standalone MongoDB instances).
* **Overlap & Integrity Protection:** Creating, updating, or accepting swaps prevents overlapping `startTime`–`endTime` intervals on a user's calendar, blocks edits/deletes on pending slots, and supports cancelling outgoing requests to unlock slots.
* **Real-Time Notifications:** JWT-authenticated **Socket.IO** rooms deliver instant `newSwapRequest`, `swapAccepted`, `swapRejected`, and `swapCancelled` updates across connected clients.
* **Responsive, Bright UI:** Built with React, Vite, and Tailwind CSS featuring a sunlit pastel palette, high-contrast status badges, and a mobile bottom navigation bar.
* **Containerized Stack:** Orchestrated with **Docker Compose** and **Nginx** (proxying `/api/` and `/socket.io/` WebSockets to the backend).

---

## Technology Stack

| Layer | Technology | Key Libraries / Tools | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend** | React + TypeScript | Vite, Tailwind CSS, Axios, Socket.IO Client | Responsive UI, state management, and real-time updates |
| **Backend** | Node.js + Express | TypeScript, Mongoose, JWT, Socket.IO, bcryptjs | REST API, auth middleware, transactional swap logic, WebSockets |
| **Database** | MongoDB | Mongoose | Persistence, schema validation, transactions |
| **Infra** | Docker Compose | Docker, Nginx | Multi-container build, static hosting, API & WebSocket proxy |

---

## Getting Started

### Option 1: Docker Compose (Recommended)

1. **Create a root `.env` file** in `slot-swapper/` (optional, defaults are provided for local dev):
   ```env
   JWT_SECRET=replace-with-a-strong-random-secret
   ```
2. **Build and start all services** from the project root:
   ```bash
   docker compose up --build -d
   ```
3. **Seed sample users and events** inside the running backend container:
   ```bash
   docker compose exec backend npm run seed:prod
   ```
4. **Open the app:** Visit `http://localhost:5173`.

---

### Option 2: Run Backend & Frontend Locally

#### Backend (`backend/`)
1. Copy `backend/.env.example` to `backend/.env` and set your values:
   ```env
   PORT=5000
   MONGO_URI=mongodb://localhost:27017/slotswapper
   JWT_SECRET=replace-with-a-strong-random-secret
   CORS_ORIGIN=http://localhost:5173,http://localhost
   ```
2. Install dependencies, seed sample data, and start the dev server:
   ```bash
   cd backend
   npm install
   npm run seed
   npm run dev
   ```

#### Frontend (`frontend/`)
1. Configure `frontend/.env.local` (ensure `VITE_API_BASE_URL` ends with `/api`, as Vite bakes `VITE_*` variables in at build time):
   ```env
   VITE_API_BASE_URL=http://localhost:5000/api
   ```
2. Install dependencies and start the dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

> **Seed Accounts:** `npm run seed` / `npm run seed:prod` resets the database and creates **Alice** (`alice@example.com`) and **Bob** (`bob@example.com`), both with password `password123`.

---

## API Endpoints Summary

All protected routes require `Authorization: Bearer <token>`.

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| **POST** | `/api/auth/register` | Public | Register a new user and return JWT (`minLength: 6` password). |
| **POST** | `/api/auth/login` | Public | Authenticate user and return JWT. |
| **GET** | `/api/events` | Private | Get all calendar events for the logged-in user. |
| **POST** | `/api/events` | Private | Create a calendar event (validates dates and overlaps). |
| **PUT** | `/api/events/:id` | Private | Update an event's title, times, or status (`BUSY` / `SWAPPABLE`). |
| **DELETE** | `/api/events/:id` | Private | Delete an event (blocked while `SWAP_PENDING`). |
| **GET** | `/api/swappable-slots` | Private | List `SWAPPABLE` slots owned by other users. |
| **POST** | `/api/swap-request` | Private | Request a swap and lock both slots as `SWAP_PENDING`. |
| **POST** | `/api/swap-response/:requestId` | Private | Accept (`{ accepted: true }`) or reject (`{ accepted: false }`) a swap. |
| **POST / DELETE** | `/api/swap-request/:requestId/cancel` or `/api/swap-request/:requestId` | Private | Cancel a pending outgoing swap request and unlock both slots. |
| **GET** | `/api/swap-requests/incoming` | Private | Get pending incoming swap offers. |
| **GET** | `/api/swap-requests/outgoing` | Private | Get outgoing swap request history. |
