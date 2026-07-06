from google import genai
from config import GEMINI_API_KEY

# Initialize the official Google GenAI client
# TODO: Inject this client into agents/services as needed.
client = None
if GEMINI_API_KEY:
    client = genai.Client(api_key=GEMINI_API_KEY)
else:
    # Fallback to default initialization (expects GEMINI_API_KEY in env)
    client = genai.Client()
