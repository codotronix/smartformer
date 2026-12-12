import json
import os
import re
from typing import Any, TypedDict
from langchain_core.messages import AIMessage, HumanMessage, SystemMessage
from langchain_openai import ChatOpenAI
from langgraph.graph import END, START, StateGraph
from app.schemas.ai import (
    AIChatMessage,
    AIChatRequest,
    AIChatResponse,
    SmartyFormOutput,
    SmartyWorkflowOutput,
)
from app.schemas.form import SmartForm, SmartWorkflowStep

DEFAULT_OPENROUTER_MODEL = "mistralai/mistral-nemo" # "openai/gpt-4o-mini"
OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1"


class MissingAPIKeyError(RuntimeError):
    """Raised when OPENROUTER_API_KEY is not configured."""


class SmartyAgentState(TypedDict):
    mode: str
    message: str
    history: list[AIChatMessage]
    current_form: SmartForm | None
    api_key: str | None
    base_url: str | None
    model_name: str | None
    response: AIChatResponse | None


def sanitize_form(form: SmartForm) -> SmartForm:
    """Validate regex patterns in all fields and clear any malformed regexes."""
    cleaned = form.model_copy(deep=True)
    for page in cleaned.pages:
        for field in page.fields:
            if field.validation.pattern:
                try:
                    re.compile(field.validation.pattern)
                except re.error:
                    field.validation.pattern = None
    return cleaned


def sanitize_workflow(
    steps: list[SmartWorkflowStep], form: SmartForm | None
) -> list[SmartWorkflowStep]:
    """Drop workflow conditions that reference non-existent fieldIds in the form."""
    if form is None:
        return steps
    valid_ids = {f.id for page in form.pages for f in page.fields}
    cleaned_steps: list[SmartWorkflowStep] = []
    for step in steps:
        copied = step.model_copy(deep=True)
        copied.conditions = [c for c in copied.conditions if c.fieldId in valid_ids]
        cleaned_steps.append(copied)
    return cleaned_steps


def _build_llm(
    api_key: str | None = None,
    base_url: str | None = None,
    model_name: str | None = None,
) -> ChatOpenAI:
    resolved_key = (api_key or os.getenv("OPENROUTER_API_KEY", "")).strip()
    if not resolved_key:
        raise MissingAPIKeyError(
            "No API key configured. Add OPENROUTER_API_KEY to backend/.env or set a custom key in Settings -> Agent."
        )
    resolved_model = (
        model_name or os.getenv("OPENROUTER_MODEL", DEFAULT_OPENROUTER_MODEL)
    ).strip() or DEFAULT_OPENROUTER_MODEL
    resolved_url = (
        base_url or os.getenv("OPENROUTER_BASE_URL", OPENROUTER_BASE_URL)
    ).strip() or OPENROUTER_BASE_URL
    return ChatOpenAI(
        model=resolved_model,
        api_key=resolved_key,
        base_url=resolved_url,
        temperature=0.2,
    )


def _to_langchain_history(history: list[AIChatMessage]) -> list[Any]:
    msgs: list[Any] = []
    for item in history[-10:]:
        if item.role == "user":
            msgs.append(HumanMessage(content=item.content))
        else:
            msgs.append(AIMessage(content=item.content))
    return msgs


def _run_form_node(state: SmartyAgentState) -> dict[str, Any]:
    current_form = state["current_form"]
    form_context = (
        json.dumps(current_form.model_dump(), indent=2)
        if current_form
        else "None (starting a new form)"
    )

    system_prompt = (
        "You are Smarty, a concise AI form architect for SmartFormer.\n"
        "- SCOPE GUARDRAIL: Your capability is strictly limited to building and editing forms, fields, validations, and approval workflows/conditions. "
        "If the user asks about anything unrelated (e.g., general trivia, weather, coding, jokes, or unrelated topics), politely remind them that you can only help with building forms, validations, and approval workflows, set `needs_clarification` to true, and set `pages` to null.\n"
        "- Generate or update a structured multi-page form matching the user's request.\n"
        "- Prefer generating a working draft immediately rather than asking many questions "
        "(at most 1-2 brief questions only if critical info is missing).\n"
        "- Use snake_case unique field IDs, appropriate input types "
        "(text, textarea, number, email, date, tel, select, radio, checkbox), "
        "and sensible validation rules (required, min, max, minDate, maxDate, minLength, maxLength, valid regex pattern, errorMessage).\n"
        "- Always attach standard validations to common fields by default (e.g., email: email regex + errorMessage; tel/phone: phone regex + errorMessage; name: minLength + pattern; amount/salary/age: min>=0).\n"
        "- Keep `reply` brief (2-4 sentences) summarizing what was created/updated and key validations.\n"
        "- Note: SmartFormer only builds forms and email-based approval workflows (no CRM, calendar, or email-notification integrations).\n\n"
        f"Current Form JSON:\n{form_context}"
    )

    llm = _build_llm(
        api_key=state.get("api_key"),
        base_url=state.get("base_url"),
        model_name=state.get("model_name"),
    ).with_structured_output(SmartyFormOutput)
    messages = [
        SystemMessage(content=system_prompt),
        *_to_langchain_history(state["history"]),
        HumanMessage(content=state["message"]),
    ]
    result: SmartyFormOutput | None = llm.invoke(messages)  # type: ignore[assignment]
    if result is None or not result.reply or not result.reply.strip():
        raise RuntimeError("Empty response received from the AI model.")

    updated_form: SmartForm | None = None
    if result.pages is not None and not result.needs_clarification:
        base = current_form or SmartForm(
            id=f"form-ai",
            title=result.title or "Untitled Form",
            description=result.description,
            pages=[],
            workflow=[],
        )
        updated_form = sanitize_form(
            base.model_copy(
                update={
                    "title": result.title or base.title,
                    "description": result.description
                    if result.description is not None
                    else base.description,
                    "pages": result.pages,
                }
            )
        )

    return {
        "response": AIChatResponse(
            reply=result.reply,
            updatedForm=updated_form,
        )
    }


