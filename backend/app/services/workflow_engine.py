from datetime import datetime, timezone
import re
from typing import Any
from app.schemas.form import (
    SmartWorkflowStep,
    SubmissionStatus,
    WorkflowCondition,
    WorkflowStepRecord,
)

ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def evaluate_condition(cond: WorkflowCondition, data: dict[str, Any]) -> bool:
    """Deterministically evaluate a single structured WorkflowCondition without eval()."""
    actual = data.get(cond.fieldId)
    if actual is None or actual == "":
        return False

    target = cond.value
    op = cond.operator

    if op == "eq":
        return str(actual) == str(target)
    if op == "neq":
        return str(actual) != str(target)
    if op == "contains":
        return str(target).lower() in str(actual).lower()
    if op == "in":
        if not isinstance(target, list):
            return False
        return str(actual) in [str(item) for item in target]

    # Numeric or ISO date comparisons
    is_date = isinstance(target, str) and bool(ISO_DATE_RE.match(target))
    if is_date:
        actual_str = str(actual)
        if op == "gt":
            return actual_str > target
        if op == "gte":
            return actual_str >= target
        if op == "lt":
            return actual_str < target
        if op == "lte":
            return actual_str <= target
    else:
        try:
            actual_num = float(actual)
            target_num = float(target)  # type: ignore[arg-type]
        except (TypeError, ValueError):
            return False
        if op == "gt":
            return actual_num > target_num
        if op == "gte":
            return actual_num >= target_num
        if op == "lt":
            return actual_num < target_num
        if op == "lte":
            return actual_num <= target_num

    return False


def step_matches(step: SmartWorkflowStep, data: dict[str, Any]) -> bool:
    """Return True if a workflow step should run for the given submission data."""
    if not step.conditions:
        return True
    if step.conditionLogic == "OR":
        return any(evaluate_condition(c, data) for c in step.conditions)
    return all(evaluate_condition(c, data) for c in step.conditions)


def build_initial_workflow(
    workflow: list[SmartWorkflowStep], data: dict[str, Any]
) -> tuple[SubmissionStatus, int | None, list[WorkflowStepRecord]]:
    """Evaluate all workflow steps and return (status, current_step_index, history)."""
    history: list[WorkflowStepRecord] = []
    for step in workflow:
        applies = step_matches(step, data)
        history.append(
            WorkflowStepRecord(
                stepId=step.id,
                stepName=step.name,
                approverEmail=step.approverEmail,
                decision="pending" if applies else "skipped",
            )
        )

    first_pending = next(
        (idx for idx, rec in enumerate(history) if rec.decision == "pending"),
        None,
    )
    if first_pending is None:
        return "approved", None, history
    return "in_review", first_pending, history


def apply_step_decision(
    history: list[WorkflowStepRecord],
    current_step_index: int,
    decision: str,
    comment: str | None = None,
) -> tuple[SubmissionStatus, int | None, list[WorkflowStepRecord]]:
    """Apply an approver's decision to the current step and advance or finalize."""
    now = datetime.now(timezone.utc).isoformat()
    updated = [rec.model_copy() for rec in history]
    updated[current_step_index].decision = decision  # type: ignore[assignment]
    updated[current_step_index].comment = comment
    updated[current_step_index].decidedAt = now

    if decision == "rejected":
        return "rejected", None, updated

    next_pending = next(
        (
            idx
            for idx, rec in enumerate(updated)
            if idx > current_step_index and rec.decision == "pending"
        ),
        None,
    )
    if next_pending is None:
        return "approved", None, updated
    return "in_review", next_pending, updated
