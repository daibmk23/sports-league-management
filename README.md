# Sports League Management System

A comprehensive web application developed as part of the **CS353 Database Systems** course project.

This system is designed to manage an amateur or professional sports league. It provides a role-based platform for **Administrators**, **Coaches**, **Referees**, **Players**, and **Medical Staff** to efficiently manage teams, track player statistics, record match results, and generate analytical reports on league standings and player performance.

---

## Features

* **Role-Based Access Control**: Separate interfaces and permissions for Administrators, Coaches, Referees, Players, and Medical Staff.
* **Team Management**: Create and manage team rosters, player profiles, and assignments.
* **Match Scheduling and Results**: Organize fixtures and log game outcomes.
* **Statistics and Reporting**: Generate league tables, player performance reports, and leaderboards.
* **Responsive Web Interface**: Optimized for desktop.

---

## Tech Stack

### Frontend (`sports_league_fe`)

* **Framework:** Next.js
* **Language:** React & TypeScript
* **Styling:** Tailwind CSS
* **UI Components:** shadcn/ui

### Backend (`sports_league_be`)

* **Framework:** Python / Django
* **Database:** MySQL
* **Containerization:** Docker *(planned)*

---

## Architecture

The project follows a **modern client-server architecture**, separating frontend and backend services for scalability and maintainability.

```
Frontend (Next.js + TypeScript)
        ↓
Backend API (Django REST Framework)
        ↓
Database (MySQL)
```
Would you like me to format this for **GitHub markdown with code syntax highlighting** (e.g., using backticks for sections and folder names)? It’ll look slightly more polished when viewed on GitHub.
