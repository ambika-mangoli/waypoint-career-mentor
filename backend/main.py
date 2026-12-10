"""
AI Career Mentor & Resume Assistant — Backend
FastAPI + Google Gemini API

Run with:  uvicorn main:app --reload --port 8000
"""

import os
import io
import json
import re
from typing import Optional

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from google import genai
from pathlib import Path
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
# ----------------------------------------------------------------------------
# Setup
# ----------------------------------------------------------------------------

from pathlib import Path

env_path = Path(__file__).parent / ".env"
load_dotenv(dotenv_path=env_path)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

if not GEMINI_API_KEY:
    print("WARNING: GEMINI_API_KEY not set. Add it to backend/.env before making requests.")

client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

app = FastAPI(title="AI Career Mentor & Resume Assistant")
BASE_DIR = Path(__file__).resolve().parent.parent
FRONTEND_DIR = BASE_DIR / "frontend"

app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # tighten this to your frontend origin in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ----------------------------------------------------------------------------
# Gemini helper
# ----------------------------------------------------------------------------




import time
from fastapi import HTTPException

def ask_gemini(
    system_instruction: str,
    user_prompt: str,
    json_mode: bool = True
) -> str:
    """Send a prompt to Gemini with retries and clear error handling."""

    if client is None:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is not configured on the server."
        )

    config = {
        "system_instruction": system_instruction,
        "max_output_tokens": 2500
    }

    if json_mode:
        config["response_mime_type"] = "application/json"

    max_attempts = 3

    for attempt in range(max_attempts):
        try:
            print(f"Gemini request: attempt {attempt + 1}/{max_attempts}")

            response = client.models.generate_content(
                model=MODEL_NAME,
                contents=user_prompt,
                config=config
            )

            if not response.text:
                raise ValueError("Gemini returned an empty response.")

            print("Gemini response generated successfully.")
            return response.text

        except Exception as exc:
            error_message = str(exc)

            # Print the original error for debugging
            print("\n========== GEMINI API ERROR ==========")
            print(error_message)
            print("======================================\n")

            # Check whether this is a temporary API error
            temporary_error = any(
                code in error_message.upper()
                for code in [
                    "503",
                    "UNAVAILABLE",
                    "429",
                    "RESOURCE_EXHAUSTED",
                    "500",
                    "INTERNAL",
                    "502"
                ]
            )

            if temporary_error and attempt < max_attempts - 1:
                wait_time = 2 ** attempt

                print(
                    f"Gemini temporarily unavailable. "
                    f"Retrying in {wait_time} seconds..."
                )

                time.sleep(wait_time)
                continue

            if "429" in error_message or "RESOURCE_EXHAUSTED" in error_message.upper():
                raise HTTPException(
                    status_code=429,
                    detail="Gemini API rate limit or quota exceeded. Please try again later."
                ) from exc

            if temporary_error:
                raise HTTPException(
                    status_code=503,
                    detail="Gemini is temporarily unavailable. Please try again in a few minutes."
                ) from exc

            raise HTTPException(
                status_code=502,
                detail=f"Gemini API error: {error_message}"
            ) from exc

    raise HTTPException(
        status_code=503,
        detail="Gemini could not generate a response. Please try again later."
    )


def parse_json_safely(raw_text: str):
    """Gemini sometimes wraps JSON in ```json fences — strip and parse defensively."""
    cleaned = raw_text.strip()
    cleaned = re.sub(r"^```json\s*|^```\s*|```$", "", cleaned, flags=re.MULTILINE).strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        # Fall back to returning raw text under a generic key so the frontend
        # can still show *something* useful instead of a hard failure.
        return {"raw_response": cleaned}


# ----------------------------------------------------------------------------
# Request models
# ----------------------------------------------------------------------------

class ResumeReviewRequest(BaseModel):
    resume_text: str
    target_role: Optional[str] = ""


class ATSScoreRequest(BaseModel):
    resume_text: str
    job_description: str


class InterviewQuestionsRequest(BaseModel):
    target_role: str
    experience_level: str = "fresher"  # fresher / mid / senior
    resume_text: Optional[str] = ""
    question_count: int = 8


class CareerRoadmapRequest(BaseModel):
    current_skills: str
    target_role: str
    experience_level: str = "fresher"
    timeframe_months: int = 6


class CoverLetterRequest(BaseModel):
    resume_text: str
    job_description: str
    company_name: str
    tone: str = "professional"  # professional / enthusiastic / formal


