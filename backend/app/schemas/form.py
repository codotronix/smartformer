from typing import Any, Literal
from pydantic import BaseModel, Field

FieldInputType = Literal[
    "text",
    "textarea",
    "number",
    "email",
    "date",
    "tel",
    "select",
    "radio",
    "checkbox",
]

ConditionOperator = Literal[
    "eq",
    "neq",
    "gt",
    "gte",
    "lt",
    "lte",
    "contains",
    "in",
]


class FieldOption(BaseModel):
    label: str
    value: str


class FieldValidation(BaseModel):
    required: bool | None = None
    min: float | None = None
    max: float | None = None
    minDate: str | None = None
    maxDate: str | None = None
    minLength: int | None = None
    maxLength: int | None = None
    pattern: str | None = None
    errorMessage: str | None = None


class SmartFormField(BaseModel):
    id: str
    label: str
    input: FieldInputType
    placeholder: str | None = None
    helpText: str | None = None
    options: list[FieldOption] | None = None
    validation: FieldValidation = Field(default_factory=FieldValidation)


class SmartFormPage(BaseModel):
    id: str
    name: str
    title: str
    subtitle: str | None = None
    fields: list[SmartFormField]


class WorkflowCondition(BaseModel):
    fieldId: str
    operator: ConditionOperator
    value: str | int | float | bool | list[str]


class SmartWorkflowStep(BaseModel):
    id: str
    name: str
    approverEmail: str
    conditionLogic: Literal["AND", "OR"] = "AND"
    conditions: list[WorkflowCondition] = Field(default_factory=list)


class SmartFormBase(BaseModel):
    title: str
    description: str | None = None
    pages: list[SmartFormPage] = Field(default_factory=list)
    workflow: list[SmartWorkflowStep] = Field(default_factory=list)
    status: Literal["draft", "published"] = "draft"
    privacy: Literal["public", "private"] = "public"
    allowedUsers: list[str] = Field(default_factory=list)


class SmartFormCreate(SmartFormBase):
    id: str | None = None


class SmartFormUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    pages: list[SmartFormPage] | None = None
    workflow: list[SmartWorkflowStep] | None = None
    status: Literal["draft", "published"] | None = None
    privacy: Literal["public", "private"] | None = None
    allowedUsers: list[str] | None = None


class SmartForm(SmartFormBase):
    id: str
    createdBy: str | None = None
    createdAt: str | None = None
    updatedAt: str | None = None


class WorkflowStepRecord(BaseModel):
    stepId: str
    stepName: str
    approverEmail: str
    decision: Literal["pending", "approved", "rejected", "skipped"]
    comment: str | None = None
    decidedAt: str | None = None


SubmissionStatus = Literal["in_review", "approved", "rejected"]


class FormSubmissionCreate(BaseModel):
    data: dict[str, Any]


class SubmissionActionRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    comment: str | None = None


class FormSubmission(BaseModel):
    id: str
    formId: str
    formTitle: str
    submittedBy: str
    submittedAt: str
    data: dict[str, Any]
    status: SubmissionStatus
    currentStepIndex: int | None = None
    history: list[WorkflowStepRecord]


class UserPublic(BaseModel):
    id: str
    email: str
    name: str
    roleLabel: str | None = None


class UserRegisterRequest(BaseModel):
    email: str
    name: str
    password: str
    roleLabel: str | None = None


class UserLoginRequest(BaseModel):
    email: str
    password: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic
