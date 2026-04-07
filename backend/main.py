import os
import json
import sqlite3
from datetime import datetime
from pathlib import Path
from typing import TypedDict, List, Dict, Any
from typing_extensions import NotRequired
from contextlib import asynccontextmanager

from dotenv import load_dotenv

# Load environment variables from .env file
_env_file = Path(__file__).parent / '.env'
load_dotenv(_env_file)

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, BaseMessage
from langgraph.graph import StateGraph, START, END

# Import modular agents
from agents import analysis_agent, citation_agent, synthesis_agent

# ============================================================================
# ENVIRONMENT & CONFIG
# ============================================================================

# Groq configuration will be loaded lazily at runtime
print(f"✓ Groq API configured - API key will be loaded from environment at runtime")

RESEARCH_DB_PATH = Path(__file__).parent / "orchestrix_tech_base.db"

# ============================================================================
# DATABASE SETUP
# ============================================================================

def init_db():
    """Initialize SQLite database for session management."""
    conn = sqlite3.connect("orchestrix.db")
    cursor = conn.cursor()
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            session_id TEXT PRIMARY KEY,
            user_query TEXT,
            retrieved_papers TEXT,
            analysis_data TEXT,
            citations TEXT,
            synthesis_report TEXT,
            created_at TIMESTAMP,
            updated_at TIMESTAMP
        )
    """)
    
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS execution_logs (
            log_id INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id TEXT,
            step TEXT,
            status TEXT,
            timestamp TIMESTAMP,
            FOREIGN KEY (session_id) REFERENCES sessions(session_id)
        )
    """)
    
    conn.commit()
    conn.close()

def save_session(session_id: str, state: "AgentState"):
    """Save agent state to SQLite."""
    conn = sqlite3.connect("orchestrix.db")
    cursor = conn.cursor()
    
    cursor.execute("""
        INSERT OR REPLACE INTO sessions 
        (session_id, user_query, retrieved_papers, analysis_data, citations, synthesis_report, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, (
        session_id,
        state.get("user_query", ""),
        json.dumps(state.get("retrieved_papers", [])),
        json.dumps(state.get("analysis_data", {})),
        state.get("citations", ""),
        state.get("synthesis_report", ""),
        datetime.now().isoformat()
    ))
    
    conn.commit()
    conn.close()

def log_execution(session_id: str, step: str, status: str = "in_progress"):
    """Log execution steps for the frontend trace."""
    conn = sqlite3.connect("orchestrix.db")
    cursor = conn.cursor()
    
    cursor.execute("""
        INSERT INTO execution_logs (session_id, step, status, timestamp)
        VALUES (?, ?, ?, ?)
    """, (session_id, step, status, datetime.now().isoformat()))
    
    conn.commit()
    conn.close()

def get_execution_logs(session_id: str) -> List[Dict[str, Any]]:
    """Retrieve execution logs for the frontend."""
    conn = sqlite3.connect("orchestrix.db")
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT step, status, timestamp FROM execution_logs 
        WHERE session_id = ? ORDER BY timestamp ASC
    """, (session_id,))
    
    logs = [
        {"step": row[0], "status": row[1], "timestamp": row[2]}
        for row in cursor.fetchall()
    ]
    
    conn.close()
    return logs

# ============================================================================
# AGENT STATE - TypedDict
# ============================================================================

class AgentState(TypedDict):
    """State management for the multi-agent orchestration."""
    user_query: str
    sub_queries: NotRequired[List[str]]
    retrieved_papers: List[Dict[str, Any]]
    analysis_data: Dict[str, Any]
    roadmap: NotRequired[Dict[str, Any]]
    citations: str
    synthesis_report: str
    contradictions_detected: NotRequired[bool]
    session_id: NotRequired[str]
    execution_log: NotRequired[List[str]]

# ============================================================================
# AGENT 1: DISCOVERY - Semantic Scholar
# ============================================================================

