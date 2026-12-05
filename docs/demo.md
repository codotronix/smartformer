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

## 4. Resetting the Demo Database

To restore all test users, sample forms, and initial submissions back to their clean state:

```bash
cd backend
.venv/bin/python reset_db.py
```