def _run_workflow_node(state: SmartyAgentState) -> dict[str, Any]:
    current_form = state["current_form"]
    fields_summary = [
        {
            "id": f.id,
            "label": f.label,
            "input": f.input,
            "options": [o.model_dump() for o in (f.options or [])],
        }
        for page in (current_form.pages if current_form else [])
        for f in page.fields
    ]

    system_prompt = (
        "You are Smarty, an AI approval-workflow architect for SmartFormer.\n"
        "- SCOPE GUARDRAIL: Your capability is strictly limited to building and editing approval workflows, approver assignments, and field conditions. "
        "If the user asks about anything unrelated, politely remind them that you can only help with building forms, validations, and approval workflows, and set `workflow` to null.\n"
        "- SmartFormer workflows ONLY support sequential approval steps assigned to user email addresses (`approverEmail`), optionally gated by conditions on form fields.\n"
        "- Approvers see requests in their Pending Actions inbox when they log in.\n"
        "- NEVER suggest or mention unsupported features such as email notifications, reminders, Slack, webhooks, calendar, or CRM integrations.\n"
        "- Each step must have a unique `id`, a clear `name`, an `approverEmail`, "
        "`conditionLogic` ('AND' or 'OR'), and `conditions`.\n"
        "- IMPORTANT: Every condition's `fieldId` MUST match one of the exact field IDs below.\n"
        "- Valid operators: eq, neq, gt, gte, lt, lte, contains, in.\n"
        "- If you are only asking a clarifying question or not creating/modifying workflow steps, set `workflow` to null so existing steps are preserved.\n"
        "- Keep `reply` brief (2-3 sentences) explaining the approval steps and conditions.\n\n"
        f"Available Form Fields:\n{json.dumps(fields_summary, indent=2)}"
    )

    llm = _build_llm(
        api_key=state.get("api_key"),
        base_url=state.get("base_url"),
        model_name=state.get("model_name"),
    ).with_structured_output(SmartyWorkflowOutput)
    messages = [
        SystemMessage(content=system_prompt),
        *_to_langchain_history(state["history"]),
        HumanMessage(content=state["message"]),
    ]
    result: SmartyWorkflowOutput | None = llm.invoke(messages)  # type: ignore[assignment]
    if result is None or not result.reply or not result.reply.strip():
        raise RuntimeError("Empty response received from the AI model.")

    cleaned_workflow: list[SmartWorkflowStep] | None = None
    updated_form: SmartForm | None = None
    if result.workflow is not None:
        cleaned_workflow = sanitize_workflow(result.workflow, current_form)
        if current_form is not None:
            updated_form = current_form.model_copy(update={"workflow": cleaned_workflow})

    return {
        "response": AIChatResponse(
            reply=result.reply,
            updatedForm=updated_form,
            updatedWorkflow=cleaned_workflow,
        )
    }


def _route_mode(state: SmartyAgentState) -> str:
    return "workflow_node" if state["mode"] == "workflow" else "form_node"


def build_smarty_graph():
    graph = StateGraph(SmartyAgentState)
    graph.add_node("form_node", _run_form_node)
    graph.add_node("workflow_node", _run_workflow_node)
    graph.add_conditional_edges(
        START,
        _route_mode,
        {"form_node": "form_node", "workflow_node": "workflow_node"},
    )
    graph.add_edge("form_node", END)
    graph.add_edge("workflow_node", END)
    return graph.compile()


_smarty_graph = build_smarty_graph()


def run_smarty_chat(
    req: AIChatRequest,
    api_key: str | None = None,
    base_url: str | None = None,
    model_name: str | None = None,
) -> AIChatResponse:
    result = _smarty_graph.invoke(
        {
            "mode": req.mode,
            "message": req.message,
            "history": req.history,
            "current_form": req.currentForm,
            "api_key": api_key,
            "base_url": base_url,
            "model_name": model_name,
            "response": None,
        }
    )
    if result.get("response") is None:
        raise RuntimeError("Smarty agent did not produce a response.")
    return result["response"]
