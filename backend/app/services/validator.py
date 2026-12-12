import re
from typing import Any
from app.schemas.form import SmartForm, SmartFormField

DEFAULT_EMAIL_PATTERN = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
DEFAULT_TEL_PATTERN = re.compile(r"^[+\d\s()-]{7,20}$")


def _is_empty(value: Any, input_type: str) -> bool:
    if value is None:
        return True
    if input_type == "checkbox":
        if isinstance(value, list):
            return len(value) == 0
        return not bool(value)
    return str(value).strip() == ""


def validate_field(field: SmartFormField, raw_value: Any) -> str | None:
    """Validate a single SmartFormField value against its validation rules."""
    v = field.validation
    empty = _is_empty(raw_value, field.input)

    if v.required and empty:
        return f"{field.label} is required."

    if empty:
        return None

    if field.input == "number":
        try:
            num = float(raw_value)
        except (TypeError, ValueError):
            return v.errorMessage or f"{field.label} must be a valid number."
        if v.min is not None and num < v.min:
            return v.errorMessage or f"{field.label} must be at least {v.min}."
        if v.max is not None and num > v.max:
            return v.errorMessage or f"{field.label} must be at most {v.max}."

    if field.input == "date":
        date_str = str(raw_value)
        if v.minDate and date_str < v.minDate:
            return v.errorMessage or f"{field.label} must be on or after {v.minDate}."
        if v.maxDate and date_str > v.maxDate:
            return v.errorMessage or f"{field.label} must be on or before {v.maxDate}."

    if field.input != "checkbox":
        text = str(raw_value).strip()

        if v.minLength is not None and len(text) < v.minLength:
            return v.errorMessage or f"{field.label} must be at least {v.minLength} characters."
        if v.maxLength is not None and len(text) > v.maxLength:
            return v.errorMessage or f"{field.label} must be at most {v.maxLength} characters."

        if field.input == "email" and not v.pattern and not DEFAULT_EMAIL_PATTERN.match(text):
            return v.errorMessage or "Please enter a valid email address."

        if field.input == "tel" and not v.pattern and not DEFAULT_TEL_PATTERN.match(text):
            return v.errorMessage or "Please enter a valid phone number."

        if v.pattern:
            try:
                if not re.search(v.pattern, text):
                    return v.errorMessage or f"{field.label} does not match the required format."
            except re.error:
                pass

    return None


def validate_submission_data(form: SmartForm, data: dict[str, Any]) -> dict[str, str]:
    """Validate all pages of a SmartForm against submitted data. Returns fieldId -> error."""
    errors: dict[str, str] = {}
    for page in form.pages:
        for field in page.fields:
            err = validate_field(field, data.get(field.id))
            if err:
                errors[field.id] = err
    return errors