def _parse_authors(authors_raw: str) -> List[Dict[str, Any]]:
    """
    Parse the raw authors string from arXiv metadata into a list of
    dicts matching the Semantic Scholar format: [{"name": "..."}].
    arXiv stores authors as: "LastName, FirstName and LastName, FirstName ..."
    """
    if not authors_raw:
        return []
    # Split on " and " (case-insensitive)
    parts = [p.strip() for p in authors_raw.replace(" And ", " and ").split(" and ") if p.strip()]
    return [{"name": p} for p in parts[:10]]


def _search_local_db(query: str, limit: int = 10) -> List[Dict[str, Any]]:
    """
    Full-text keyword search against the local orchestrix_tech_base.db.
    Scores results by how many query terms appear in title+abstract.
    Returns papers normalized to the same shape as the old Semantic Scholar
    response: title, abstract, year, citationCount, authors.
    """
    if not RESEARCH_DB_PATH.exists():
        return []

    # Split query into meaningful tokens (ignore very short words)
    tokens = [t.strip().lower() for t in query.split() if len(t.strip()) > 2]
    if not tokens:
        tokens = [query.lower()]

    conn = sqlite3.connect(str(RESEARCH_DB_PATH))
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    try:
        # Build a WHERE clause that matches any token in title OR abstract
        # We fetch more candidates than needed so we can score/rank them.
        fetch_limit = limit * 20
        conditions = " OR ".join(
            ["(LOWER(title) LIKE ? OR LOWER(abstract) LIKE ?)" for _ in tokens]
        )
        params = []
        for t in tokens:
            params += [f"%{t}%", f"%{t}%"]
        params.append(fetch_limit)

        cursor.execute(
            f"SELECT id, title, abstract, authors, categories, update_date "
            f"FROM papers WHERE {conditions} LIMIT ?",
            params
        )
        rows = cursor.fetchall()
    finally:
        conn.close()

    # Score each row by the number of query tokens matched in title+abstract
    def _score(row) -> int:
        combined = ((row["title"] or "") + " " + (row["abstract"] or "")).lower()
        return sum(1 for t in tokens if t in combined)

    rows_sorted = sorted(rows, key=_score, reverse=True)[:limit]

    papers = []
    for row in rows_sorted:
        # Extract 4-digit year from update_date (format: YYYY-MM-DD)
        update_date = row["update_date"] or ""
        try:
            year = int(update_date[:4])
        except (ValueError, IndexError):
            year = 0

        papers.append({
            "title": (row["title"] or "Unknown").strip(),
            "abstract": (row["abstract"] or "").strip(),
            "year": year,
            "citationCount": 0,          # not stored in local DB
            "authors": _parse_authors(row["authors"] or ""),
            "categories": row["categories"] or "",
            "paperId": row["id"] or "",
        })

    return papers


# ============================================================================
# AGENT 1.5: QUERY EXPANSION - Grok API
# ============================================================================

def query_expansion_agent(state: AgentState) -> AgentState:
    """
    Query Expansion Agent: Calls the Grok/Groq API to generate 2 related
    sub-queries for the user's original query. Runs before Discovery.
    """
    query = state.get("user_query", "")
    session_id = state.get("session_id", "")

    if not query:
        state["sub_queries"] = []
        return state

    log_execution(
        session_id,
        f"Query Expansion: Original query → \"{query[:80]}..\" " if len(query) > 80 else f"Query Expansion: Original query → \"{query}\"",
        "in_progress"
    )

    groq_api_key = os.getenv("GROQ_API_KEY")
    groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

    try:
        if not groq_api_key:
            raise ValueError("GROQ_API_KEY not set")

        llm = ChatGroq(
            model=groq_model,
            api_key=groq_api_key,
            temperature=0.7
        )

        prompt = f"""You are a research query expansion assistant.

Given the user's research query: "{query}"

Generate exactly 2 semantically related sub-queries that will help retrieve
a broader set of relevant research papers. The sub-queries should explore
complementary angles — methodological variants, application domains, or
closely related concepts.

Respond ONLY with a raw JSON array of exactly 2 strings. No markdown, no
explanation, no code fences. Example format:
["sub-query one", "sub-query two"]"""

        response = llm.invoke([HumanMessage(content=prompt)])
        response_text = response.content.strip()

        # Strip markdown code fences if present
        if response_text.startswith("```"):
            lines = response_text.split("\n")
            response_text = "\n".join(
                l for l in lines
                if not l.strip().startswith("```")
            ).strip()

        sub_queries: List[str] = json.loads(response_text)
        if not isinstance(sub_queries, list):
            raise ValueError("LLM did not return a list")
        sub_queries = [str(q).strip() for q in sub_queries[:2]]

        state["sub_queries"] = sub_queries

        log_execution(
            session_id,
            f"Query Expansion: Sub-query 1 → \"{sub_queries[0]}\"",
            "completed"
        )
        log_execution(
            session_id,
            f"Query Expansion: Sub-query 2 → \"{sub_queries[1]}\"",
            "completed"
        )

    except Exception as e:
        print(f"Query Expansion Agent error: {e}")
        # Fallback: empty sub-queries — discovery still works with the main query
        state["sub_queries"] = []
        log_execution(
            session_id,
            f"Query Expansion: Fallback — could not expand query ({str(e)[:60]})",
            "completed"
        )

    return state


