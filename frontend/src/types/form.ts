export type FieldInputType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'email'
  | 'date'
  | 'tel'
  | 'select'
  | 'radio'
  | 'checkbox';

export interface FieldOption {
  label: string;
  value: string;
}

export interface FieldValidation {
  required?: boolean;
  min?: number;
  max?: number;
  minDate?: string;
  maxDate?: string;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  errorMessage?: string;
}

export interface SmartFormField {
  id: string;
  label: string;
  input: FieldInputType;
  placeholder?: string;
  helpText?: string;
  options?: FieldOption[];
  validation: FieldValidation;
}

export interface SmartFormPage {
  id: string;
  name: string;
  title: string;
  subtitle?: string;
  fields: SmartFormField[];
}

export type ConditionOperator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'contains'
  | 'in';

export interface WorkflowCondition {
  fieldId: string;
  operator: ConditionOperator;
  value: string | number | boolean | string[];
}

export interface SmartWorkflowStep {
  id: string;
  name: string;
  approverEmail: string;
  conditionLogic: 'AND' | 'OR';
  conditions: WorkflowCondition[];
}

export interface SmartForm {
  id: string;
  title: string;
  description?: string;
  pages: SmartFormPage[];
  workflow: SmartWorkflowStep[];
  status: 'draft' | 'published';
  privacy: 'public' | 'private';
  allowedUsers: string[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type SubmissionStatus = 'in_review' | 'approved' | 'rejected';

export interface WorkflowStepRecord {
  stepId: string;
  stepName: string;
  approverEmail: string;
  decision: 'pending' | 'approved' | 'rejected' | 'skipped';
  comment?: string;
  decidedAt?: string;
}

export interface FormSubmission {
  id: string;
  formId: string;
  formTitle: string;
  submittedBy: string;
  submittedAt: string;
  data: Record<string, unknown>;
  status: SubmissionStatus;
  currentStepIndex: number | null;
  history: WorkflowStepRecord[];
}

export interface User {
  id: string;
  email: string;
  name: string;
  roleLabel?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
