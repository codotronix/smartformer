from app.schemas.form import (
    FieldValidation,
    SmartForm,
    SmartFormField,
    SmartFormPage,
    SmartWorkflowStep,
    WorkflowCondition,
)
from app.services.validator import validate_submission_data
from app.services.workflow_engine import apply_step_decision, build_initial_workflow


def test_validator_catches_missing_and_invalid_fields():
    form = SmartForm(
        id="f-1",
        title="Test",
        pages=[
            SmartFormPage(
                id="p-1",
                name="P1",
                title="Page 1",
                fields=[
                    SmartFormField(
                        id="name",
                        label="Name",
                        input="text",
                        validation=FieldValidation(
                            required=True, minLength=2, pattern="^[A-Za-z]+$"
                        ),
                    ),
                    SmartFormField(
                        id="salary",
                        label="Salary",
                        input="number",
                        validation=FieldValidation(required=True, min=100, max=5000),
                    ),
                ],
            )
        ],
    )
    errors = validate_submission_data(form, {"name": "1", "salary": 50})
    assert "name" in errors
    assert "salary" in errors

    ok_errors = validate_submission_data(form, {"name": "Aarav", "salary": 1000})
    assert ok_errors == {}


def test_workflow_engine_evaluates_conditions_and_advances():
    steps = [
        SmartWorkflowStep(
            id="s-fin",
            name="Finance",
            approverEmail="finance@abc.edu",
            conditionLogic="AND",
            conditions=[WorkflowCondition(fieldId="salary", operator="gt", value=100000)],
        ),
        SmartWorkflowStep(
            id="s-prin",
            name="Principal",
            approverEmail="principal@abc.edu",
            conditionLogic="AND",
            conditions=[
                WorkflowCondition(fieldId="dob", operator="gte", value="2022-01-01"),
                WorkflowCondition(fieldId="dob", operator="lte", value="2026-12-31"),
            ],
        ),
    ]

    # Only Principal applies when salary <= 100000
    status, idx, history = build_initial_workflow(
        steps, {"salary": 80000, "dob": "2023-05-01"}
    )
    assert status == "in_review"
    assert idx == 1
    assert history[0].decision == "skipped"
    assert history[1].decision == "pending"

    # Approving step 1 finalizes as approved
    next_status, next_idx, updated = apply_step_decision(history, 1, "approved", "LGTM")
    assert next_status == "approved"
    assert next_idx is None
    assert updated[1].comment == "LGTM"

    # Both steps apply when salary > 100000
    status2, idx2, history2 = build_initial_workflow(
        steps, {"salary": 150000, "dob": "2023-05-01"}
    )
    assert status2 == "in_review"
    assert idx2 == 0

    # Rejecting at step 0 immediately rejects submission
    rej_status, rej_idx, _ = apply_step_decision(history2, 0, "rejected", "Incomplete")
    assert rej_status == "rejected"
    assert rej_idx is None
