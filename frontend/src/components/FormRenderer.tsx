import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Send,
} from 'lucide-react';
import type { SmartForm, SmartFormField } from '../types/form';
import { validateField, validatePage } from '../utils/validation';

interface FormRendererProps {
  form: SmartForm;
  mode?: 'fill' | 'preview';
  initialValues?: Record<string, unknown>;
  onSubmit?: (values: Record<string, unknown>) => void;
  submitLabel?: string;
}

const EMPTY_VALUES: Record<string, unknown> = {};

export function FormRenderer({
  form,
  mode = 'fill',
  initialValues = EMPTY_VALUES,
  onSubmit,
  submitLabel = 'Submit form',
}: FormRendererProps) {
  const [pageIndex, setPageIndex] = useState(0);
  const [values, setValues] = useState<Record<string, unknown>>(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submittedPayload, setSubmittedPayload] = useState<Record<string, unknown> | null>(
    null,
  );

  useEffect(() => {
    setPageIndex(0);
    setValues(initialValues);
    setErrors({});
    setSubmittedPayload(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.id]);

  const pages = form.pages;
  const safeIndex = Math.min(pageIndex, Math.max(pages.length - 1, 0));
  const currentPage = pages[safeIndex];

  if (!currentPage) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
        This form has no pages yet. Describe your form in the chat to generate fields.
      </div>
    );
  }

  const updateField = (field: SmartFormField, nextValue: unknown) => {
    setValues((prev) => ({ ...prev, [field.id]: nextValue }));
    if (errors[field.id]) {
      const nextErr = validateField(field, nextValue);
      setErrors((prev) => {
        const copy = { ...prev };
        if (nextErr) copy[field.id] = nextErr;
        else delete copy[field.id];
        return copy;
      });
    }
  };

  const handleNext = () => {
    const pageErrors = validatePage(currentPage, values);
    if (Object.keys(pageErrors).length > 0) {
      setErrors(pageErrors);
      return;
    }
    setErrors({});
    setPageIndex((i) => Math.min(i + 1, pages.length - 1));
  };

  const handlePrev = () => {
    setErrors({});
    setPageIndex((i) => Math.max(i - 1, 0));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pageErrors = validatePage(currentPage, values);
    if (Object.keys(pageErrors).length > 0) {
      setErrors(pageErrors);
      return;
    }
    setErrors({});
    if (onSubmit) {
      onSubmit(values);
    } else {
      setSubmittedPayload(values);
    }
  };

  if (submittedPayload) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-white p-6 shadow-xs dark:border-emerald-800/60 dark:bg-slate-900">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {mode === 'preview' ? 'Preview validation passed' : 'Response submitted'}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {mode === 'preview'
                ? 'All pages and validation rules passed. Below is the structured payload that will be sent to the backend.'
                : 'Your submission has been recorded.'}
            </p>
            <pre className="mt-4 max-h-60 overflow-auto rounded-lg bg-slate-950 p-3.5 text-xs text-slate-100">
              {JSON.stringify(submittedPayload, null, 2)}
            </pre>
            <button
              type="button"
              onClick={() => {
                setSubmittedPayload(null);
                setPageIndex(0);
              }}
              className="mt-4 inline-flex items-center rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Reset preview
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isLastPage = safeIndex === pages.length - 1;

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
    >
      {/* Form header */}
      <div className="border-b border-slate-100 px-6 py-5 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {form.title}
          </h2>
          {mode === 'preview' && (
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              Interactive preview
            </span>
          )}
        </div>
        {form.description && (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {form.description}
          </p>
        )}

        {/* Multi-page stepper */}
        {pages.length > 1 && (
          <div className="mt-5 flex items-center gap-2 overflow-x-auto pb-1">
            {pages.map((p, idx) => {
              const isActive = idx === safeIndex;
              const isDone = idx < safeIndex;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    if (idx < safeIndex) {
                      setErrors({});
                      setPageIndex(idx);
                    }
                  }}
                  disabled={idx > safeIndex}
                  className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : isDone
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed dark:bg-slate-800 dark:text-slate-500'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-semibold ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="whitespace-nowrap">{p.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Current page body */}
      <div className="px-6 py-6">
        <div className="mb-5">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {currentPage.title}
          </h3>
          {currentPage.subtitle && (
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              {currentPage.subtitle}
            </p>
          )}
        </div>

        <div className="space-y-5">
          {currentPage.fields.map((field) => (
            <FieldControl
              key={field.id}
              field={field}
              value={values[field.id]}
              error={errors[field.id]}
              onChange={(val) => updateField(field, val)}
            />
          ))}
        </div>
      </div>

      {/* Footer navigation */}
      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-6 py-4 rounded-b-xl dark:border-slate-800 dark:bg-slate-900/80">
        <button
          type="button"
          onClick={handlePrev}
          disabled={safeIndex === 0}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>

        <span className="text-xs text-slate-500 dark:text-slate-400">
          Page {safeIndex + 1} of {pages.length}
        </span>

        {isLastPage ? (
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            <Send className="h-4 w-4" />
            {submitLabel}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </form>
  );
}

interface FieldControlProps {
  field: SmartFormField;
  value: unknown;
  error?: string;
  onChange: (nextValue: unknown) => void;
}

function FieldControl({ field, value, error, onChange }: FieldControlProps) {
  const inputBase =
    'w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-shadow dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 ' +
    (error
      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200 dark:border-rose-500 dark:focus:ring-rose-900/50'
      : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100 dark:border-slate-700 dark:focus:border-blue-500 dark:focus:ring-blue-900/40');

  const stringVal = value === undefined || value === null ? '' : String(value);

  return (
    <div>
      <label
        htmlFor={field.id}
        className="block text-sm font-medium text-slate-800 dark:text-slate-200"
      >
        {field.label}
        {field.validation.required && <span className="ml-1 text-rose-500">*</span>}
      </label>

      {field.helpText && (
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{field.helpText}</p>
      )}

      <div className="mt-1.5">
        {field.input === 'textarea' ? (
          <textarea
            id={field.id}
            rows={3}
            value={stringVal}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
            className={inputBase}
          />
        ) : field.input === 'select' ? (
          <select
            id={field.id}
            value={stringVal}
            onChange={(e) => onChange(e.target.value)}
            className={inputBase}
          >
            <option value="">{field.placeholder || 'Select an option...'}</option>
            {(field.options ?? []).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        ) : field.input === 'radio' ? (
          <div className="space-y-2 pt-0.5">
            {(field.options ?? []).map((opt) => (
              <label
                key={opt.value}
                className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <input
                  type="radio"
                  name={field.id}
                  value={opt.value}
                  checked={stringVal === opt.value}
                  onChange={(e) => onChange(e.target.value)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        ) : field.input === 'checkbox' ? (
          field.options && field.options.length > 0 ? (
            <div className="space-y-2 pt-0.5">
              {field.options.map((opt) => {
                const selected = Array.isArray(value) ? (value as string[]) : [];
                const checked = selected.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const next = checked
                          ? selected.filter((v) => v !== opt.value)
                          : [...selected, opt.value];
                        onChange(next);
                      }}
                      className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>
          ) : (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">
              <input
                id={field.id}
                type="checkbox"
                checked={Boolean(value)}
                onChange={(e) => onChange(e.target.checked)}
                className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
              />
              <span>{field.placeholder || 'Yes, I confirm'}</span>
            </label>
          )
        ) : (
          <input
            id={field.id}
            type={field.input}
            value={stringVal}
            min={field.input === 'number' ? field.validation.min : field.validation.minDate}
            max={field.input === 'number' ? field.validation.max : field.validation.maxDate}
            placeholder={field.placeholder}
            onChange={(e) =>
              onChange(
                field.input === 'number'
                  ? e.target.value === ''
                    ? ''
                    : Number(e.target.value)
                  : e.target.value,
              )
            }
            className={inputBase}
          />
        )}
      </div>

      {error && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