# ============================================================================
# AGENT 2: DISCOVERY - Local arXiv DB with Query Expansion
# ============================================================================

def discovery_agent(state: AgentState) -> AgentState:
    """
    Discovery Agent: Searches the local orchestrix_tech_base.db research
    papers database for the original query AND any expanded sub-queries.
    Merges, deduplicates, and re-ranks (citationCount desc, year desc).
    Keeps top 5 papers.
    """
    query = state.get("user_query", "")
    sub_queries: List[str] = state.get("sub_queries") or []
    session_id = state.get("session_id", "")

    if not query:
        return state

    all_queries = [query] + sub_queries
    log_execution(
        session_id,
        f"Discovery Agent: Searching for {len(all_queries)} queries (original + {len(sub_queries)} sub-queries)...",
        "in_progress"
    )

    try:
        # Search local DB for every query
        raw_results: List[Dict[str, Any]] = []
        for q in all_queries:
            papers = _search_local_db(q, limit=10)
            raw_results.extend(papers)

        # Deduplicate by paperId, falling back to normalised title
        seen: set = set()
        deduplicated: List[Dict[str, Any]] = []
        for paper in raw_results:
            key = paper.get("paperId") or paper.get("title", "").lower().strip()
            if key and key not in seen:
                seen.add(key)
                deduplicated.append(paper)

        log_execution(
            session_id,
            f"Discovery Agent: Merged {len(raw_results)} raw results → {len(deduplicated)} unique papers after deduplication",
            "completed"
        )

        # Re-rank: citationCount desc, then year desc — keep top 5
        ranked = sorted(
            deduplicated,
            key=lambda p: (p.get("citationCount", 0), p.get("year", 0)),
            reverse=True
        )[:5]

        state["retrieved_papers"] = ranked
        log_execution(
            session_id,
            f"Discovery Agent: Final set — top {len(ranked)} papers after smart re-ranking",
            "completed"
        )

    except Exception as e:
        log_execution(session_id, f"Discovery Agent: Error - {str(e)}", "error")
        state["retrieved_papers"] = []

    return state

# ============================================================================
# AGENT 2: ANALYSIS - Gemini LLM
# ============================================================================

# Imported from agents.analysis_agent
# Uses Gemini to extract structured insights: papers_per_year, top_keywords

# ============================================================================
# AGENT 3: ROADMAP - Adaptive Research Roadmap Generator
# ============================================================================

