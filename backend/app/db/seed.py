import json
from sqlalchemy.orm import Session
from app.db.database import Base, engine
from app.db.models import FormModel, SubmissionModel, UserModel
from app.services.auth import hash_password

DEFAULT_DEMO_PASSWORD = "password123"

DEMO_USERS = [
    {
        "id": "u-creator",
        "email": "creator@smartformer.dev",
        "name": "Aarav Mehta",
        "role_label": "Form Creator",
    },
    {
        "id": "u-principal",
        "email": "principal@abc.edu",
        "name": "Dr. Kavita Rao",
        "role_label": "School Principal",
    },
    {
        "id": "u-finance",
        "email": "finance@abc.edu",
        "name": "Rohan Verma",
        "role_label": "Finance Officer",
    },
    {
        "id": "u-applicant",
        "email": "applicant@gmail.com",
        "name": "Priya Nair",
        "role_label": "Applicant / Parent",
    },
]

SEED_FORMS = [
    {
        "id": "form-abc-admission",
        "title": "ABC International School — Admission Application",
        "description": "Apply for the 2026–2027 academic session. Please ensure student and guardian details match official documents.",
        "status": "published",
        "privacy": "public",
        "allowed_users": [],
        "created_by": "creator@smartformer.dev",
        "pages": [
            {
                "id": "page-student",
                "name": "Student Info",
                "title": "Student Information",
                "subtitle": "Basic identity and grade level details for the applicant.",
                "fields": [
                    {
                        "id": "student_first_name",
                        "label": "First Name",
                        "input": "text",
                        "placeholder": "e.g. Ananya",
                        "validation": {
                            "required": True,
                            "minLength": 2,
                            "maxLength": 50,
                            "pattern": "^[A-Za-z\\s-]+$",
                            "errorMessage": "First name must contain only letters (2–50 chars).",
                        },
                    },
                    {
                        "id": "student_last_name",
                        "label": "Last Name",
                        "input": "text",
                        "placeholder": "e.g. Sharma",
                        "validation": {
                            "required": True,
                            "minLength": 2,
                            "maxLength": 50,
                            "pattern": "^[A-Za-z\\s-]+$",
                            "errorMessage": "Last name must contain only letters (2–50 chars).",
                        },
                    },
                    {
                        "id": "student_dob",
                        "label": "Date of Birth",
                        "input": "date",
                        "helpText": "Applicants must be born between 2010-01-01 and 2026-12-30.",
                        "validation": {
                            "required": True,
                            "minDate": "2010-01-01",
                            "maxDate": "2026-12-30",
                        },
                    },
                    {
                        "id": "grade_applying",
                        "label": "Grade Applying For",
                        "input": "select",
                        "placeholder": "Select grade",
                        "options": [
                            {"label": "Kindergarten", "value": "kg"},
                            {"label": "Grade 1 – 5 (Primary)", "value": "primary"},
                            {"label": "Grade 6 – 8 (Middle)", "value": "middle"},
                            {"label": "Grade 9 – 12 (High)", "value": "high"},
                        ],
                        "validation": {"required": True},
                    },
                ],
            },
            {
                "id": "page-guardian",
                "name": "Guardian & Income",
                "title": "Parent / Guardian Details",
                "subtitle": "Contact details and household income for scholarship/fee tiering.",
                "fields": [
                    {
                        "id": "guardian_email",
                        "label": "Guardian Email",
                        "input": "email",
                        "placeholder": "parent@example.com",
                        "validation": {"required": True},
                    },
                    {
                        "id": "guardian_phone",
                        "label": "Guardian Phone",
                        "input": "tel",
                        "placeholder": "+91 98765 43210",
                        "validation": {
                            "required": True,
                            "pattern": "^[+\\d\\s()-]{10,16}$",
                            "errorMessage": "Enter a valid 10–16 digit phone number.",
                        },
                    },
                    {
                        "id": "parents_salary",
                        "label": "Annual Household Income (USD)",
                        "input": "number",
                        "placeholder": "e.g. 120000",
                        "helpText": "Applications above $100,000 trigger a Finance Officer verification.",
                        "validation": {"required": True, "min": 0, "max": 10000000},
                    },
                    {
                        "id": "transport_required",
                        "label": "School Bus Transport Required?",
                        "input": "radio",
                        "options": [
                            {"label": "Yes, morning & afternoon", "value": "both"},
                            {"label": "One-way only", "value": "one_way"},
                            {"label": "No, parent drop-off", "value": "none"},
                        ],
                        "validation": {"required": True},
                    },
                ],
            },
            {
                "id": "page-consent",
                "name": "Declaration",
                "title": "Additional Notes & Declaration",
                "subtitle": "Final review before submitting your admission application.",
                "fields": [
                    {
                        "id": "extracurriculars",
                        "label": "Extracurricular Interests",
                        "input": "checkbox",
                        "options": [
                            {"label": "Robotics & Coding", "value": "robotics"},
                            {"label": "Music & Performing Arts", "value": "arts"},
                            {"label": "Athletics & Swimming", "value": "sports"},
                            {"label": "Debate & Model UN", "value": "debate"},
                        ],
                        "validation": {"required": False},
                    },
                    {
                        "id": "medical_notes",
                        "label": "Allergies or Medical Notes",
                        "input": "textarea",
                        "placeholder": "Optional — list any allergies or accommodations needed.",
                        "validation": {"required": False, "maxLength": 500},
                    },
                    {
                        "id": "accuracy_confirmed",
                        "label": "Declaration",
                        "input": "checkbox",
                        "placeholder": "I confirm all information provided is accurate and complete.",
                        "validation": {"required": True},
                    },
                ],
            },
        ],
        "workflow": [
            {
                "id": "step-finance",
                "name": "Finance Verification",
                "approverEmail": "finance@abc.edu",
                "conditionLogic": "AND",
                "conditions": [
                    {"fieldId": "parents_salary", "operator": "gt", "value": 100000}
                ],
            },
            {
                "id": "step-principal",
                "name": "Principal Review",
                "approverEmail": "principal@abc.edu",
                "conditionLogic": "AND",
                "conditions": [
                    {"fieldId": "student_dob", "operator": "gte", "value": "2022-12-20"},
                    {"fieldId": "student_dob", "operator": "lte", "value": "2026-12-30"},
                ],
            },
        ],
    },
    {
        "id": "form-expense-claim",
        "title": "Internal Expense Reimbursement",
        "description": "Submit travel, hardware, or client-meal expenses for finance approval.",
        "status": "published",
        "privacy": "private",
        "allowed_users": [
            "applicant@gmail.com",
            "finance@abc.edu",
            "principal@abc.edu",
        ],
        "created_by": "creator@smartformer.dev",
        "pages": [
            {
                "id": "page-expense-1",
                "name": "Expense Details",
                "title": "Claim Summary",
                "subtitle": "Provide itemized expense details and category.",
                "fields": [
                    {
                        "id": "employee_email",
                        "label": "Employee Email",
                        "input": "email",
                        "placeholder": "name@company.com",
                        "validation": {"required": True},
                    },
                    {
                        "id": "expense_category",
                        "label": "Category",
                        "input": "select",
                        "options": [
                            {"label": "Travel & Lodging", "value": "travel"},
                            {"label": "Software & Cloud", "value": "software"},
                            {"label": "Team / Client Meals", "value": "meals"},
                            {"label": "Hardware", "value": "hardware"},
                        ],
                        "validation": {"required": True},
                    },
                    {
                        "id": "expense_amount",
                        "label": "Total Amount (USD)",
                        "input": "number",
                        "placeholder": "e.g. 450",
                        "validation": {"required": True, "min": 1, "max": 50000},
                    },
                    {
                        "id": "expense_date",
                        "label": "Date Incurred",
                        "input": "date",
                        "validation": {"required": True},
                    },
                    {
                        "id": "justification",
                        "label": "Business Justification",
                        "input": "textarea",
                        "placeholder": "Briefly describe the purpose of this expense.",
                        "validation": {"required": True, "minLength": 10, "maxLength": 400},
                    },
                ],
            }
        ],
        "workflow": [
            {
                "id": "step-exp-finance",
                "name": "Finance Audit",
                "approverEmail": "finance@abc.edu",
                "conditionLogic": "AND",
                "conditions": [
                    {"fieldId": "expense_amount", "operator": "gte", "value": 250}
                ],
            }
        ],
    },
    {
        "id": "form-tech-rsvp",
        "title": "Annual Tech Summit 2026 — RSVP",
        "description": "Reserve your seat for our annual engineering and product showcase.",
        "status": "published",
        "privacy": "public",
        "allowed_users": [],
        "created_by": "principal@abc.edu",
        "pages": [
            {
                "id": "page-rsvp",
                "name": "Registration",
                "title": "Attendee Registration",
                "fields": [
                    {
                        "id": "attendee_name",
                        "label": "Full Name",
                        "input": "text",
                        "placeholder": "Your full name",
                        "validation": {"required": True, "minLength": 2},
                    },
                    {
                        "id": "attendee_email",
                        "label": "Work Email",
                        "input": "email",
                        "placeholder": "you@domain.com",
                        "validation": {"required": True},
                    },
                    {
                        "id": "session_track",
                        "label": "Preferred Track",
                        "input": "radio",
                        "options": [
                            {"label": "AI Agents & Workflows", "value": "ai"},
                            {"label": "Frontend Architecture", "value": "frontend"},
                            {"label": "Cloud & Security", "value": "cloud"},
                        ],
                        "validation": {"required": True},
                    },
                ],
            }
        ],
        "workflow": [],
    },
    {
        "id": "form-vendor-draft",
        "title": "Vendor Onboarding Questionnaire",
        "description": "Draft form for collecting compliance and billing info from new vendors.",
        "status": "draft",
        "privacy": "private",
        "allowed_users": [],
        "created_by": "creator@smartformer.dev",
        "pages": [
            {
                "id": "page-vendor",
                "name": "Company Info",
                "title": "Vendor Company Details",
                "fields": [
                    {
                        "id": "company_name",
                        "label": "Legal Company Name",
                        "input": "text",
                        "placeholder": "Acme Corp",
                        "validation": {"required": True, "minLength": 2},
                    },
                    {
                        "id": "tax_id",
                        "label": "Tax ID / EIN",
                        "input": "text",
                        "placeholder": "XX-XXXXXXX",
                        "validation": {
                            "required": True,
                            "pattern": "^\\d{2}-\\d{7}$",
                            "errorMessage": "Format must be XX-XXXXXXX.",
                        },
                    },
                ],
            }
        ],
        "workflow": [],
    },
]

