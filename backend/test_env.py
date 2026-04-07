from pathlib import Path
from dotenv import load_dotenv
import os

# Debug loading
env_file = Path(__file__).parent / '.env'
print(f"Looking for: {env_file}")
print(f"Exists: {env_file.exists()}")

load_dotenv(env_file)

api_key = os.getenv("OPENAI_API_KEY", "NOT SET")
model = os.getenv("OPENAI_MODEL", "NOT SET")

print(f"OPENAI_API_KEY: {api_key[:30] if api_key != 'NOT SET' else 'NOT SET'}...")
print(f"OPENAI_MODEL: {model}")
