import { ArrowDown, GitBranch, Mail, ShieldCheck } from 'lucide-react';
import type { ConditionOperator, SmartForm, WorkflowCondition } from '../types/form';

interface WorkflowVisualizerProps {
  form: SmartForm;
}

const OPERATOR_LABELS: Record<ConditionOperator, string> = {
  eq: '=',
  neq: '!=',
  gt: '>',
  gte: '>=',
  lt: '<',
  lte: '<=',
  contains: 'contains',
  in: 'in',
};

function formatCondition(cond: WorkflowCondition, fieldLabels: Record<string, string>): string {
  const fieldName = fieldLabels[cond.fieldId] || cond.fieldId;
  const op = OPERATOR_LABELS[cond.operator] || cond.operator;
  const val = Array.isArray(cond.value) ? cond.value.join(', ') : String(cond.value);
  return `${fieldName} ${op} ${val}`;
}

export function WorkflowVisualizer({ form }: WorkflowVisualizerProps) {
  const fieldLabels: Record<string, string> = {};
  for (const page of form.pages) {
    for (const field of page.fields) {
      fieldLabels[field.id] = field.label;
    }
  }

  if (form.workflow.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
          No approval workflow configured
        </h3>
        <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto dark:text-slate-400">
          Submissions to this form will be automatically approved. Click{' '}
          <span className="font-medium text-slate-700 dark:text-slate-300">Create Workflow</span> to add
          conditional approval steps.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <span className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
          <GitBranch className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          Approval Pipeline ({form.workflow.length}{' '}
          {form.workflow.length === 1 ? 'step' : 'steps'})
        </span>
        <span>Evaluated sequentially on submission</span>
      </div>

      {form.workflow.map((step, index) => (
        <div key={step.id}>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                  {index + 1}
                </span>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {step.name}
                  </h4>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Mail className="h-3.5 w-3.5 text-slate-400 dark:text-slate-500" />
                    Approver:{' '}
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {step.approverEmail}
                    </span>
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {step.conditions.length === 0
                  ? 'Always runs'
                  : `Match ${step.conditionLogic}`}
              </span>
            </div>

            {step.conditions.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                {step.conditions.map((cond, cIdx) => (
                  <span
                    key={`${step.id}-cond-${cIdx}`}
                    className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-800 dark:bg-blue-950/70 dark:text-blue-300"
                  >
                    {formatCondition(cond, fieldLabels)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {index < form.workflow.length - 1 && (
            <div className="flex justify-center py-1.5 text-slate-400 dark:text-slate-600">
              <ArrowDown className="h-4 w-4" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
