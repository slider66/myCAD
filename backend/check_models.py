import google.generativeai as genai
from app.core.config import get_settings
import os

settings = get_settings()

if not settings.GEMINI_API_KEY:
    print("Error: GEMINI_API_KEY not set in .env")
    exit(1)

genai.configure(api_key=settings.GEMINI_API_KEY)

print("Listing available models...")
try:
    for m in genai.list_models():
        if 'generateContent' in m.supported_generation_methods:
            print(f"- {m.name} ({m.display_name})")
except Exception as e:
    print(f"Error listing models: {e}")
