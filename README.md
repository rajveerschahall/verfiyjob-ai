# Virtual Job Fair Platform with AI Resume Parser

A full-stack recruitment, virtual career fair, and AI resume analysis platform built with **Node.js**, **Express**, **MongoDB (Mongoose)**, **Python NLP (`pypdf`, `python-docx`, TF-IDF cosine similarity)**, **JWT + bcryptjs**, and **Chart.js**.

## Key Features

- **Public Portal**: Responsive Home Page, Search Jobs Portal (location, work mode, job type, salary, experience level, skills), Companies Directory, Virtual Job Fairs Hub, and Contact Form.
- **Python AI Resume Parser (`ai/resume_analyzer.py`)**: Reads real PDF, DOCX, and TXT resumes without inventing missing data; extracts personal info, education, technical & soft skills, experience, and projects; computes a transparent 100-point score breakdown and improvement suggestions; ranks jobs via TF-IDF semantic similarity + skill overlap + experience fit.
- **Student Dashboard**: Profile management, drag-and-drop resume upload, Chart.js resume score breakdown, AI job recommendations (with Internship & Entry-level spotlight), saved jobs, application status tracking, fair registration, interview meeting links, and notifications.
- **Company / Recruiter Dashboard**: Recruitment analytics (Chart.js), post/edit/delete vacancies, inspect applicant parsed resumes, skill & education candidate search with AI matching, shortlist/reject, schedule interviews with meeting links, and manage virtual fair booths.
- **Admin Dashboard**: Platform KPIs & Chart.js analytics, verify/reject companies, suspend/activate users, moderate jobs, create/manage virtual job fairs, monitor applications, and resolve reported content.

## Setup & Installation

### 1. Node.js Dependencies
```bash
npm install
```

### 2. Python Virtual Environment (AI Resume Parser)
```bash
python -m venv .venv
# Windows:
.\.venv\Scripts\pip install -r requirements.txt
# macOS / Linux:
./.venv/bin/pip install -r requirements.txt
```

### 3. Environment Variables
Copy `.env.example` to `.env`:
```env
PORT=3000
NODE_ENV=development
MONGODB_URI=
JWT_SECRET=replace_with_a_strong_random_secret_in_production
JWT_EXPIRES_IN=7d
CORS_ORIGIN=*
PYTHON_PATH=
```
- If `MONGODB_URI` is left blank in development, the app automatically starts an embedded MongoDB instance via `mongodb-memory-server` and seeds realistic demo data.
- For production deployment (Render, Railway, AWS, VPS), set `MONGODB_URI` to your MongoDB Atlas connection string and set a strong `JWT_SECRET`.

### 4. Run Tests & Start Server
```bash
npm test
npm start
```
Open `http://localhost:3000`.

## Demo Accounts
- **Student**: `student@jobfair.demo` / `Student@123`
- **Recruiter (Nimbus Cloud)**: `recruiter@nimbus.demo` / `Recruiter@123`
- **Admin**: `admin@jobfair.demo` / `Admin@123`
