import { describe, expect, it } from 'vitest';
import type { SmartFormField, SmartFormPage } from '../types/form';
import { validateField, validatePage } from './validation';

describe('validation utilities', () => {
  it('ignores null validation bounds serialized from FastAPI/Pydantic', () => {
    const apiField = {
      id: 'student_dob',
      label: 'Date of Birth',
      input: 'date',
      validation: {
        required: true,
        min: null,
        max: null,
        minDate: '2010-01-01',
        maxDate: '2026-12-30',
        minLength: null,
        maxLength: null,
        pattern: null,
        errorMessage: null,
      },
    } as unknown as SmartFormField;

    expect(validateField(apiField, '2023-05-14')).toBeNull();
    expect(validateField(apiField, '2005-01-01')).toMatch(/on or after 2010-01-01/);
  });

  it('validates ABC School Admission page 1 with null bounds from API', () => {
    const page1 = {
      id: 'page-student',
      name: 'Student Info',
      title: 'Student Information',
      fields: [
        {
          id: 'student_first_name',
          label: 'First Name',
          input: 'text',
          validation: {
            required: true,
            min: null,
            max: null,
            minLength: 2,
            maxLength: 50,
            pattern: '^[A-Za-z\\s-]+$',
            errorMessage: 'First name must contain only letters (2–50 chars).',
          },
        },
        {
          id: 'student_dob',
          label: 'Date of Birth',
          input: 'date',
          validation: {
            required: true,
            min: null,
            max: null,
            minDate: '2010-01-01',
            maxDate: '2026-12-30',
            minLength: null,
            maxLength: null,
            pattern: null,
          },
        },
        {
          id: 'grade_applying',
          label: 'Grade Applying For',
          input: 'select',
          validation: {
            required: true,
            min: null,
            max: null,
            minLength: null,
            maxLength: null,
            pattern: null,
          },
        },
      ],
    } as unknown as SmartFormPage;

    const errors = validatePage(page1, {
      student_first_name: 'Ananya',
      student_dob: '2023-05-14',
      grade_applying: 'kg',
    });

    expect(errors).toEqual({});
  });

  it('handles number min/max of 0 and null bounds correctly', () => {
    const numField = {
      id: 'parents_salary',
      label: 'Household Income',
      input: 'number',
      validation: {
        required: true,
        min: 0,
        max: null,
        minLength: null,
        maxLength: null,
        pattern: null,
      },
    } as unknown as SmartFormField;

    expect(validateField(numField, 0)).toBeNull();
    expect(validateField(numField, 120000)).toBeNull();
    expect(validateField(numField, -5)).toMatch(/at least 0/);
  });
});