def roadmap_agent(state: AgentState) -> AgentState:
    """
    Roadmap Agent: Receives structured trend data directly from Analysis Agent
    (strict data contract enforced by LangGraph edge: analysis -> roadmap).
    Calls the Grok API to generate an adaptive research roadmap with three keys:
      - foundational_papers  (what to read first by citation/year)
      - gap_areas            (unanswered research questions)
      - next_queries         (3-5 recommended follow-up searches)
    """
    session_id = state.get("session_id", "")
    user_query = state.get("user_query", "")
    papers = state.get("retrieved_papers", [])
    analysis_data = state.get("analysis_data", {})

    # ── MANDATORY TRACE LOG (evaluator requirement) ──────────────────────────
    print("Received structured trend data from Analysis Agent")
    log_execution(
        session_id,
        "Roadmap Agent: Received structured trend data from Analysis Agent",
        "in_progress"
    )

    groq_api_key = os.getenv("GROQ_API_KEY")
    groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

    # Build a compact papers summary for the prompt
    papers_summary = "\n".join([
        f"- {p.get('title', 'Unknown')} ({p.get('year', 'n/a')}) "
        f"[citations: {p.get('citationCount', 0)}] — {p.get('abstract', '')[:120]}"
        for p in papers[:8]
    ])
    trends_summary = json.dumps({
        "top_keywords": analysis_data.get("top_keywords", []),
        "emerging_trends": analysis_data.get("emerging_trends", []),
        "research_gaps": analysis_data.get("research_gaps", []),
        "thematic_summary": analysis_data.get("thematic_summary", ""),
        "papers_per_year": analysis_data.get("papers_per_year", {}),
    }, indent=2)

    empty_roadmap: Dict[str, Any] = {
        "foundational_papers": [],
        "gap_areas": [],
        "next_queries": []
    }

    try:
        if not groq_api_key:
            raise ValueError("GROQ_API_KEY not set")

        llm = ChatGroq(
            model=groq_model,
            api_key=groq_api_key,
            temperature=0.4
        )

        prompt = f"""You are an expert research strategist for the Orchestrix platform.

The user's research goal: "{user_query}"

Papers retrieved (ordered by relevance):
{papers_summary}

Structured trend data from the Analysis Agent:
{trends_summary}

Using ALL the above context, generate a precise Adaptive Research Roadmap.
Respond ONLY with a raw JSON object (no markdown, no extra text) with EXACTLY these three keys:

{{
  "foundational_papers": [
    "Title of paper the user should read FIRST (highest citations and/or earliest influential work)",
    "Second most foundational paper"
  ],
  "gap_areas": [
    "A specific research question that appears UNANSWERED across the collected papers",
    "Another gap or open problem identified",
    "A third gap if apparent"
  ],
  "next_queries": [
    "Specific follow-up search query 1",
    "Specific follow-up search query 2",
    "Specific follow-up search query 3",
    "Specific follow-up search query 4"
  ]
}}

Ensure next_queries are actionable (3 to 5 items), gap_areas are specific open problems
(not vague), and foundational_papers are real titles from the paper list above."""

        response = llm.invoke([HumanMessage(content=prompt)])
        response_text = response.content.strip()

        # Strip markdown fences if present
        if response_text.startswith("```"):
            lines = response_text.split("\n")
            response_text = "\n".join(
                l for l in lines if not l.strip().startswith("```")
            ).strip()

        roadmap: Dict[str, Any] = json.loads(response_text)

        # Validate / sanitize keys
        for key in ("foundational_papers", "gap_areas", "next_queries"):
            if key not in roadmap or not isinstance(roadmap[key], list):
                roadmap[key] = []
        # Clamp next_queries to 3-5
        roadmap["next_queries"] = roadmap["next_queries"][:5]

        state["roadmap"] = roadmap
        log_execution(
            session_id,
            f"Roadmap Agent: Generated roadmap — "
            f"{len(roadmap['foundational_papers'])} foundational papers, "
            f"{len(roadmap['gap_areas'])} gap areas, "
            f"{len(roadmap['next_queries'])} next queries",
            "completed"
        )

    except Exception as e:
        print(f"Roadmap Agent error: {e}")
        state["roadmap"] = empty_roadmap
        log_execution(
            session_id,
            f"Roadmap Agent: Fallback — {str(e)[:80]}",
            "completed"
        )

    return state


# ============================================================================
# AGENT 4: CITATION - PyBTeX APA Formatting
# ============================================================================

# Imported from agents.citation_agent
# Deterministic APA formatting without LLM hallucinations

