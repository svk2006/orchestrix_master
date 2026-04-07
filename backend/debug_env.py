"""Diagnostic script to debug .env file and API key loading."""

import os

print("=" * 60)
print("DEBUGGING Orchestrix Backend Configuration")
print("=" * 60)

# Test 1: Check if .env exists
print("\n1. Checking .env file existence...")
if os.path.exists(".env"):
    print("   ✓ .env file found")
    
    # Test 2: Try to read with different encodings
    print("\n2. Attempting to read .env with UTF-16...")
    try:
        with open(".env", "r", encoding="utf-16") as f:
            content = f.read()
            print(f"   ✓ UTF-16 successful, length: {len(content)} chars")
            print("\n   Content (first 100 chars):")
            print(f"   {repr(content[:100])}")
            
            # Extract lines
            lines = content.strip().split("\n")
            print(f"\n   Found {len(lines)} lines")
            for i, line in enumerate(lines[:5]):
                print(f"   Line {i+1}: {repr(line)}")
                
    except Exception as e:
        print(f"   ✗ UTF-16 failed: {e}")
        print("\n3. Attempting to read .env with UTF-8...")
        try:
            with open(".env", "r", encoding="utf-8") as f:
                content = f.read()
                print(f"   ✓ UTF-8 successful")
        except Exception as e2:
            print(f"   ✗ UTF-8 failed: {e2}")
else:
    print("   ✗ .env file not found")

# Test 3: Check environment variables
print("\n4. Checking environment variables...")
api_key = os.getenv("GOOGLE_API_KEY", "").strip()
if api_key:
    print(f"   ✓ GOOGLE_API_KEY found")
    print(f"   Length: {len(api_key)} chars")
    print(f"   First 15 chars: {api_key[:15]}")
    print(f"   Last 5 chars: {api_key[-5:]}")
else:
    print("   ✗ GOOGLE_API_KEY not found")

print("\n" + "=" * 60)
