import re
from typing import Optional, Tuple


def validate_name(value: str, field_label: str) -> Optional[str]:
    value = value.strip()
    if not value:
        return f"{field_label} is required."
    if not re.match(r"^[a-zA-Z\s\-']+$", value):
        return f"{field_label} may only contain letters, spaces, hyphens, and apostrophes."
    if len(value) > 50:
        return f"{field_label} must be 50 characters or fewer."
    return None


def validate_age(value: str) -> Optional[str]:
    if not value.strip():
        return "Age is required."
    try:
        age = int(value)
    except ValueError:
        return "Age must be a valid number."
    if age < 13 or age > 120:
        return "Age must be between 13 and 120."
    return None


def validate_email(value: str) -> Optional[str]:
    value = value.strip().lower()
    if not value:
        return "Email is required."
    pattern = r"^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$"
    if not re.match(pattern, value):
        return "Please enter a valid email address."
    return None


def validate_password(value: str) -> Optional[str]:
    if not value:
        return "Password is required."
    if len(value) < 8:
        return "Password must be at least 8 characters."
    if not re.search(r"[A-Z]", value):
        return "Password must contain at least one uppercase letter."
    if not re.search(r"[a-z]", value):
        return "Password must contain at least one lowercase letter."
    if not re.search(r"\d", value):
        return "Password must contain at least one number."
    return None


def validate_registration(data: dict, roles: list) -> Tuple[dict, list]:
    errors = []
    cleaned = {}

    for field, label in [("first_name", "First name"), ("last_name", "Last name")]:
        err = validate_name(data.get(field, ""), label)
        if err:
            errors.append(err)
        else:
            cleaned[field] = data.get(field, "").strip()

    middle = data.get("middle_name", "").strip()
    if middle:
        err = validate_name(middle, "Middle name")
        if err:
            errors.append(err)
        else:
            cleaned["middle_name"] = middle
    else:
        cleaned["middle_name"] = None

    err = validate_age(data.get("age", ""))
    if err:
        errors.append(err)
    else:
        cleaned["age"] = int(data.get("age", "").strip())

    role = data.get("role", "").strip().lower()
    if role not in roles:
        errors.append("Please select a valid role.")
    else:
        cleaned["role"] = role

    err = validate_email(data.get("email", ""))
    if err:
        errors.append(err)
    else:
        cleaned["email"] = data.get("email", "").strip().lower()

    password = data.get("password", "")
    confirm = data.get("confirm_password", "")

    err = validate_password(password)
    if err:
        errors.append(err)

    if password != confirm:
        errors.append("Passwords do not match.")

    cleaned["password"] = password
    return cleaned, errors