# ============================================================================
# AGENT 5: SYNTHESIS & SOCRATIC CONFLICT
# ============================================================================

# Imported from agents.synthesis_agent
# Socratic sparring partner that identifies contradictions

# ============================================================================
# SUPERVISOR AGENT - Router
# ============================================================================

def supervisor_agent(state: AgentState) -> AgentState:
    """
    Supervisor Agent: Uses Groq to evaluate user query and determine flow.
    Routes through Discovery -> Analysis -> Citation -> Synthesis.
    """
    query = state.get("user_query", "")
    session_id = state.get("session_id", "")
    
    if not query:
        raise ValueError("user_query must be provided in state")
    
    log_execution(session_id, "Supervisor: Routing query to specialized agents...", "in_progress")
    
    # Get environment variables
    groq_api_key = os.getenv("GROQ_API_KEY")
    groq_model = os.getenv("GROQ_MODEL", "llama-3.1-70b-versatile")
    
    # Debug logging
    print(f"DEBUG: GROQ_API_KEY exists: {bool(groq_api_key)}")
    print(f"DEBUG: GROQ_MODEL = {groq_model}")
    
    if not groq_api_key:
        log_execution(session_id, "Supervisor: Error - GROQ_API_KEY not set", "error")
        raise ValueError("GROQ_API_KEY environment variable is not set")
    
    try:
        llm = ChatGroq(
            model=groq_model,
            api_key=groq_api_key,
            temperature=0.3
        )
        
        prompt = f"""You are the Supervisor Agent for a research intelligence platform.
The user is asking: "{query}"

Determine:
1. Is this a valid research query? (Yes/No)
2. What research area best describes this query?
3. Should we proceed with: discovery -> analysis -> citation -> synthesis?

Respond with JSON:
{{
  "valid": true/false,
  "category": "...",
  "proceed": true/false,
  "reasoning": "..."
}}"""
        
        response = llm.invoke([HumanMessage(content=prompt)])
        response_text = response.content.strip()
        
        # Parse supervisor decision
        if response_text.startswith("```"):
            response_text = response_text.split("```")[1]
            if response_text.startswith("json"):
                response_text = response_text[4:]
            response_text = response_text.strip()
        
        decision = json.loads(response_text)
        
        if not decision.get("valid", False):
            log_execution(session_id, "Supervisor: Rejected invalid query", "error")
            raise ValueError(f"Invalid research query: {decision.get('reasoning', '')}")
        
        log_execution(session_id, f"Supervisor: Approved ({decision.get('category', 'general')})", "completed")
        
    except json.JSONDecodeError:
        # If parsing fails, proceed anyway
        log_execution(session_id, "Supervisor: Validation (fallback mode)", "completed")
    except Exception as e:
        log_execution(session_id, f"Supervisor: Error - {str(e)}", "error")
        raise
    
    return state

# ============================================================================
# LANGGRAPH WORKFLOW COMPILATION
# ============================================================================

def build_agent_graph():
    """
    Build the LangGraph State Graph for multi-agent orchestration.
    Flow: START -> Supervisor -> Query Expansion -> Discovery
          -> Analysis -> Roadmap -> Citation -> Synthesis -> END

    STRICT DATA CONTRACT: analysis -> roadmap edge ensures the Roadmap Agent
    always receives fully structured trend data from the Analysis Agent.
    """
    workflow = StateGraph(AgentState)

    # Add nodes
    workflow.add_node("supervisor", supervisor_agent)
    workflow.add_node("query_expansion", query_expansion_agent)
    workflow.add_node("discovery", discovery_agent)
    workflow.add_node("analysis", analysis_agent)
    workflow.add_node("roadmap", roadmap_agent)       # STRICT: receives analysis output
    workflow.add_node("citation", citation_agent)
    workflow.add_node("synthesis", synthesis_agent)

    # Define edges
    workflow.add_edge(START, "supervisor")
    workflow.add_edge("supervisor", "query_expansion")
    workflow.add_edge("query_expansion", "discovery")
    workflow.add_edge("discovery", "analysis")
    workflow.add_edge("analysis", "roadmap")          # STRICT DATA CONTRACT EDGE
    workflow.add_edge("roadmap", "citation")
    workflow.add_edge("citation", "synthesis")
    workflow.add_edge("synthesis", END)

    # Compile the graph
    return workflow.compile()