SEED_SUBMISSIONS = [
    {
        "id": "sub-1001",
        "form_id": "form-abc-admission",
        "form_title": "ABC International School — Admission Application",
        "submitted_by": "applicant@gmail.com",
        "status": "in_review",
        "current_step_index": 0,
        "data": {
            "student_first_name": "Aarohi",
            "student_last_name": "Nair",
            "student_dob": "2023-05-14",
            "grade_applying": "kg",
            "guardian_email": "applicant@gmail.com",
            "guardian_phone": "+91 98201 55443",
            "parents_salary": 145000,
            "transport_required": "both",
            "extracurriculars": ["arts", "robotics"],
            "medical_notes": "None",
            "accuracy_confirmed": True,
        },
        "history": [
            {
                "stepId": "step-finance",
                "stepName": "Finance Verification",
                "approverEmail": "finance@abc.edu",
                "decision": "pending",
            },
            {
                "stepId": "step-principal",
                "stepName": "Principal Review",
                "approverEmail": "principal@abc.edu",
                "decision": "pending",
            },
        ],
    },
    {
        "id": "sub-1002",
        "form_id": "form-expense-claim",
        "form_title": "Internal Expense Reimbursement",
        "submitted_by": "applicant@gmail.com",
        "status": "approved",
        "current_step_index": None,
        "data": {
            "employee_email": "applicant@gmail.com",
            "expense_category": "software",
            "expense_amount": 320,
            "expense_date": "2026-12-01",
            "justification": "Annual team license renewal for prototyping tools.",
        },
        "history": [
            {
                "stepId": "step-exp-finance",
                "stepName": "Finance Audit",
                "approverEmail": "finance@abc.edu",
                "decision": "approved",
                "comment": "Receipt verified, approved for payout.",
                "decidedAt": "2026-12-03T14:05:00Z",
            }
        ],
    },
]


