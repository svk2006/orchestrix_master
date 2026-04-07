# Orchestrix Backend - Local Mistral Setup Guide

## Overview
The Orchestrix backend has been configured to use a **locally hosted Mistral LLM** via Ollama instead of Gemini API. This gives you full control over the model and avoids API costs.

## Prerequisites

### 1. Install Ollama
Download and install Ollama from: https://ollama.ai

### 2. Pull the Mistral Model
Open a terminal and run:
```bash
ollama pull mistral
```

This downloads the Mistral 7B model (~4GB).

### 3. Start Ollama Server
```bash
ollama serve
```

The server will start at `http://localhost:11434` (default).

## Configuration

### Update .env File
Your `.env` file no longer needs `GOOGLE_API_KEY`. Instead, configure:

```env
# Optional - adjust these if using a different Ollama instance or model
MISTRAL_BASE_URL=http://localhost:11434
MISTRAL_MODEL=mistral
```

If you want to use a different Mistral variant:
- `mistral` - Standard 7B model (default)
- `mistral:7b` - Explicit 7B
- `mistral:8x7b` - Mixtral 8x7B (requires more VRAM)

## Running the Backend

### Terminal 1: Start Ollama
```bash
ollama serve
```

### Terminal 2: Start Backend Server
```bash
cd c:\MyProjects\orchestrix\backend
python main.py
```

You should see:
```
✓ Mistral LLM configured at http://localhost:11434 (model: mistral)
  Note: Ensure Ollama is running with: ollama run mistral
✓ Database initialized
INFO:     Started server process
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### Terminal 3: Start Frontend
```bash
cd c:\MyProjects\orchestrix\frontend
npm start
```

## Architecture

The following agents now use local Mistral:

1. **Supervisor Agent** (`main.py`)
   - Routes user queries
   - Validates research topics

2. **Analysis Agent** (`agents/analysis_agent.py`)
   - Extracts thematic insights
   - Identifies research gaps

3. **Synthesis Agent** (`agents/synthesis_agent.py`)
   - Socratic analysis
   - Contradiction detection

The **Discovery Agent** (Semantic Scholar) and **Citation Agent** (deterministic formatting) do NOT use an LLM and remain unchanged.

## Performance Notes

- **First request**: ~5-15 seconds (model warming up)
- **Subsequent requests**: ~3-8 seconds per agent
- **Memory usage**: ~4GB for Mistral 7B
- **CPU-only speed**: ~10-20 seconds per request (GPU recommended)

For faster inference, enable GPU in Ollama:
- **NVIDIA**: Automatically detected
- **AMD ROCm**: Set `OLLAMA_DEBUG=1` and environment variables
- **Apple Silicon**: Automatically accelerated

## Troubleshooting

### "Connection refused" error
```
Error: Failed to connect to http://localhost:11434
```
**Solution**: Make sure Ollama is running with `ollama serve`

### "Model not found" error
```
Error: Model 'mistral' not found
```
**Solution**: Pull the model with `ollama pull mistral`

### Out of memory
**Solution**: Try a smaller model or enable offloading in Ollama

### Slow responses
**Solution**: 
- Use GPU acceleration if available
- Reduce batch size
- Try a smaller model

## Alternative Models

If Mistral doesn't work well, try:

```bash
# Llama 2 (7B, 13B, 70B)
ollama pull llama2

# Neural Chat (faster, smaller)
ollama pull neural-chat

# Orca 2 (good for reasoning)
ollama pull orca2
```

Then update `.env`:
```env
MISTRAL_MODEL=llama2
```

## Stopping Services

To stop Ollama, press `Ctrl+C` in the Ollama terminal. The local model remains on disk.

## Benefits

✅ **No API costs** - Run locally  
✅ **No rate limits** - Use the model as much as you want  
✅ **Privacy** - All data stays on your machine  
✅ **Offline capable** - Can work without internet (after model download)  
✅ **Full control** - Choose models and parameters  

---

For more info on Ollama: https://github.com/ollama/ollama
