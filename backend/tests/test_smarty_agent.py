from unittest.mock import MagicMock, patch
from fastapi.testclient import TestClient
from app.main import app
from app.schemas.ai import AIChatRequest, SmartyFormOutput, SmartyWorkflowOutput
from app.schemas.form import (
    FieldValidation,
    SmartForm,
    SmartFormField,
    SmartFormPage,
    SmartWorkflowStep,
    WorkflowCondition,
)
from app.services.smarty_agent import run_smarty_chat, sanitize_form, sanitize_workflow
from tests.test_api import _get_token


def test_sanitize_form_clears_invalid_regex():
    form = SmartForm(
        id="f-1",
        title="Regex Test",
        pages=[
            SmartFormPage(
                id="p-1",
                name="P1",
                title="Page 1",
                fields=[
                    SmartFormField(
                        id="good",
                        label="Good",
                        input="text",
                        validation=FieldValidation(pattern="^[A-Za-z]+$"),
                    ),
                    SmartFormField(
                        id="bad",
                        label="Bad",
                        input="text",
                        validation=FieldValidation(pattern="[unclosed"),
                    ),
                ],
            )
        ],
    )
    cleaned = sanitize_form(form)
    assert cleaned.pages[0].fields[0].validation.pattern == "^[A-Za-z]+$"
    assert cleaned.pages[0].fields[1].validation.pattern is None


def test_sanitize_workflow_prunes_unknown_field_ids():
    form = SmartForm(
        id="f-1",
        title="Form",
        pages=[
            SmartFormPage(
                id="p-1",
                name="P1",
                title="Page 1",
                fields=[
                    SmartFormField(id="salary", label="Salary", input="number"),
                ],
            )
        ],
    )
    steps = [
        SmartWorkflowStep(
            id="s-1",
            name="Review",
            approverEmail="finance@abc.edu",
            conditions=[
                WorkflowCondition(fieldId="salary", operator="gt", value=100000),
                WorkflowCondition(fieldId="nonexistent_field", operator="eq", value="x"),
            ],
        )
    ]
    cleaned = sanitize_workflow(steps, form)
    assert len(cleaned[0].conditions) == 1
    assert cleaned[0].conditions[0].fieldId == "salary"


def test_smarty_graph_form_and_workflow_modes():
    fake_form_output = SmartyFormOutput(
        reply="Created an admission form with Student Name and Salary.",
        needs_clarification=False,
        title="Admission Form",
        description="School admission",
        pages=[
            SmartFormPage(
                id="p-1",
                name="Student",
                title="Student Info",
                fields=[
                    SmartFormField(
                        id="parents_salary",
                        label="Parents Salary",
                        input="number",
                        validation=FieldValidation(required=True, min=0),
                    )
                ],
            )
        ],
    )

    mock_llm = MagicMock()
    mock_structured = MagicMock()
    mock_structured.invoke.return_value = fake_form_output
    mock_llm.with_structured_output.return_value = mock_structured

    with patch("app.services.smarty_agent._build_llm", return_value=mock_llm):
        res = run_smarty_chat(
            AIChatRequest(mode="form", message="Create a school admission form")
        )
    assert res.updatedForm is not None
    assert res.updatedForm.title == "Admission Form"

    fake_wf_output = SmartyWorkflowOutput(
        reply="Added Finance review if parents_salary > 100000.",
        workflow=[
            SmartWorkflowStep(
                id="s-fin",
                name="Finance Review",
                approverEmail="finance@abc.edu",
                conditions=[
                    WorkflowCondition(fieldId="parents_salary", operator="gt", value=100000)
                ],
            )
        ],
    )
    mock_structured.invoke.return_value = fake_wf_output

    with patch("app.services.smarty_agent._build_llm", return_value=mock_llm):
        wf_res = run_smarty_chat(
            AIChatRequest(
                mode="workflow",
                message="Finance approves if salary > 100000",
                currentForm=res.updatedForm,
            )
        )
    assert wf_res.updatedWorkflow is not None
    assert len(wf_res.updatedWorkflow) == 1
    assert wf_res.updatedWorkflow[0].approverEmail == "finance@abc.edu"

    # Non-modifying reply (workflow=None) must NOT overwrite existing workflow
    mock_structured.invoke.return_value = SmartyWorkflowOutput(
        reply="Who else should approve?",
        workflow=None,
    )
    with patch("app.services.smarty_agent._build_llm", return_value=mock_llm):
        clarify_res = run_smarty_chat(
            AIChatRequest(
                mode="workflow",
                message="What can I do here?",
                currentForm=wf_res.updatedForm,
            )
        )
    assert clarify_res.updatedForm is None
    assert clarify_res.updatedWorkflow is None


def test_ai_chat_endpoint_missing_api_key_returns_400(monkeypatch):
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    with TestClient(app) as client:
        token = _get_token(client, "creator@smartformer.dev")
        res = client.post(
            "/api/ai/chat",
            headers={"Authorization": f"Bearer {token}"},
            json={"mode": "form", "message": "Create a feedback form"},
        )
    assert res.status_code == 400
    assert "OPENROUTER_API_KEY" in res.json()["detail"] or "Settings -> Agent" in res.json()["detail"]


def test_agent_settings_crud_and_reset(monkeypatch):
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)
    with TestClient(app) as client:
        token = _get_token(client, "creator@smartformer.dev")
        headers = {"Authorization": f"Bearer {token}"}

        # Initial default state
        get_res = client.get("/api/settings/agent", headers=headers)
        assert get_res.status_code == 200
        assert get_res.json()["usingCustomConfig"] is False

        # Save custom endpoint, model, and API key
        put_res = client.put(
            "/api/settings/agent",
            headers=headers,
            json={
                "baseUrl": "https://api.openai.com/v1",
                "modelName": "gpt-4o-mini",
                "apiKey": "sk-test-1234567890abcd",
            },
        )
        assert put_res.status_code == 200
        body = put_res.json()
        assert body["usingCustomConfig"] is True
        assert body["hasCustomKey"] is True
        assert body["baseUrl"] == "https://api.openai.com/v1"
        assert body["modelName"] == "gpt-4o-mini"
        assert body["apiKeyPreview"] == "sk-t••••••••abcd"

        # Reset back to server default
        del_res = client.delete("/api/settings/agent", headers=headers)
        assert del_res.status_code == 200
        assert del_res.json()["usingCustomConfig"] is False
        assert del_res.json()["hasCustomKey"] is False
