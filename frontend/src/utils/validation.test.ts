import assert from 'node:assert/strict';
import test from 'node:test';
import type { SmartFormField, SmartFormPage } from '../types/form.ts';
import { validateField, validatePage } from './validation.ts';

test('ignores null validation bounds serialized from FastAPI/Pydantic', () => {
  // Simulates JSON returned by FastAPI where Python None becomes JSON null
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

  assert.equal(validateField(apiField, '2023-05-14'), null);
  assert.match(validateField(apiField, '2005-01-01') ?? '', /on or after 2010-01-01/);
});

test('validates ABC School Admission page 1 with null bounds from API', () => {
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

  assert.deepEqual(errors, {});
});

test('handles number min/max of 0 and null bounds correctly', () => {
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

  assert.equal(validateField(numField, 0), null);
  assert.equal(validateField(numField, 120000), null);
  assert.match(validateField(numField, -5) ?? '', /at least 0/);
});