class LinkedInSummaryRequest(BaseModel):
    resume_text: str
    target_role: str
    tone: str = "professional"


class SkillGapRequest(BaseModel):
    current_skills: str
    target_role: str


class LearningRoadmapRequest(BaseModel):
    skill_gaps: str
    target_role: str
    weekly_hours: int = 10


class DailyTasksRequest(BaseModel):
    target_role: str
    current_level: str = "beginner"
    focus_area: Optional[str] = ""


# ----------------------------------------------------------------------------
# 1. Resume Review
# ----------------------------------------------------------------------------

@app.post("/api/resume-review")
def resume_review(req: ResumeReviewRequest):
    system = (
        "You are an experienced technical recruiter and resume coach. "
        "Review resumes critically but constructively, the way a hiring manager would. "
        "Always respond with valid JSON matching the requested schema, nothing else."
    )
    prompt = f"""
Review the following resume{f" for a {req.target_role} role" if req.target_role else ""}.

RESUME:
{req.resume_text}

Return JSON with this exact schema:
{{
  "overall_score": <integer 0-100>,
  "summary": "<2-3 sentence overall impression>",
  "strengths": ["...", "..."],
  "weaknesses": ["...", "..."],
  "section_feedback": {{
      "contact_info": "...",
      "summary_objective": "...",
      "experience": "...",
      "education": "...",
      "skills": "...",
      "formatting": "..."
  }}
}}
"""
    raw = ask_gemini(system, prompt)
    return parse_json_safely(raw)


# ----------------------------------------------------------------------------
# 2. Resume Improvement Suggestions
# ----------------------------------------------------------------------------


@app.post("/api/resume-improve")
def resume_improve(req: ResumeReviewRequest):

    system = (
        "You are an expert resume writer and technical recruiter. "
        "Your job is to improve resumes professionally while maintaining "
        "complete accuracy and honesty. "

        "IMPORTANT RESUME ACCURACY RULES: "

        "1. Never invent skills, technologies, tools, certifications, "
        "projects, qualifications, or work experience. "

        "2. Never invent numerical achievements, percentages, accuracy "
        "scores, performance improvements, dataset sizes, or metrics. "

        "3. Only use information explicitly provided in the original resume. "

        "4. Improve grammar, clarity, technical wording, and professional "
        "impact without changing the actual meaning. "

        "5. If metrics are missing, suggest that the candidate add verified "
        "metrics if available. Never create metrics yourself. "

        "6. Never add technologies such as FaceNet, LangChain, PyTorch, "
        "JWT, TensorFlow, or any other tool unless the candidate confirms "
        "using them. "

        "7. Clearly distinguish existing skills from suggested skills to learn. "

        "8. Tailor improvements to the target role when one is provided. "
        "Do not recommend unrelated technologies. "

        "9. For freshers, give importance to education, academic projects, "
        "internships, technical skills, and practical learning. "

        "10. If information is missing, mention it as a suggestion or "
        "a question for the candidate to confirm. "

        "11. Return valid JSON only. Do not include Markdown fences "
        "or additional explanations outside the JSON."

        "12. Do not convert practice or learning activities into professional "
        "work achievements. Preserve the candidate's actual level of involvement. "

        "13. Do not assume that a project includes authentication, REST APIs, "
        "deployment, version control, testing, or other features unless explicitly "
        "mentioned in the resume. "

        "14. Do not change the candidate's career objective to a different role. "
        "Use the supplied target role only when it is provided. "

        "15. If the target role is missing, improve the existing objective "
        "without assuming a new career direction. "

        "16. Do not describe a technology as a skill the candidate possesses "
        "unless it appears in the original resume. "

    )

    prompt = f"""
Improve the following resume
{f"for a {req.target_role} role" if req.target_role else ""}.

Your task:
- Identify weak resume statements.
- Rewrite them in a professional and ATS-friendly manner.
- Preserve the original facts and achievements.
- Do not add unverified information.
- Explain why each improvement is useful.
- Suggest relevant skills the candidate could learn separately.
- Identify missing resume sections where appropriate.

IMPORTANT:
If the original resume says something simple like
"Built a face recognition project using Python and OpenCV",
you may improve the wording, but must not invent FaceNet,
accuracy percentages, dataset sizes, or other unconfirmed details.

Return JSON with this exact schema:

{{
    "improvements": [
        {{
            "original": "Original resume statement",
            "improved": "Professionally rewritten statement",
            "why": "Explanation of the improvement"
        }}
    ],
    "general_tips": [
        "Practical recommendations for improving the resume",
        "Suggested skills to learn, clearly identified as suggestions"
    ],
    "missing_sections": [
        "Missing resume sections or information the candidate should consider adding"
    ]
}}

RESUME:
{req.resume_text}
"""

    raw = ask_gemini(system, prompt)

    return parse_json_safely(raw)

