import type { SmartFormField, SmartFormPage } from '../types/form';

const DEFAULT_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_TEL_PATTERN = /^[+\d\s()-]{7,20}$/;

function isEmptyValue(value: unknown, input: SmartFormField['input']): boolean {
  if (value === undefined || value === null) return true;
  if (input === 'checkbox') {
    return Array.isArray(value) ? value.length === 0 : !value;
  }
  return String(value).trim() === '';
}

/**
 * Validates a single SmartFormField value against its structured validation rules.
 * Returns an error message string if invalid, or null if valid.
 */
export function validateField(field: SmartFormField, rawValue: unknown): string | null {
  const { validation, input, label } = field;
  const empty = isEmptyValue(rawValue, input);

  if (validation.required && empty) {
    return `${label} is required.`;
  }

  if (empty) {
    return null;
  }

  if (input === 'number') {
    const num = Number(rawValue);
    if (Number.isNaN(num)) {
      return validation.errorMessage || `${label} must be a valid number.`;
    }
    if (validation.min !== undefined && num < validation.min) {
      return validation.errorMessage || `${label} must be at least ${validation.min}.`;
    }
    if (validation.max !== undefined && num > validation.max) {
      return validation.errorMessage || `${label} must be at most ${validation.max}.`;
    }
  }

  if (input === 'date') {
    const dateStr = String(rawValue);
    if (validation.minDate && dateStr < validation.minDate) {
      return validation.errorMessage || `${label} must be on or after ${validation.minDate}.`;
    }
    if (validation.maxDate && dateStr > validation.maxDate) {
      return validation.errorMessage || `${label} must be on or before ${validation.maxDate}.`;
    }
  }

  if (input !== 'checkbox') {
    const text = String(rawValue).trim();

    if (validation.minLength !== undefined && text.length < validation.minLength) {
      return (
        validation.errorMessage ||
        `${label} must be at least ${validation.minLength} characters.`
      );
    }

    if (validation.maxLength !== undefined && text.length > validation.maxLength) {
      return (
        validation.errorMessage ||
        `${label} must be at most ${validation.maxLength} characters.`
      );
    }

    if (input === 'email' && !validation.pattern && !DEFAULT_EMAIL_PATTERN.test(text)) {
      return validation.errorMessage || 'Please enter a valid email address.';
    }

    if (input === 'tel' && !validation.pattern && !DEFAULT_TEL_PATTERN.test(text)) {
      return validation.errorMessage || 'Please enter a valid phone number.';
    }

    if (validation.pattern) {
      try {
        const regex = new RegExp(validation.pattern);
        if (!regex.test(text)) {
          return validation.errorMessage || `${label} does not match the required format.`;
        }
      } catch {
        // Ignore malformed regex from draft data rather than crashing the form
      }
    }
  }

  return null;
}

/**
 * Validates all fields on a SmartFormPage and returns a fieldId -> error map.
 */
export function validatePage(
  page: SmartFormPage,
  values: Record<string, unknown>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of page.fields) {
    const error = validateField(field, values[field.id]);
    if (error) {
      errors[field.id] = error;
    }
  }
  return errors;
}
