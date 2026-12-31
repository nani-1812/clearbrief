import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request


DEMO_PROJECTS = [
    {
        "title": "Fruit Shop Website",
        "status": "approved",
        "summary": "Project: Fruit Shop Website",
        "original_message": (
            "We need a 4-page website for our fruit shop with Home, Shop, About, and Contact pages. "
            "Add a WhatsApp order button on the shop page. No online login needed. "
            "We will send all fruit photos and descriptions by Friday. "
            "Launch target is 2026-06-20. "
            "Done when all 4 pages load cleanly on mobile and the WhatsApp button opens our shop chat."
        ),
        "brief_text": (
            "Project: Fruit Shop Website\n\n"
            "Confirmed:\n"
            "- What you're making: 4-page fruit shop website\n"
            "- Number of pages: Home, Shop, About, and Contact\n"
            "- Extra feature: WhatsApp order button on the shop page\n"
            "- Limits and style: No online login needed\n"
            "- Text and images: Client sends fruit photos and descriptions by Friday\n"
            "- Deadline: 2026-06-20\n"
            "- How we'll know it's finished: All 4 pages load cleanly on mobile and WhatsApp button opens shop chat"
        ),
        "checklist": [
            {"id": "c1", "text": "Build Home, Shop, About, and Contact pages", "done": True},
            {"id": "c2", "text": "Add WhatsApp order button on Shop page", "done": True},
            {"id": "c3", "text": "Check mobile layout and WhatsApp chat link", "done": True},
        ],
        "questions": [],
        "items": [
            {
                "category": "deliverable",
                "text": "4-page fruit shop website",
                "status": "confirmed",
                "quote": "a 4-page website for our fruit shop",
                "warning": None,
            },
            {
                "category": "pages",
                "text": "Home, Shop, About, and Contact pages",
                "status": "confirmed",
                "quote": "Home, Shop, About, and Contact pages",
                "warning": None,
            },
            {
                "category": "feature",
                "text": "WhatsApp order button on the shop page",
                "status": "confirmed",
                "quote": "a WhatsApp order button on the shop page",
                "warning": None,
            },
            {
                "category": "constraint",
                "text": "No online login needed",
                "status": "confirmed",
                "quote": "No online login needed",
                "warning": None,
            },
            {
                "category": "content",
                "text": "Client will send fruit photos and descriptions by Friday",
                "status": "confirmed",
                "quote": "We will send all fruit photos and descriptions by Friday",
                "warning": None,
            },
            {
                "category": "date",
                "text": "Launch target is 2026-06-20",
                "status": "confirmed",
                "quote": "Launch target is 2026-06-20",
                "warning": None,
            },
            {
                "category": "definition_of_done",
                "text": "All 4 pages load on mobile and WhatsApp button opens shop chat",
                "status": "confirmed",
                "quote": "all 4 pages load cleanly on mobile and the WhatsApp button opens our shop chat",
                "warning": None,
            },
        ],
    },
    {
        "title": "Northside Bakery Landing Page",
        "status": "changes",
        "summary": "Project: Northside Bakery Landing Page",
        "original_message": (
            "We need a landing page for Northside Bakery with a catering inquiry form. "
            "Launch should be before our 1st anniversary. "
            "Not sure yet if we want online ordering or just a PDF menu. "
            "Budget is 10000."
        ),
        "brief_text": (
            "Project: Northside Bakery Landing Page\n\n"
            "Confirmed:\n"
            "- What you're making: Northside Bakery landing page\n"
            "- Extra feature: Catering inquiry form\n\n"
            "Not decided yet:\n"
            "- Extra feature: Online ordering or PDF menu\n"
            "- Deadline: Before 1st anniversary (date needed)\n"
            "- Limits and style: Budget is 10000 (currency needed)\n"
            "- Text and images: Your client didn't mention this\n"
            "- How we'll know it's finished: Your client didn't mention this"
        ),
        "checklist": [
            {"id": "c1", "text": "Build Northside Bakery landing page", "done": False},
            {"id": "c2", "text": "Add catering inquiry form", "done": False},
            {"id": "c3", "text": "Confirm online ordering vs PDF menu", "done": False},
            {"id": "c4", "text": "Confirm anniversary launch date", "done": False},
            {"id": "c5", "text": "Confirm budget currency", "done": False},
        ],
        "questions": [
            "Should the site have online ordering or just a PDF menu?",
            "What exact date is your 1st anniversary launch deadline?",
            "Which currency is the 10000 budget in?",
            "What text or photos will you send us, and when?",
            "How will we know when the project is finished?",
        ],
        "items": [
            {
                "category": "deliverable",
                "text": "Northside Bakery landing page",
                "status": "confirmed",
                "quote": "a landing page for Northside Bakery",
                "warning": None,
            },
            {
                "category": "feature",
                "text": "Catering inquiry form",
                "status": "confirmed",
                "quote": "a catering inquiry form",
                "warning": None,
            },
            {
                "category": "feature",
                "text": "Online ordering or PDF menu undecided",
                "status": "unclear",
                "quote": "Not sure yet if we want online ordering or just a PDF menu",
                "warning": None,
            },
            {
                "category": "date",
                "text": "Launch before 1st anniversary",
                "status": "unclear",
                "quote": "before our 1st anniversary",
                "warning": None,
            },
            {
                "category": "constraint",
                "text": "Budget is 10000 (currency missing)",
                "status": "unclear",
                "quote": "Budget is 10000",
                "warning": None,
            },
            {
                "category": "content",
                "text": "To be confirmed",
                "status": "missing",
                "quote": "",
                "warning": None,
            },
            {
                "category": "definition_of_done",
                "text": "To be confirmed",
                "status": "missing",
                "quote": "",
                "warning": None,
            },
        ],
    },
    {
        "title": "Freelance Logo Design",
        "status": "draft",
        "summary": "Project: Freelance Logo Design",
        "original_message": (
            "Looking for a simple logo for my coffee cart called Bean & Breeze. "
            "I want warm brown and cream colors. "
            "Need PNG and SVG files delivered before 2026-07-05. "
            "I'll share a sketch tomorrow if you agree with the scope."
        ),
        "brief_text": (
            "Project: Freelance Logo Design\n\n"
            "Confirmed:\n"
            "- What you're making: Logo for Bean & Breeze coffee cart\n"
            "- Limits and style: Warm brown and cream colors\n"
            "- Deadline: Before 2026-07-05\n\n"
            "Not decided yet:\n"
            "- Limits and style: Simple logo style\n"
            "- Text and images: Client will share a sketch if you agree with the scope"
        ),
        "checklist": [
            {"id": "c1", "text": "Confirm what 'simple' looks like with client", "done": False},
            {"id": "c2", "text": "Confirm scope so client sends sketch", "done": False},
            {"id": "c3", "text": "Export final PNG and SVG files", "done": False},
        ],
        "questions": [
            "When you say 'simple', what style do you picture?",
            "Can you send the sketch once we agree on the scope?",
        ],
        "items": [
            {
                "category": "deliverable",
                "text": "Logo for Bean & Breeze coffee cart",
                "status": "confirmed",
                "quote": "logo for my coffee cart called Bean & Breeze",
                "warning": None,
            },
            {
                "category": "constraint",
                "text": "Warm brown and cream colors",
                "status": "confirmed",
                "quote": "warm brown and cream colors",
                "warning": None,
            },
            {
                "category": "date",
                "text": "Delivered before 2026-07-05",
                "status": "confirmed",
                "quote": "delivered before 2026-07-05",
                "warning": None,
            },
            {
                "category": "constraint",
                "text": "Simple logo style",
                "status": "unclear",
                "quote": "a simple logo",
                "warning": None,
            },
            {
                "category": "content",
                "text": "Client will share sketch if scope is agreed",
                "status": "unclear",
                "quote": "I'll share a sketch tomorrow if you agree with the scope",
                "warning": None,
            },
        ],
    },
]


