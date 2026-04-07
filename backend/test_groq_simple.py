#!/usr/bin/env python3
"""Quick test to verify Groq API key is working"""

import os
from pathlib import Path
from dotenv import load_dotenv

# Load .env
env_file = Path(__file__).parent / '.env'
load_dotenv(env_file)

groq_key = os.getenv("GROQ_API_KEY")
groq_model = os.getenv("GROQ_MODEL", "mixtral-8x7b-32768")

print("="*60)
print("GROQ API KEY TEST")
print("="*60)

if not groq_key:
    print("❌ ERROR: GROQ_API_KEY not found in .env")
    exit(1)

print(f"✓ API Key loaded: {groq_key[:20]}...{groq_key[-10:]}")
print(f"✓ Model: {groq_model}")
print("\nTesting Groq API connection...")
print("-"*60)

try:
    from langchain_groq import ChatGroq
    from langchain_core.messages import HumanMessage
    
    # Create LLM instance
    llm = ChatGroq(
        model=groq_model,
        api_key=groq_key,
        temperature=0.3,
        timeout=10
    )
    
    # Test with simple prompt
    print("Sending test prompt to Groq...")
    response = llm.invoke([HumanMessage(content="Say 'Groq is working!' in exactly those words")])
    
    print(f"\n✓ SUCCESS! Groq API is working!")
    print(f"Response: {response.content}")
    print("\n" + "="*60)
    print("Your Groq API key is valid and configured correctly!")
    print("="*60)
    
except Exception as e:
    print(f"\n✗ ERROR: {e}")
    print("\nTroubleshooting:")
    print("1. Make sure your Groq API key is correct")
    print("2. Visit https://console.groq.com to verify your key")
    print("3. Check that .env file exists and has GROQ_API_KEY set")
    exit(1)
