# Waypoint — AI Career Mentor & Resume Assistant

Waypoint is a full-stack AI-powered web application designed to help students and job seekers prepare for their careers. It provides resume analysis, ATS score estimation, interview preparation, personalized career roadmaps, and other career development tools.

**Live Application:** https://waypoint-career-mentor.onrender.com  
**GitHub Repository:** https://github.com/ambika-mangoli/waypoint-career-mentor

## 1. Technologies Used

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Python, FastAPI
- **AI Integration:** Google Gemini API
- **AI SDK:** google-genai
- **Database:** MySQL (used by the Student Management System project, not Waypoint)
- **Containerization:** Docker
- **Deployment:** Render
- **Version Control:** Git and GitHub

## 2. Features

1. Resume Review and Analysis
2. Resume Improvement Suggestions
3. ATS Score Estimation
4. Interview Question Generator
5. Personalized Career Roadmap
6. Cover Letter Generator
7. LinkedIn Summary Generator
8. Skill Gap Analysis
9. Personalized Learning Roadmap
10. Daily Practice Tasks

Additional functionality:
- Resume file upload and text extraction (PDF, DOCX and TXT).
- AI-generated recommendations.
- API health-check endpoint.

## 3. Project Structure

```text
career-mentor-app/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
├── Dockerfile
├── .dockerignore
├── .gitignore
└── README.md
```

## 4. Local Installation and Setup

### Prerequisites

- Python 3.11
- Git
- Docker Desktop (optional, for containerized execution)
- Gemini API key

### Step 1: Clone the repository

```bash
git clone https://github.com/ambika-mangoli/waypoint-career-mentor.git
cd waypoint-career-mentor
```

### Step 2: Create a virtual environment

Windows PowerShell:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
```

### Step 3: Install dependencies

```powershell
pip install -r backend/requirements.txt
```

### Step 4: Configure environment variables

Create a `.env` file inside the `backend` directory.

Add the following configuration:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Replace the placeholder with your own Gemini API key. Never upload your actual `.env` file or API key to GitHub.

### Step 5: Run the application

From the project root directory:

```powershell
python -m uvicorn backend.main:app --reload
```

Open the application:

http://127.0.0.1:8000

FastAPI automatically serves the frontend and backend from the same application.

### Step 6: Verify the backend

Open:

http://127.0.0.1:8000/api/health

Interactive API documentation:

http://127.0.0.1:8000/docs

## 5. Docker Setup

Waypoint can also be run using Docker.

Build the Docker image:

```bash
docker build -t waypoint .
```

Run the container (Windows PowerShell):

```powershell
docker run -d --name waypoint-local -p 8000:8000 --env-file backend/.env waypoint
```

Open:

http://localhost:8000

Useful Docker commands:

```bash
docker ps
docker logs waypoint-local
docker stop waypoint-local
docker start waypoint-local
```

## 6. API Endpoints

| Feature | Method | Endpoint |
|---|---|---|
| Resume Review | POST | `/api/resume-review` |
| Resume Improvement | POST | `/api/resume-improve` |
| ATS Score | POST | `/api/ats-score` |
| Interview Questions | POST | `/api/interview-questions` |
| Career Roadmap | POST | `/api/career-roadmap` |
| Cover Letter | POST | `/api/cover-letter` |
| LinkedIn Summary | POST | `/api/linkedin-summary` |
| Skill Gap Analysis | POST | `/api/skill-gap` |
| Learning Roadmap | POST | `/api/learning-roadmap` |
| Daily Tasks | POST | `/api/daily-tasks` |
| Resume Text Extraction | POST | `/api/extract-resume-text` |
| Health Check | GET | `/api/health` |

## 7. How It Works

- The frontend collects user inputs through interactive forms.
- JavaScript sends requests to the FastAPI backend.
- The backend processes the requests and communicates with the Google Gemini API.
- Gemini generates AI-powered responses.
- The backend returns the results to the frontend.
- The frontend displays the generated results in a user-friendly interface.

The backend uses a shared AI request helper to manage communication with Gemini across the different features.

## 8. Deployment

Waypoint is deployed using Render's free web service plan.

**Live URL:** https://waypoint-career-mentor.onrender.com

Deployment configuration:
- Platform: Render
- Deployment method: Docker
- Source code: GitHub
- Backend: FastAPI
- AI provider: Google Gemini API
- Environment variables: Configured securely through the Render dashboard

**Note:** Render's free service may sleep after inactivity. The first request after sleeping can take longer to respond.

## 9. Testing

The application was tested on the deployed website.

Testing included:
- Application loading and navigation.
- Backend health-check response.
- Gemini configuration verification.
- ATS score generation.
- Functional testing of the available application features.

ATS scores are estimates based on resume and job-description alignment and are not guarantees of employer selection.

## 10. Security

- API keys are stored in environment variables.
- `.env` files are excluded from Git and Docker build contexts.
- API credentials should never be committed to the public repository.
- The deployed application receives its Gemini configuration through Render environment variables.

## 11. Future Enhancements

- User authentication and personalized accounts.
- Resume analysis history.
- Database integration for saving user progress.
- More personalized career recommendations.
- Additional AI-powered interview preparation tools.

## 12. Conclusion

Waypoint demonstrates how artificial intelligence can be integrated into a web application to support students and job seekers in their career preparation.

By combining Python, FastAPI, JavaScript, Docker, and Google's Gemini API, the project provides an integrated platform for resume improvement, career guidance, and interview preparation.

**Built as an AI-powered career assistance project.**