def api_request(url, method, service_key, body=None, prefer=None):
    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
    }
    if prefer:
        headers["Prefer"] = prefer
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read().decode("utf-8")
            return json.loads(raw) if raw.strip() else None
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {exc.code} for {method} {url}: {detail}") from exc


def find_or_create_demo_user(base_url, service_key, email, password):
    list_url = f"{base_url}/auth/v1/admin/users?page=1&per_page=1000"
    users_payload = api_request(list_url, "GET", service_key)
    users = users_payload.get("users", []) if isinstance(users_payload, dict) else []
    existing = next((u for u in users if str(u.get("email", "")).lower() == email.lower()), None)

    if existing:
        user_id = existing["id"]
        update_url = f"{base_url}/auth/v1/admin/users/{user_id}"
        api_request(
            update_url,
            "PUT",
            service_key,
            {"password": password, "email_confirm": True},
        )
        return user_id

    create_url = f"{base_url}/auth/v1/admin/users"
    created = api_request(
        create_url,
        "POST",
        service_key,
        {
            "email": email,
            "password": password,
            "email_confirm": True,
            "user_metadata": {"full_name": "ClearBrief Demo", "is_demo": True},
        },
    )
    return created["id"]


def reset_and_seed_projects(base_url, service_key, user_id):
    encoded_id = urllib.parse.quote(user_id, safe="")
    delete_url = f"{base_url}/rest/v1/projects?user_id=eq.{encoded_id}"
    api_request(delete_url, "DELETE", service_key)

    for project in DEMO_PROJECTS:
        inserted = api_request(
            f"{base_url}/rest/v1/projects",
            "POST",
            service_key,
            {
                "user_id": user_id,
                "title": project["title"],
                "status": project["status"],
                "summary": project["summary"],
                "original_message": project["original_message"],
                "brief_text": project["brief_text"],
                "checklist": project["checklist"],
                "questions": project["questions"],
                "rejected_items": [],
                "version": 1,
            },
            prefer="return=representation",
        )
        project_id = inserted[0]["id"]
        item_rows = [
            {
                "project_id": project_id,
                "user_id": user_id,
                "category": item["category"],
                "text": item["text"],
                "status": item["status"],
                "quote": item["quote"],
                "warning": item["warning"],
                "sort_order": idx,
            }
            for idx, item in enumerate(project["items"])
        ]
        api_request(f"{base_url}/rest/v1/project_items", "POST", service_key, item_rows)


def main():
    supabase_url = os.getenv("SUPABASE_URL", "").strip().rstrip("/")
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    demo_email = os.getenv("DEMO_EMAIL", "").strip()
    demo_password = os.getenv("DEMO_PASSWORD", "")

    missing = [
        name
        for name, val in (
            ("SUPABASE_URL", supabase_url),
            ("SUPABASE_SERVICE_ROLE_KEY", service_key),
            ("DEMO_EMAIL", demo_email),
            ("DEMO_PASSWORD", demo_password),
        )
        if not val
    ]
    if missing:
        print(f"Missing required environment variables: {', '.join(missing)}", file=sys.stderr)
        sys.exit(1)

    user_id = find_or_create_demo_user(supabase_url, service_key, demo_email, demo_password)
    reset_and_seed_projects(supabase_url, service_key, user_id)
    print(f"Seeded {len(DEMO_PROJECTS)} demo projects for {demo_email}.")


if __name__ == "__main__":
    main()
