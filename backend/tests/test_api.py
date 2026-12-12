import os
import tempfile
from fastapi.testclient import TestClient

# Point DATABASE_URL to a temp SQLite file before importing app modules
_tmp_db = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp_db.close()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.name}"

from app.db.database import SessionLocal  # noqa: E402
from app.db.seed import DEFAULT_DEMO_PASSWORD, seed_database  # noqa: E402
from app.main import app  # noqa: E402


def _get_token(client: TestClient, email: str, password: str = DEFAULT_DEMO_PASSWORD) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return res.json()["access_token"]


def test_full_auth_forms_and_approval_lifecycle():
    db = SessionLocal()
    try:
        seed_database(db, force=True)
    finally:
        db.close()

    with TestClient(app) as client:
        # Demo users endpoint returns 4 seeded users
        demo_res = client.get("/api/auth/demo-users")
        assert demo_res.status_code == 200
        assert len(demo_res.json()) == 4

        # Login as applicant
        applicant_token = _get_token(client, "applicant@gmail.com")
        applicant_headers = {"Authorization": f"Bearer {applicant_token}"}

        # Public forms visible, private form shared with applicant visible
        pub_res = client.get("/api/forms?scope=public", headers=applicant_headers)
        assert pub_res.status_code == 200
        assert any(f["id"] == "form-abc-admission" for f in pub_res.json())

        priv_res = client.get("/api/forms?scope=private", headers=applicant_headers)
        assert priv_res.status_code == 200
        assert any(f["id"] == "form-expense-claim" for f in priv_res.json())

        # Submit ABC admission with salary > 100,000 and DOB in range
        submit_res = client.post(
            "/api/forms/form-abc-admission/submit",
            headers=applicant_headers,
            json={
                "data": {
                    "student_first_name": "Kabir",
                    "student_last_name": "Sen",
                    "student_dob": "2023-08-10",
                    "grade_applying": "kg",
                    "guardian_email": "applicant@gmail.com",
                    "guardian_phone": "+91 99887 76655",
                    "parents_salary": 180000,
                    "transport_required": "both",
                    "accuracy_confirmed": True,
                }
            },
        )
        assert submit_res.status_code == 201
        submission = submit_res.json()
        assert submission["status"] == "in_review"
        assert submission["currentStepIndex"] == 0
        sub_id = submission["id"]

        # Finance Officer sees it in pending actions and approves
        finance_token = _get_token(client, "finance@abc.edu")
        finance_headers = {"Authorization": f"Bearer {finance_token}"}
        fin_pending = client.get("/api/submissions/pending", headers=finance_headers)
        assert any(s["id"] == sub_id for s in fin_pending.json())

        act1 = client.post(
            f"/api/submissions/{sub_id}/action",
            headers=finance_headers,
            json={"decision": "approved", "comment": "Income verified"},
        )
        assert act1.status_code == 200
        assert act1.json()["status"] == "in_review"
        assert act1.json()["currentStepIndex"] == 1

        # Principal sees it next and approves -> final approved
        principal_token = _get_token(client, "principal@abc.edu")
        principal_headers = {"Authorization": f"Bearer {principal_token}"}
        act2 = client.post(
            f"/api/submissions/{sub_id}/action",
            headers=principal_headers,
            json={"decision": "approved", "comment": "Welcome aboard"},
        )
        assert act2.status_code == 200
        assert act2.json()["status"] == "approved"
        assert act2.json()["currentStepIndex"] is None

        # Creator can create, update, and delete a form; non-creator gets 403
        creator_token = _get_token(client, "creator@smartformer.dev")
        creator_headers = {"Authorization": f"Bearer {creator_token}"}
        create_res = client.post(
            "/api/forms",
            headers=creator_headers,
            json={
                "title": "Temp Form",
                "description": "Created in test",
                "status": "draft",
                "privacy": "public",
                "allowedUsers": [],
                "pages": [],
                "workflow": [],
            },
        )
        assert create_res.status_code == 201
        new_id = create_res.json()["id"]

        upd_res = client.put(
            f"/api/forms/{new_id}",
            headers=creator_headers,
            json={"title": "Temp Form Updated", "status": "published"},
        )
        assert upd_res.status_code == 200
        assert upd_res.json()["title"] == "Temp Form Updated"

        # Applicant cannot delete creator's form
        forbid_res = client.delete(f"/api/forms/{new_id}", headers=applicant_headers)
        assert forbid_res.status_code == 403

        # Creator deletes the form
        del_res = client.delete(f"/api/forms/{new_id}", headers=creator_headers)
        assert del_res.status_code == 204


def test_public_form_submissions_are_isolated_between_users():
    db = SessionLocal()
    try:
        seed_database(db, force=True)
    finally:
        db.close()

    with TestClient(app) as client:
        # User 1 (applicant) submits a public form
        user1_token = _get_token(client, "applicant@gmail.com")
        user1_headers = {"Authorization": f"Bearer {user1_token}"}
        sub_res = client.post(
            "/api/forms/form-tech-rsvp/submit",
            headers=user1_headers,
            json={
                "data": {
                    "attendee_name": "Priya Secret",
                    "attendee_email": "applicant@gmail.com",
                    "session_track": "ai",
                }
            },
        )
        assert sub_res.status_code == 201
        user1_sub_id = sub_res.json()["id"]

        # Register a second independent user (User 2)
        reg_res = client.post(
            "/api/auth/register",
            json={
                "name": "User Two",
                "email": "user2@example.com",
                "password": "password123",
            },
        )
        assert reg_res.status_code == 201
        user2_token = reg_res.json()["access_token"]
        user2_headers = {"Authorization": f"Bearer {user2_token}"}

        # User 2 can see the public form itself
        pub_forms = client.get("/api/forms?scope=public", headers=user2_headers)
        assert pub_forms.status_code == 200
        assert any(f["id"] == "form-tech-rsvp" for f in pub_forms.json())

        # User 2 CANNOT see User 1's submissions in /mine, /pending, or /forms/{id}/submissions
        mine_res = client.get("/api/submissions/mine", headers=user2_headers)
        assert mine_res.status_code == 200
        assert mine_res.json() == []

        pending_res = client.get("/api/submissions/pending", headers=user2_headers)
        assert pending_res.status_code == 200
        assert pending_res.json() == []

        form_subs_res = client.get(
            "/api/forms/form-tech-rsvp/submissions", headers=user2_headers
        )
        assert form_subs_res.status_code == 403

        form_subs_res2 = client.get(
            "/api/forms/form-abc-admission/submissions", headers=user2_headers
        )
        assert form_subs_res2.status_code == 403

        # User 2 CANNOT act on a submission not assigned to them
        act_res = client.post(
            f"/api/submissions/{user1_sub_id}/action",
            headers=user2_headers,
            json={"decision": "approved"},
        )
        assert act_res.status_code in (400, 403)
