from typing import Any, NotRequired, TypedDict

from sqlalchemy.orm import Session

from app.schemas.crm import LogInteractionRequest
from app.services.crm_tools import log_interaction


class CRMState(TypedDict):
    db: Session
    request: LogInteractionRequest
    result: NotRequired[dict[str, Any]]


def run_log_interaction_agent(db: Session, request: LogInteractionRequest) -> dict:
    graph = _build_graph()
    state = graph.invoke({"db": db, "request": request})
    return state.get("result") or {}


def _build_graph():
    try:
        from langgraph.graph import END, START, StateGraph
    except ImportError:
        return _FallbackGraph()

    graph = StateGraph(CRMState)
    graph.add_node("log_interaction", _log_interaction_node)
    graph.add_edge(START, "log_interaction")
    graph.add_edge("log_interaction", END)
    return graph.compile()


def _log_interaction_node(state: CRMState) -> dict[str, Any]:
    return {"result": log_interaction(state["db"], state["request"])}


class _FallbackGraph:
    def invoke(self, state: CRMState) -> CRMState:
        result = log_interaction(state["db"], state["request"])
        return {**state, "result": result}