# ============================================================================
# FASTAPI LIFESPAN EVENTS
# ============================================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("🚀 Initializing database...")
    init_db()
    print("✓ Database initialized")
    yield
    # Shutdown
    print("🛑 Shutting down...")

# ============================================================================
# FASTAPI APPLICATION
# ============================================================================

app = FastAPI(
    title="Orchestrix",
    description="Multi-Agent Research Intelligence Platform",
    lifespan=lifespan
)

# CORS middleware for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001", "http://localhost:8080", "http://127.0.0.1:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================================
# REQUEST/RESPONSE MODELS
# ============================================================================

class ResearchRequest(BaseModel):
    query: str

class ResearchResponse(BaseModel):
    session_id: str
    synthesis_report: str
    citations: str
    analysis_data: Dict[str, Any]
    roadmap: Dict[str, Any]
    contradictions_detected: bool
    execution_log: List[Dict[str, Any]]

class SessionResponse(BaseModel):
    session_id: str
    user_query: str
    synthesis_report: str
    citations: str
    analysis_data: Dict[str, Any]
    execution_log: List[Dict[str, Any]]

# ============================================================================
# API ENDPOINTS
# ============================================================================

@app.post("/api/research", response_model=ResearchResponse)
async def start_research(request: ResearchRequest):
    """
    Main endpoint: Accepts a research query and orchestrates the multi-agent pipeline.
    Returns synthesis, citations, analysis data, and execution logs.
    """
    import uuid
    
    query = request.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query cannot be empty")
    
    session_id = str(uuid.uuid4())
    
    # Initialize state
    initial_state: AgentState = {
        "user_query": query,
        "sub_queries": [],
        "retrieved_papers": [],
        "analysis_data": {},
        "roadmap": {},
        "citations": "",
        "synthesis_report": "",
        "session_id": session_id,
        "execution_log": []
    }
    
    try:
        # Build and run the graph
        graph = build_agent_graph()
        final_state = graph.invoke(initial_state)
        
        # Save to database
        save_session(session_id, final_state)
        
        # Retrieve execution logs
        execution_logs = get_execution_logs(session_id)
        
        return ResearchResponse(
            session_id=session_id,
            synthesis_report=final_state.get("synthesis_report", ""),
            citations=final_state.get("citations", ""),
            analysis_data=final_state.get("analysis_data", {}),
            roadmap=final_state.get("roadmap") or {},
            contradictions_detected=final_state.get("contradictions_detected", False),
            execution_log=execution_logs
        )
    
    except Exception as e:
        log_execution(session_id, f"Research pipeline failed: {str(e)}", "error")
        raise HTTPException(status_code=500, detail=f"Research pipeline error: {str(e)}")

@app.get("/api/sessions/{session_id}", response_model=SessionResponse)
async def get_session(session_id: str):
    """
    Retrieve a previous research session by ID.
    """
    conn = sqlite3.connect("orchestrix.db")
    cursor = conn.cursor()
    
    cursor.execute("""
        SELECT user_query, retrieved_papers, analysis_data, citations, synthesis_report
        FROM sessions WHERE session_id = ?
    """, (session_id,))
    
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        raise HTTPException(status_code=404, detail="Session not found")
    
    user_query, papers_json, analysis_json, citations, synthesis = row
    
    execution_logs = get_execution_logs(session_id)
    
    return SessionResponse(
        session_id=session_id,
        user_query=user_query,
        synthesis_report=synthesis or "",
        citations=citations or "",
        analysis_data=json.loads(analysis_json) if analysis_json else {},
        execution_log=execution_logs
    )

@app.get("/api/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "ok", "service": "Orchestrix Backend"}

# ============================================================================
# MAIN
# ============================================================================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
