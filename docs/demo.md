# SmartFormer — Demo & Test Users Guide

This document lists the pre-seeded test accounts, sample forms, and a quick walkthrough for testing SmartFormer end-to-end.

---

## 1. Seeded Test Users

All seeded test accounts share the same password: **`password123`**

| Name | Email | Role | Primary Use in Demo |
|---|---|---|---|
| **Aarav Mehta** | `creator@smartformer.dev` | Form Creator | Create/edit forms, view all responses in **My Forms** |
| **Dr. Kavita Rao** | `principal@abc.edu` | School Principal | Approver for *Principal Review* step in **Pending Actions** |
| **Rohan Verma** | `finance@abc.edu` | Finance Officer | Approver for *Finance Verification* & *Finance Audit* in **Pending Actions** |
| **Priya Nair** | `applicant@gmail.com` | Applicant / Parent | Fill public/private forms and track progress in **Workflow Status** |

---

## 2. Pre-Seeded Forms

| Form ID | Title | Status | Privacy | Workflow Steps |
|---|---|---|---|---|
| `form-abc-admission` | **ABC International School — Admission Application** | `published` | `public` | 1. Finance Verification (`finance@abc.edu` if `parents_salary > 100000`)<br>2. Principal Review (`principal@abc.edu` if `student_dob` between `2022-12-20` and `2026-12-30`) |
| `form-expense-claim` | **Internal Expense Reimbursement** | `published` | `private` (shared with `applicant@gmail.com`, `finance@abc.edu`, `principal@abc.edu`) | 1. Finance Audit (`finance@abc.edu` if `expense_amount >= 250`) |
| `form-tech-rsvp` | **Annual Tech Summit 2026 — RSVP** | `published` | `public` | None (auto-approved on submission) |
| `form-vendor-draft` | **Vendor Onboarding Questionnaire** | `draft` | `private` | None |

---

## 3. Quick Multi-User Approval Walkthrough

1. **Sign in as Applicant** (`applicant@gmail.com` / `password123`):
   - Open **Public Forms** -> fill **ABC International School — Admission Application** with `Annual Household Income > 100000` and `Date of Birth` in `2023`.
   - Submit and check **Workflow Status** (status will be `In Review`, waiting on `finance@abc.edu`).
2. **Sign in as Finance Officer** (`finance@abc.edu` / `password123`):
   - Open **Pending Actions** -> approve the submission with a comment.
3. **Sign in as Principal** (`principal@abc.edu` / `password123`):
   - Open **Pending Actions** -> approve the submission.
4. **Verify Final Status**:
   - Sign back in as `applicant@gmail.com` (check **Workflow Status**) or `creator@smartformer.dev` (check **My Forms -> View Responses**) to see the submission marked `Approved` with the full audit trail.

---

## 4. Example Initial Prompts for Smarty (Copy & Paste)

Use these prompts in **Create Form & Workflow** during a live demo:

### A. Initial Form Creation Prompts
1. **School Admission Form (Multi-page)**:
   > I want to create an admission application form for ABC International School. Page 1 should collect Student Full Name, Date of Birth, and Grade Applying For. Page 2 should collect Guardian Email, Phone Number, and Annual Household Income. Page 3 should have a confirmation checkbox.
2. **Employee Leave Request**:
   > Create an Employee Leave Request form with Employee Email, Leave Type (Sick, Casual, Annual), Start Date, End Date, and Reason.
3. **IT Hardware Request**:
   > Build a 2-page IT Equipment Request form. Page 1: Employee Name, Department, and Manager Email. Page 2: Equipment Type (Laptop, Monitor, Keyboard), Estimated Cost in USD, and Justification.

### B. Follow-up Form Refinement Prompts
> Please split Student Full Name into First Name and Last Name, and add a Nationality field on Page 1.

> Make Phone Number required and validate that it is 10 to 15 digits.

### C. Conditional Workflow Prompts (after clicking **Create Workflow**)
> Route to finance@abc.edu for Finance Verification if Annual Household Income is greater than 100000, and then to principal@abc.edu for Principal Review for all submissions.

> Require approval from finance@abc.edu only if Estimated Cost is greater than or equal to 500.

---

## 5. Resetting the Demo Database

To restore all test users, sample forms, and initial submissions back to their clean state:

```bash
cd backend
.venv/bin/python reset_db.py
```
