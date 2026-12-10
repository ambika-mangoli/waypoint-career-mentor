import os
from dotenv import load_dotenv
from google import genai

load_dotenv("backend/.env")

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    print("Gemini API key not found!")
else:
    client = genai.Client(api_key=api_key)

    print("Checking available Gemini models...\n")

    for model in client.models.list():
        if "generateContent" in (model.supported_actions or []):
            print(model.name)