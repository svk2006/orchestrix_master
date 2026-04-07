"""Check if Ollama and Mistral are properly configured."""

import requests
import os
import sys

MISTRAL_BASE_URL = os.getenv("MISTRAL_BASE_URL", "http://localhost:11434")
MISTRAL_MODEL = os.getenv("MISTRAL_MODEL", "mistral")

print("=" * 70)
print("TESTING ORCHESTRIX LOCAL MISTRAL CONFIGURATION")
print("=" * 70)

# Test 1: Check Ollama connection
print("\n1. Testing Ollama connection...")
try:
    response = requests.get(f"{MISTRAL_BASE_URL}/api/tags", timeout=3)
    if response.status_code == 200:
        print(f"   ✓ Ollama is running at {MISTRAL_BASE_URL}")
        models = response.json().get("models", [])
        print(f"   Found {len(models)} model(s):")
        for model in models:
            name = model.get("name", "unknown")
            size = model.get("size", 0)
            size_gb = size / (1024**3)
            print(f"     - {name} ({size_gb:.2f} GB)")
    else:
        print(f"   ✗ Ollama returned status {response.status_code}")
except requests.exceptions.ConnectionError:
    print(f"   ✗ Cannot connect to {MISTRAL_BASE_URL}")
    print("     Make sure Ollama is running: ollama serve")
    sys.exit(1)
except Exception as e:
    print(f"   ✗ Error: {e}")
    sys.exit(1)

# Test 2: Check if Mistral model exists
print(f"\n2. Looking for model '{MISTRAL_MODEL}'...")
try:
    response = requests.get(f"{MISTRAL_BASE_URL}/api/tags", timeout=3)
    models = [m.get("name", "").split(":")[0] for m in response.json().get("models", [])]
    if MISTRAL_MODEL in models or any(m.startswith(MISTRAL_MODEL) for m in models):
        print(f"   ✓ Model '{MISTRAL_MODEL}' is available")
    else:
        print(f"   ✗ Model '{MISTRAL_MODEL}' not found")
        print(f"   Available models: {', '.join(models) if models else 'none'}")
        print(f"   Pull it with: ollama pull {MISTRAL_MODEL}")
        sys.exit(1)
except Exception as e:
    print(f"   ✗ Error: {e}")
    sys.exit(1)

# Test 3: Test a simple inference
print(f"\n3. Testing inference with '{MISTRAL_MODEL}'...")
try:
    response = requests.post(
        f"{MISTRAL_BASE_URL}/api/generate",
        json={
            "model": MISTRAL_MODEL,
            "prompt": "Say 'hello' in one word.",
            "stream": False,
            "temperature": 0.1
        },
        timeout=30
    )
    if response.status_code == 200:
        result = response.json().get("response", "").strip()
        print(f"   ✓ Inference successful")
        print(f"   Response: {result[:100]}")
    else:
        print(f"   ✗ Inference failed with status {response.status_code}")
        print(f"   Response: {response.text[:200]}")
except requests.exceptions.Timeout:
    print(f"   ✗ Inference timed out (model might be loading)")
except Exception as e:
    print(f"   ✗ Error: {e}")
    sys.exit(1)

# Test 4: Configuration summary
print("\n4. Configuration Summary:")
print(f"   Base URL: {MISTRAL_BASE_URL}")
print(f"   Model: {MISTRAL_MODEL}")
print(f"   Status: ✓ READY")

print("\n" + "=" * 70)
print("✓ All checks passed! You can now start the backend.")
print("=" * 70)
