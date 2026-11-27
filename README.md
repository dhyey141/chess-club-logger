# Campus Chess Club — Tournament & Match Logger

**Course:** ITUS102 — Web Technology Framework (1st Semester)  
**Practical:** Practical 12 (Capstone Full-Stack Web Application)  
**Student Name:** Dhyey Jitendra Padhiyar 
**Student ID:** 26DCS024  
**Batch / Division:** 1CSE1-A
**GitHub Repository:** https://github.com/dhyey141/chess-club-logger

---

## 1. Project Overview
The **Campus Chess Club Tournament & Match Logger** is a full-stack, responsive web application designed for a college or local chess club. Registered members can log in, record and manage their chess matches (`Win`, `Draw`, `Loss`, opening name, ECO code, move count, and date), view a live club tournament leaderboard, toggle light/dark themes persisted via `localStorage`, and solve the daily tactical puzzle fetched from the public **Lichess REST API**.

---

## 2. Tech Stack & Course Alignment
* **Frontend:** HTML5 semantic markup, Bootstrap 5, custom CSS3 (`public/css/style.css`), and Vanilla JavaScript (`public/js/app.js`) with client-side RegEx validation, `fetch()`, and `localStorage`.
* **Backend:** Node.js and Express.js (`server.js`, `routes/authRoutes.js`, `routes/matchRoutes.js`) using `express-session` for session-based authentication.
* **Database:** MySQL / MariaDB (`chess_club_db`) connected via `mysql2/promise` connection pooling (`config/db.js`).
* **External REST API:** [Lichess Daily Puzzle API](https://lichess.org/api) (`https://lichess.org/api/puzzle/daily`).
* **Security & Defensive Coding:**
  * Password hashing with `bcrypt` (or `bcryptjs`).
  * Session cookies configured with `httpOnly: true` and protected CRUD routes via middleware.
  * Parameterized SQL queries (`?` placeholders) to prevent SQL Injection.
  * Input validation on both client and server (including ECO code pattern `^[A-E][0-9]{2}$`) and safe DOM text insertion (`textContent`) to mitigate XSS.
* **Version Control:** Git and GitHub (`.gitignore` excludes `node_modules/` and `.env`).

---

## 3. Project Folder Structure

```text
chess-club-logger/
├── config/
│   └── db.js               # MySQL connection pool configuration
├── public/
│   ├── css/
│   │   └── style.css       # Light/Dark mode styles and responsive overrides
│   ├── js/
│   │   └── app.js          # Client logic, RegEx validation, CRUD & Lichess API
│   └── index.html          # Main application UI
├── routes/
│   ├── authRoutes.js       # Register, login, logout, and session check endpoints
│   └── matchRoutes.js      # Protected match CRUD and public leaderboard endpoints
├── .env                    # Environment variables (not committed to Git)
├── .gitignore              # Ignored files and folders
├── package.json            # Project metadata and npm dependencies
├── README.md               # Project documentation
└── server.js               # Express server entry point