def seed_database(db: Session, force: bool = False) -> None:
    """Seed demo users, forms, and submissions. If force=True, drops and recreates all data."""
    if force:
        Base.metadata.drop_all(bind=engine)
        Base.metadata.create_all(bind=engine)
    else:
        Base.metadata.create_all(bind=engine)
        if db.query(UserModel).count() > 0:
            return

    default_hash = hash_password(DEFAULT_DEMO_PASSWORD)
    for u in DEMO_USERS:
        db.add(
            UserModel(
                id=u["id"],
                email=u["email"],
                name=u["name"],
                password_hash=default_hash,
                role_label=u["role_label"],
            )
        )

    for f in SEED_FORMS:
        db.add(
            FormModel(
                id=f["id"],
                title=f["title"],
                description=f["description"],
                schema_json=json.dumps({"pages": f["pages"], "workflow": f["workflow"]}),
                status=f["status"],
                privacy=f["privacy"],
                allowed_users_json=json.dumps(f["allowed_users"]),
                created_by=f["created_by"],
            )
        )

    for s in SEED_SUBMISSIONS:
        db.add(
            SubmissionModel(
                id=s["id"],
                form_id=s["form_id"],
                form_title=s["form_title"],
                submitted_by=s["submitted_by"],
                data_json=json.dumps(s["data"]),
                status=s["status"],
                current_step_index=s["current_step_index"],
                history_json=json.dumps(s["history"]),
            )
        )

    db.commit()
