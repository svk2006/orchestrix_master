import os
from pathlib import Path
from dotenv import load_dotenv

# Test .env loading
env_file = Path(__file__).parent / '.env'
print(f"Looking for: {env_file}")
print(f"Exists: {env_file.exists()}")

# Load the .env file
success = load_dotenv(env_file)
print(f"Load success: {success}")

# Check if variables are loaded
groq_key = os.getenv("GROQ_API_KEY")
groq_model = os.getenv("GROQ_MODEL")

print(f"\nGROQ_API_KEY loaded: {bool(groq_key)}")
if groq_key:
    print(f"  Key preview: {groq_key[:20]}...{groq_key[-10:]}")
else:
    print("  ❌ NOT LOADED")

print(f"\nGROQ_MODEL loaded: {bool(groq_model)}")
if groq_model:
    print(f"  Model: {groq_model}")
else:
    print("  ❌ NOT LOADED")

# Test Groq connection
if groq_key and groq_model:
    print("\n" + "="*50)
    print("Testing Groq API connection...")
    print("="*50)
    
    try:
        from langchain_groq import ChatGroq
        from langchain_core.messages import HumanMessage
        
        llm = ChatGroq(
            model=groq_model,
            api_key=groq_key,
            temperature=0.3
        )
        
        response = llm.invoke([HumanMessage(content="Say 'hello' in one word")])
        print(f"✓ Groq API working!")
        print(f"Response: {response.content}")
        
    except Exception as e:
        print(f"✗ Groq API error: {e}")