# ----------------------------------------------------------------------------
# 3. ATS Score Estimation
# ----------------------------------------------------------------------------

@app.post("/api/ats-score")
def ats_score(req: ATSScoreRequest):
    system = (
        "You simulate an Applicant Tracking System (ATS) that scores resumes against job "
        "descriptions based on keyword match, skills alignment, and formatting compatibility. "
        "Respond with valid JSON only."
    )
    prompt = f"""
JOB DESCRIPTION:
{req.job_description}

RESUME:
{req.resume_text}

Estimate an ATS compatibility score and return JSON with this exact schema:
{{
  "ats_score": <integer 0-100>,
  "match_summary": "<1-2 sentences>",
  "matched_keywords": ["...", "..."],
  "missing_keywords": ["...", "..."],
  "formatting_issues": ["...", "..."],
  "recommendations": ["...", "..."]
}}
"""
    raw = ask_gemini(system, prompt)
    return parse_json_safely(raw)


# ----------------------------------------------------------------------------
# 4. Interview Question Generation
# ----------------------------------------------------------------------------

@app.post("/api/interview-questions")
def interview_questions(req: InterviewQuestionsRequest):
    system = (
        "You are a senior interviewer who prepares realistic, role-specific interview questions "
        "with brief guidance on what a strong answer covers. Respond with valid JSON only."
    )
    prompt = f"""
Generate {req.question_count} interview questions for a {req.experience_level}-level
"{req.target_role}" candidate. Mix technical, behavioral, and situational questions.
{f"Tailor some questions to this candidate's resume: {req.resume_text}" if req.resume_text else ""}

Return JSON with this exact schema:
{{
  "questions": [
    {{
      "question": "...",
      "type": "technical | behavioral | situational",
      "what_good_answers_cover": "..."
    }}
  ]
}}
"""
    raw = ask_gemini(system, prompt)
    return parse_json_safely(raw)


# ----------------------------------------------------------------------------
# 5. Personalized Career Roadmap
# ----------------------------------------------------------------------------

@app.post("/api/career-roadmap")
def career_roadmap(req: CareerRoadmapRequest):
    system = (
        "You are a career strategist who builds realistic, milestone-based career roadmaps. "
        "Respond with valid JSON only."
    )
    prompt = f"""
Current skills: {req.current_skills}
Target role: {req.target_role}
Experience level: {req.experience_level}
Timeframe: {req.timeframe_months} months

Build a phased career roadmap to reach the target role. Return JSON with this exact schema:
{{
  "goal": "...",
  "phases": [
    {{
      "phase_title": "...",
      "duration": "...",
      "objectives": ["...", "..."],
      "milestones": ["...", "..."]
    }}
  ],
  "final_outcomes": ["...", "..."]
}}
"""
    raw = ask_gemini(system, prompt)
    return parse_json_safely(raw)


# ----------------------------------------------------------------------------
# 6. Cover Letter Generation
# ----------------------------------------------------------------------------

@app.post("/api/cover-letter")
def cover_letter(req: CoverLetterRequest):
    system = (
        "You are an expert cover letter writer. Write concise, specific, non-generic cover "
        "letters grounded in the candidate's actual resume and the job description. "
        "Respond with valid JSON only."
    )
    prompt = f"""
Company: {req.company_name}
Tone: {req.tone}

JOB DESCRIPTION:
{req.job_description}

RESUME:
{req.resume_text}

Write a complete cover letter (3-4 paragraphs, under 350 words).
Return JSON with this exact schema:
{{
  "cover_letter": "<full cover letter text with line breaks as \\n>"
}}
"""
    raw = ask_gemini(system, prompt)
    return parse_json_safely(raw)


# ----------------------------------------------------------------------------
# 7. LinkedIn Summary Generation
# ----------------------------------------------------------------------------

@app.post("/api/linkedin-summary")
def linkedin_summary(req: LinkedInSummaryRequest):
    system = (
        "You write compelling, first-person LinkedIn 'About' sections that are keyword-rich "
        "for recruiter search but still sound human. Respond with valid JSON only."
    )
    prompt = f"""
Target role: {req.target_role}
Tone: {req.tone}

RESUME:
{req.resume_text}

Return JSON with this exact schema:
{{
  "linkedin_summary": "<150-220 word first-person About section with \\n for paragraph breaks>",
  "headline_suggestions": ["...", "...", "..."]
}}
"""
    raw = ask_gemini(system, prompt)
    return parse_json_safely(raw)


# ----------------------------------------------------------------------------
# 8. Skill Gap Analysis
# ----------------------------------------------------------------------------

@app.post("/api/skill-gap")
def skill_gap(req: SkillGapRequest):
    system = (
        "You are a technical career advisor who identifies precise skill gaps between a "
        "candidate's current abilities and a target role's requirements. Respond with valid JSON only."
    )
    prompt = f"""
Current skills: {req.current_skills}
Target role: {req.target_role}

Return JSON with this exact schema:
{{
  "have_skills": ["...", "..."],
  "gap_skills": [
    {{"skill": "...", "priority": "high | medium | low", "why_it_matters": "..."}}
  ],
  "nice_to_have": ["...", "..."]
}}
"""
    raw = ask_gemini(system, prompt)
    return parse_json_safely(raw)


# ----------------------------------------------------------------------------
# 9. Learning Roadmap
# ----------------------------------------------------------------------------

@app.post("/api/learning-roadmap")
def learning_roadmap(req: LearningRoadmapRequest):
    system = (
        "You design structured, week-by-week learning plans with concrete resources and "
        "checkpoints. Respond with valid JSON only."
    )
    prompt = f"""
Skill gaps to close: {req.skill_gaps}
Target role: {req.target_role}
Available study time: {req.weekly_hours} hours/week

Return JSON with this exact schema:
{{
  "weeks": [
    {{
      "week": <integer>,
      "focus": "...",
      "topics": ["...", "..."],
      "suggested_resources": ["...", "..."],
      "checkpoint_project": "..."
    }}
  ]
}}
Keep it to a realistic number of weeks based on the study time given.
"""
    raw = ask_gemini(system, prompt)
    return parse_json_safely(raw)


# ----------------------------------------------------------------------------
# 10. Daily Practice Tasks
# ----------------------------------------------------------------------------

@app.post("/api/daily-tasks")
def daily_tasks(req: DailyTasksRequest):
    system = (
        "You create short, achievable daily practice tasks that compound into real skill growth. "
        "Respond with valid JSON only."
    )
    prompt = f"""
Target role: {req.target_role}
Current level: {req.current_level}
Focus area (optional): {req.focus_area or "general preparation"}

Generate 5 practice tasks for TODAY that together take no more than ~2 hours.
Return JSON with this exact schema:
{{
  "tasks": [
    {{"task": "...", "estimated_minutes": <integer>, "category": "coding | theory | interview_prep | portfolio | networking"}}
  ],
  "motivation_note": "<one short encouraging sentence>"
}}
"""
    raw = ask_gemini(system, prompt)
    return parse_json_safely(raw)


# ----------------------------------------------------------------------------
# Resume file upload -> text extraction (PDF / DOCX)
# ----------------------------------------------------------------------------

@app.post("/api/extract-resume-text")
async def extract_resume_text(file: UploadFile = File(...)):
    filename = (file.filename or "").lower()
    content = await file.read()

    if filename.endswith(".pdf"):
        try:
            from pypdf import PdfReader
        except ImportError as exc:
            raise HTTPException(status_code=500, detail="pypdf not installed on server") from exc
        reader = PdfReader(io.BytesIO(content))
        text = "\n".join(page.extract_text() or "" for page in reader.pages)

    elif filename.endswith(".docx"):
        try:
            import docx
        except ImportError as exc:
            raise HTTPException(status_code=500, detail="python-docx not installed on server") from exc
        document = docx.Document(io.BytesIO(content))
        text = "\n".join(p.text for p in document.paragraphs)

    elif filename.endswith(".txt"):
        text = content.decode("utf-8", errors="ignore")

    else:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a .pdf, .docx, or .txt file.",
        )

    text = text.strip()
    if not text:
        raise HTTPException(status_code=422, detail="Could not extract any text from this file.")

    return {"resume_text": text}


# ----------------------------------------------------------------------------
# Health check
# ----------------------------------------------------------------------------

@app.get("/api/health")
def health():
    return {"status": "ok", "model": MODEL_NAME, "gemini_configured": client is not None}
@app.get("/")
async def home():
    return FileResponse(FRONTEND_DIR / "index.html")
