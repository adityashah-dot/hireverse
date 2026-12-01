import os
import sys
from pathlib import Path

# Make the service modules importable and keep tests independent of any local .env.
SERVICE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(SERVICE_DIR))

os.environ["APP_ENV"] = "test"
os.environ["AI_SERVICE_AUTH_SECRET"] = "test-service-secret-0123456789abcdef"
os.environ["GROQ_API_KEY"] = "test-key-not-used"
os.environ["ALLOWED_ORIGINS"] = "http://localhost:3000"
