# CivicPulse — Community Problem Reporting & Resolution System

> **"Report Problems. Unite Communities. Build a Cleaner Tomorrow."**

CivicPulse is a full-stack community problem reporting and municipal resolution platform built with a **Java 17 + Spring Boot 3** backend and a **React + TypeScript (Vite)** mobile-first frontend.

## Architecture
- **Backend (`/backend`)**: Java 17, Spring Boot 3.4, Spring Data JPA (Hibernate), Spring Security (stateless JWT + BCrypt), H2 file-based database (`./data/civicpulse`, with optional `postgres` Spring profile), local filesystem image uploads (`uploads/`), and an hourly `@Scheduled` SLA escalation engine.
- **Frontend (`/frontend`)**: React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Leaflet (`react-leaflet`), Recharts, Dexie.js (IndexedDB offline drafts), and `vite-plugin-pwa`.

## Three Distinct Portals
1. **Citizen Portal (`#13845B` Green)**: Report geo-tagged problems with photos, upvote community issues, track `CP-####` codes, verify repairs (Level 2), and draft offline.
2. **Municipal Officer / Admin Command Desk (`/admin`, `#3187D5` Blue)**: Incoming grievance triage, Squad Dispatcher modal (department, field engineer, priority, binding SLA), Overdue Escalation Radar (Tier 1–3), and analytics charts.
3. **Field Officer Work-Order Desk (`/officer`, `#F39C32` Orange)**: Rugged ward-filtered work orders, one-tap Google Maps GPS navigation, one-tap citizen call (`tel:`), crew mobilization, and after-repair evidence submission.

## Running Locally

### 1. Backend (Java Spring Boot)
```bash
cd backend
./mvnw spring-boot:run
```
The Java API starts on `http://localhost:8080` with H2 file storage under `backend/data/civicpulse` and automatic seed data.

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
The Vite dev server starts on `http://localhost:5173` and proxies `/api` to `http://localhost:8080`.

## Demo Accounts
| Role | Email | Password |
|------|-------|----------|
| Citizen | `citizen@civicpulse.org` | `Citizen@123` |
| Municipal Officer (Admin) | `admin@civicpulse.org` | `Admin@123` |
| Field Officer (Ward 42) | `officer.ward42@civicpulse.org` | `Officer@123` |
| Field Officer (Ward 18) | `officer.ward18@civicpulse.org` | `Officer@123` |
