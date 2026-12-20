# SlotSwapper: Peer-to-Peer Time Slot Exchange Application

SlotSwapper is a comprehensive full-stack solution to a technical challenge, built using the **MERN stack (MongoDB, Express, React, Node)** with **TypeScript**. Its purpose is to facilitate a peer-to-peer system where users can mark their calendar slots as "swappable" and securely exchange them via an **atomic transaction**.

---

## 💻 Application Overview and Architecture

The application is engineered for **transactional integrity** and real-time interaction, structured into three architectural tiers orchestrated by Docker Compose.

### Core Feature: The Atomic Swap

The central business logic involves exchanging the ownership (`owner` ID) between two different Event documents. This critical transaction is guaranteed to be **atomic** by wrapping the process in a **Mongoose Session Transaction**. This ensures the data either fully commits (ownership swapped) or fully reverts, maintaining **data consistency**.

### Feature Highlights

* **Real-time Interaction:** Integrated **Socket.IO** enables instant UI updates. Users receive immediate notifications and calendar refreshes when a swap request is sent or finalized.
* **Containerization (Bonus):** The entire application stack (Frontend, Backend, Database) is configured with **Docker** for guaranteed reliability and seamless, single-command setup.
* **Flexible Exchange (Design Choice):** The system permits the swap of slots with **unequal durations or times**, optimizing the utility and flexibility of the marketplace.

---

## ⚙️ Technology Stack Breakdown

| Layer | Technology | Key Libraries / Frameworks | Purpose |
| :--- | :--- | :--- | :--- |
| **Frontend (Client)** | **React (Vite/TSX)** | Context API, Tailwind CSS, Socket.IO Client | Component-based UI, centralized state management, responsive styling, and real-time data handling. |
| **Backend (API)** | **Node.js / Express** | TypeScript, JWT, Socket.IO, Mongoose Transactions | Handles routing, authorization, and exposes RESTful API endpoints for transactional logic. |
| **Database** | **MongoDB** | **Mongoose** | Document-based data persistence. Handles schema validation and atomic multi-document transactions. |
| **Architecture** | **Docker Compose** | Docker, Nginx | Orchestrates and networks the three services, simplifying deployment and ensuring service discovery. |

---

## 🚀 Getting Started (Local Setup)

The recommended way to run this project is using **Docker Compose**.

### Prerequisites

1.  **Docker:** Must be installed and running (Docker Desktop).
2.  **Node.js/npm:** Required only for running the initial data seeding script.

### 1. **Initial Setup and Execution**

1.  **Backend Environment:** In the project root (`SlotSwapper/`), ensure you have a `.env` file containing your secret key:
    ```
    JWT_SECRET=your_highly_confidential_and_exceedingly_complex_jwt_signing_key
    ```
2.  **Build and Run Services:** From the project root, execute:
    ```bash
    docker-compose up --build -d
    ```

### 2. **Seed Initial Data**

To populate the database with necessary test users and initial assets:

1.  **Execute Seeder:** From the **`backend`** directory, run the seeder script:
    ```bash
    npm run seed
    ```
    *This creates **Alice (alice@example.com)** and **Bob (bob@example.com)** with the password `password123` and pre-populates their calendars.*

### 3. **Access Application**

Access the fully running application via your browser at `http://localhost:5173`.

---

## 🛠️ API Endpoints Summary

All protected endpoints require a JWT passed via the `Authorization: Bearer <token>` header.

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| **POST** | `/api/auth/register` | User registration. |
| **POST** | `/api/auth/login` | Authenticate and return JWT. |
| **GET** | `/api/events` | Retrieve the logged-in user's calendar events. |
| **GET** | `/api/swappable-slots` | **Marketplace:** Get all swappable slots from *other* users. |
| **POST** | `/api/swap-request` | Initiates swap request, locking both slots. |
| **POST** | `/api/swap-response/:id`| **Finalizes Swap:** Accept/Reject transaction. |