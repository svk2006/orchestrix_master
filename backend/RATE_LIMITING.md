# Semantic Scholar API Rate Limiting Guide

## Problem
Semantic Scholar API has rate limits (~10 requests/second for public requests). If you submit multiple queries rapidly or the API is overloaded, you'll get:

```
429 Client Error: Too Many Requests
```

## Solution: Built-in Retry Logic

The **Discovery Agent** now includes:

✅ **Exponential backoff** - Waits progressively longer between retries  
✅ **Automatic retries** - Up to 3 attempts before giving up  
✅ **Rate limit headers** - Respects `Retry-After` header from API  
✅ **User-Agent header** - Proper identification for better rate limit treatment  
✅ **Reduced payload** - Queries fewer papers (10 instead of 15) per request  

## How it Works

1. **First request fails with 429**
   ```
   Rate limited (429). Retrying in 1s... (attempt 1/3)
   ```

2. **Wait 1 second, retry**

3. **If still fails, wait 2 seconds (exponential backoff)**

4. **If still fails, wait 4 seconds (final attempt)**

5. **If all fail, show friendly error message**

## Tips to Avoid Rate Limiting

### 1. Space Out Queries
```python
# Good: Wait between requests
time.sleep(2)
submit_query("machine learning")
time.sleep(2)
submit_query("quantum computing")

# Bad: Spam requests
submit_query("machine learning")
submit_query("quantum computing")
submit_query("neural networks")
```

### 2. Use Specific Queries
```
# Good: Specific, faster to process
"LSTM attention mechanism transformer"

# Bad: Too broad, more results to process
"machine learning"
```

### 3. Reduce Batch Size (if needed)
In `main.py`, adjust the `limit` parameter:
```python
params = {
    "query": query,
    "limit": 5,  # Reduced from 10
    "fields": "title,abstract,year,citationCount"
}
```

### 4. Use Semantic Scholar API Key (Optional)
Sign up at https://www.semanticscholar.org/api for a **free API key** that gets higher rate limits:

```python
headers = {
    "User-Agent": "Orchestrix/1.0",
    "x-api-key": os.getenv("SEMANTIC_SCHOLAR_API_KEY")  # Add this to .env
}

response = requests.get(SEMANTIC_SCHOLAR_API, params=params, headers=headers)
```

Then add to `.env`:
```env
SEMANTIC_SCHOLAR_API_KEY=your_key_here
```

## Error Messages

| Message | Meaning | Solution |
|---------|---------|----------|
| `Rate limited (429). Retrying...` | API is temporarily overloaded | System will retry automatically |
| `Fetched 0 papers` | Query returned no results | Try a different query |
| `Connection timeout` | API not responding | Wait and try again |
| `after 3 retries` | All retries failed | Wait 1-2 minutes, then try again |

## Monitoring

Check the **Execution Trace** in the frontend UI for real-time status:
- ⏳ "Routing to Discovery Agent..."
- ⏳ "Rate limited (429). Retrying in 2s..."
- ✓ "Fetched 8 papers from Semantic Scholar"

## Testing Rate Limits

To test the retry logic:
```bash
# Submit multiple queries quickly
curl -X POST http://localhost:8000/api/research \
  -H "Content-Type: application/json" \
  -d '{"query":"test1"}' &
curl -X POST http://localhost:8000/api/research \
  -H "Content-Type: application/json" \
  -d '{"query":"test2"}' &
curl -X POST http://localhost:8000/api/research \
  -H "Content-Type: application/json" \
  -d '{"query":"test3"}' &
wait
```

You should see retries in the logs without errors.

## Alternative: Use a Local Mirror

For production, consider:
1. **ArXiv API** - Different source, no rate limits
2. **PubMed API** - Medical papers, stable
3. **Self-hosted search** - Elasticsearch + custom crawler
4. **Batch processing** - Cache results, avoid duplicate queries

---

**Status**: Rate limiting is now handled gracefully. Most queries will succeed on first try; occasional 429 errors will auto-retry.
