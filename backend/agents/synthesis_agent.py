"""
Synthesis & Socratic Conflict Agent: Acts as a "Socratic Sparring Partner".

Identifies:
1. Cross-cutting themes and connections
2. Contradictions between papers
3. Tensions and alternative viewpoints
4. Probing questions for deeper insights

Prepends [CONTRADICTION] flag if academic conflicts detected.
"""

import json
import os
from pathlib import Path
from typing import Dict, Any, List

from dotenv import load_dotenv
_env_file = Path(__file__).parent.parent / '.env'
load_dotenv(_env_file)

from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage


def synthesis_agent(state: Dict[str, Any]) -> Dict[str, Any]:
    """
    Synthesis Agent: Acts as Socratic Sparring Partner.
    
    Identifies contradictions and cross-cutting themes.
    Prepends [CONTRADICTION] if conflicts detected.
    
    Returns:
    - synthesis_report: Full analysis with or without [CONTRADICTION] flag
    - contradictions_detected: Boolean flag
    """
    papers = state.get("retrieved_papers", [])
    session_id = state.get("session_id", "")
    
    if not papers:
        state["synthesis_report"] = ""
        state["contradictions_detected"] = False
        return state
    
    _log_execution(session_id, "Synthesis Agent: Analyzing for contradictions and generating report...", "in_progress")
    
    try:
        # Generate synthesis and detect contradictions
        synthesis_text, contradictions_detected = _generate_socratic_synthesis(papers, session_id)
        
        state["synthesis_report"] = synthesis_text
        state["contradictions_detected"] = contradictions_detected
        
        status = "completed - CONTRADICTIONS DETECTED" if contradictions_detected else "completed"
        _log_execution(session_id, f"Synthesis Agent: Synthesis complete [{status}]", "completed")
        
    except Exception as e:
        _log_execution(session_id, f"Synthesis Agent: Error - {str(e)}", "error")
        state["synthesis_report"] = ""
        state["contradictions_detected"] = False
    
    return state


def _generate_socratic_synthesis(papers: List[Dict[str, Any]], session_id: str) -> tuple:
    """
    Generate Socratic synthesis and detect contradictions using Groq.
    
    Returns:
    - synthesis_text: Full synthesis report (may include [CONTRADICTION] flag)
    - contradictions_detected: Boolean
    """
    # Get environment variables
    groq_api_key = os.getenv("GROQ_API_KEY")
    groq_model = os.getenv("GROQ_MODEL", "llama-3.1-70b-versatile")
    
    if not groq_api_key:
        return "", False
    
    # Prepare abstracts for analysis
    abstracts = _prepare_abstracts(papers)
    
    llm = ChatGroq(
        model=groq_model,
        api_key=groq_api_key,
        temperature=0.7  # Higher temperature for creative synthesis
    )
    
    prompt = f"""You are a Socratic Sparring Partner analyzing research papers for academic integrity and intellectual rigor.

Your task:
1. Identify cross-cutting themes and conceptual connections
2. ACTIVELY SEARCH for contradictions, conflicts, or tensions between papers
3. Highlight alternative viewpoints and unresolved debates
4. Ask probing questions that reveal deeper insights
5. If you find ANY contradiction or tension, START your response with [CONTRADICTION]

Papers to analyze:
{abstracts}

Generate a 3-4 paragraph synthesis that:
- Synthesizes findings across papers
- Highlights contradictions, tensions, or conflicting viewpoints (if found)
- Identifies methodological or conceptual disagreements
- Asks critical questions that push understanding forward
- Demonstrates rigorous academic analysis"""
    
    response = llm.invoke([HumanMessage(content=prompt)])
    synthesis_text = response.content.strip()
    
    # Check for contradiction flag
    contradictions_detected = "[CONTRADICTION]" in synthesis_text
    
    return synthesis_text, contradictions_detected


def _prepare_abstracts(papers: List[Dict[str, Any]]) -> str:
    """
    Prepare paper abstracts for synthesis analysis.
    Limit to top papers by citation count for efficiency.
    """
    # Sort by citation count (proxies for importance)
    sorted_papers = sorted(
        papers,
        key=lambda p: p.get("citationCount", 0),
        reverse=True
    )[:10]
    
    abstracts_text = "\n\n".join([
        f"Paper {i+1}: {p['title']} ({p['year']})\nCitations: {p.get('citationCount', 0)}\nAbstract: {p.get('abstract', 'No abstract available')}"
        for i, p in enumerate(sorted_papers)
    ])
    
    return abstracts_text


def _detect_contradictions(synthesis_text: str) -> bool:
    """
    Advanced contradiction detection beyond simple flag checking.
    
    Looks for keywords indicating conflicting viewpoints:
    - "contradicts", "conflicts with", "contradictory"
    - "opposed to", "contrary to", "opposite view"
    - "challenges", "disputes", "disagree"
    - "tension between", "trade-off"
    """
    contradiction_keywords = [
        "contradict", "conflict", "contradictory", "opposing",
        "opposed to", "contrary", "dispute", "disagree",
        "tension", "trade-off", "alternatively", "however",
        "on the other hand", "in contrast", "diverges from",
        "challenges the", "refutes", "denies"
    ]
    
    synthesis_lower = synthesis_text.lower()
    
    for keyword in contradiction_keywords:
        if keyword in synthesis_lower:
            return True
    
    return False


def _socratic_questions(synthesis_text: str) -> List[str]:
    """
    Extract or generate Socratic questions from synthesis.
    """
    questions = []
    
    # Simple extraction: sentences ending with ?
    sentences = synthesis_text.split(".")
    for sentence in sentences:
        if sentence.strip().endswith("?"):
            questions.append(sentence.strip() + ".")
    
    return questions[:3]  # Return top 3 questions


def _identify_themes(papers: List[Dict[str, Any]]) -> List[str]:
    """
    Identify cross-cutting themes from paper titles and abstracts.
    """
    import re
    
    themes = []
    theme_counter = {}
    
    for paper in papers:
        title = paper.get("title", "").lower()
        abstract = paper.get("abstract", "").lower()
        
        # Extract potential themes (capitalized noun phrases)
        words = re.findall(r'\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*\b', paper.get("title", ""))
        for word in words:
            if len(word) > 3:
                theme_counter[word] = theme_counter.get(word, 0) + 1
    
    # Get most common themes
    themes = sorted(theme_counter.items(), key=lambda x: x[1], reverse=True)[:5]
    themes = [t[0] for t in themes]
    
    return themes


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
