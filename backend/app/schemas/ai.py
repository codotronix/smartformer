from typing import Literal
from pydantic import BaseModel, Field
from app.schemas.form import SmartForm, SmartFormPage, SmartWorkflowStep


class AIChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class AIChatRequest(BaseModel):
    mode: Literal["form", "workflow"] = "form"
    message: str
    history: list[AIChatMessage] = Field(default_factory=list)
    currentForm: SmartForm | None = None


class SmartyFormOutput(BaseModel):
    """Structured output schema for Smarty in form-building mode."""

    reply: str = Field(
        description="Concise 2-4 sentence plain-English explanation of the form and key validations added."
    )
    needs_clarification: bool = Field(
        default=False,
        description="True only if critical info is missing; prefer generating an initial draft immediately.",
    )
    title: str | None = Field(default=None, description="Form title")
    description: str | None = Field(default=None, description="Short form description")
    pages: list[SmartFormPage] | None = Field(
        default=None, description="Complete list of pages and fields for the form."
    )


class SmartyWorkflowOutput(BaseModel):
    """Structured output schema for Smarty in workflow-building mode."""

    reply: str = Field(
        description="Concise plain-English summary of the approval steps and conditions."
    )
    workflow: list[SmartWorkflowStep] | None = Field(
        default=None,
        description="Ordered list of conditional approval workflow steps, or null if not modifying the workflow.",
    )


class AIChatResponse(BaseModel):
    reply: str
    updatedForm: SmartForm | None = None
    updatedWorkflow: list[SmartWorkflowStep] | None = None


class AgentSettingsResponse(BaseModel):
    baseUrl: str
    modelName: str
    hasCustomKey: bool
    apiKeyPreview: str | None = None
    usingCustomConfig: bool


class AgentSettingsUpdate(BaseModel):
    baseUrl: str | None = None
    modelName: str | None = None
    apiKey: str | None = None
