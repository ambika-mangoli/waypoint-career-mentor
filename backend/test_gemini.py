
import os
from pathlib import Path
from dotenv import load_dotenv
from google import genai

# Load the same .env used by the backend
load_dotenv(Path(__file__).parent / ".env")

api_key = os.getenv("GEMINI_API_KEY")
model = os.getenv("GEMINI_MODEL")

if not api_key:
    print("API key is missing.")
    raise SystemExit(1)

print("Testing Gemini model:", model)

client = genai.Client(api_key=api_key)

try:
    response = client.models.generate_content(
        model=model,
        contents="Say hello in one sentence."
    )

    print("\nSUCCESS!")
    print(response.text)

except Exception as error:
    print("\nGEMINI TEST FAILED")
    print(type(error).__name__)
    print(error)
