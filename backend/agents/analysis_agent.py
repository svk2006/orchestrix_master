"""
Analysis Agent: Extracts structured insights from papers using Groq LLM.

Processes retrieved papers to identify:
- Papers published per year (temporal trends)
- Top keywords and themes (semantic patterns)
- Citation frequency analysis (influence metrics)

Returns raw JSON with strict schema for downstream consumers.
"""

import json
import os
from pathlib import Path
from collections import defaultdict
from typing import Dict, Any, List

from dotenv import load_dotenv
_env_file = Path(__file__).parent.parent / '.env'
load_dotenv(_env_file)

from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage


def analysis_agent(state: Dict[str, Any]) -> Dict[str, Any]:
    """
    Analysis Agent: Uses OpenAI to extract structured insights.
    
    Processes papers and returns JSON with:
    {
        "papers_per_year": {"2020": 5, "2021": 8, ...},
        "top_keywords": ["keyword1", "keyword2", ...],
        "citation_trends": {"high_impact": [...], "emerging": [...]},
        "thematic_summary": "..."
    }
    """
    papers = state.get("retrieved_papers", [])
    session_id = state.get("session_id", "")
    
    if not papers:
        state["analysis_data"] = {
            "papers_per_year": {},
            "top_keywords": [],
            "citation_trends": {"high_impact": [], "emerging": []},
            "thematic_summary": ""
        }
        return state
    
    _log_execution(session_id, "Analysis Agent: Extracting trends, methods, and citation networks...", "in_progress")
    
    try:
        # Step 1: Local statistical analysis
        analysis_data = _compute_local_statistics(papers)
        
        # Step 2: Use OpenAI for semantic extraction
        openai_insights = _extract_openai_insights(papers, session_id)
        
        # Step 3: Merge results
        analysis_data.update(openai_insights)
        
        state["analysis_data"] = analysis_data
        _log_execution(session_id, "Analysis Agent: Analysis complete - trends and patterns extracted", "completed")
        
    except Exception as e:
        _log_execution(session_id, f"Analysis Agent: Error - {str(e)}", "error")
        state["analysis_data"] = {
            "papers_per_year": {},
            "top_keywords": [],
            "citation_trends": {"high_impact": [], "emerging": []},
            "thematic_summary": ""
        }
    
    return state


def _compute_local_statistics(papers: List[Dict[str, Any]]) -> Dict[str, Any]:
    """
    Compute statistical analysis without LLM.
    Fast, deterministic, and reliable.
    """
    papers_by_year = defaultdict(int)
    keywords_frequency = defaultdict(int)
    citation_counts = []
    
    for paper in papers:
        year = paper.get("year", 0)
        citation_count = paper.get("citationCount", 0)
        
        if year > 0:
            papers_by_year[str(year)] += 1
        
        citation_counts.append(citation_count)
        
        # Extract keywords from title (simple tokenization)
        title = paper.get("title", "").lower()
        words = [w.strip() for w in title.split() if len(w) > 3]
        for word in words:
            if word not in ["abstract", "paper", "study", "analysis"]:
                keywords_frequency[word] += 1
    
    # Sort and get top keywords
    top_keywords = sorted(
        keywords_frequency.items(),
        key=lambda x: x[1],
        reverse=True
    )[:10]
    top_keywords = [kw[0] for kw in top_keywords]
    
    # Identify high-impact papers (top 20% by citations)
    if citation_counts:
        threshold = sorted(citation_counts, reverse=True)[max(1, len(citation_counts) // 5)]
        high_impact = [
            p["title"] for p in papers
            if p.get("citationCount", 0) >= threshold
        ][:5]
    else:
        high_impact = []
    
    return {
        "papers_per_year": dict(papers_by_year),
        "top_keywords": top_keywords,
        "citation_trends": {
            "high_impact": high_impact,
            "emerging": [p["title"] for p in papers[-3:] if p.get("year")][:3]
        },
        "thematic_summary": ""
    }


def _extract_openai_insights(papers: List[Dict[str, Any]], session_id: str) -> Dict[str, Any]:
    """
    Use Groq to extract thematic insights and deeper semantic patterns.
    """
    try:
        # Get environment variables
        groq_api_key = os.getenv("GROQ_API_KEY")
        groq_model = os.getenv("GROQ_MODEL", "llama-3.1-70b-versatile")
        
        if not groq_api_key:
            return {"thematic_summary": "Analysis unavailable", "emerging_trends": [], "research_gaps": []}
        
        # Prepare paper summaries
        papers_text = "\n".join([
            f"- {p['title']} ({p['year']}): {p.get('abstract', '')[:150]}"
            for p in papers[:12]
        ])
        
        llm = ChatGroq(
            model=groq_model,
            api_key=groq_api_key,
            temperature=0.2
        )
        
        prompt = f"""Analyze these research papers and extract thematic insights. Return ONLY a valid JSON object (no markdown, no extra text).

Papers:
{papers_text}

Return JSON with this exact structure:
{{
  "thematic_summary": "2-3 sentence summary of the main research themes and connections across papers",
  "emerging_trends": ["trend1", "trend2", "trend3"],
  "research_gaps": ["gap1", "gap2"]
}}

Only return the JSON object, nothing else."""
        
        response = llm.invoke([HumanMessage(content=prompt)])
        response_text = response.content.strip()
        
        # Clean markdown wrappers if present
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
            response_text = response_text.strip()
        
        insights = json.loads(response_text)
        
        return {
            "thematic_summary": insights.get("thematic_summary", ""),
            "emerging_trends": insights.get("emerging_trends", []),
            "research_gaps": insights.get("research_gaps", [])
        }
        
    except Exception as e:
        # Graceful fallback if OpenAI call fails
        return {
            "thematic_summary": "Analysis unavailable",
            "emerging_trends": [],
            "research_gaps": []
        }


def _log_execution(session_id: str, step: str, status: str):
    """Log execution step to database."""
    if not session_id:
        return
    
    try:
        import sqlite3
        from datetime import datetime
        
        conn = sqlite3.connect("orchestrix.db")
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO execution_logs (session_id, step, status, timestamp)
            VALUES (?, ?, ?, ?)
        """, (session_id, step, status, datetime.now().isoformat()))
        conn.commit()
        conn.close()
    except Exception:
        pass  # Silently fail if logging not available
