import re
from typing import Any

AREA_ID_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
LIGHTING_ID_PATTERN = re.compile(r"^lighting:[a-z0-9]+(?:-[a-z0-9]+)*$")
WIDGET_IDS = {
    "presence",
    "natural-light",
    "ac-command",
    "overtime",
    "automation",
    "observer",
    "manual-hold",
    "lamp-auto-off",
    "vacation",
}
CONTROL_IDS = {
    "ac",
    "overtime",
    "overtime-end",
    "manual-hold",
    "observer",
    "automation",
}


def _validate_list(value: Any, allowed: set[str], label: str) -> list[str]:
    if not isinstance(value, list) or len(value) > 64:
        raise ValueError(f"{label} must be a list with at most 64 items")
    if any(not isinstance(item, str) or len(item) > 80 for item in value):
        raise ValueError(f"{label} contains an invalid item")
    if len(set(value)) != len(value):
        raise ValueError(f"{label} contains duplicate items")
    if any(item not in allowed and not LIGHTING_ID_PATTERN.fullmatch(item) for item in value):
        raise ValueError(f"{label} contains an unsupported item")
    return value


def validate_area_id(value: Any) -> str:
    if not isinstance(value, str) or len(value) > 80 or not AREA_ID_PATTERN.fullmatch(value):
        raise ValueError("area_id must use lowercase letters, numbers, and hyphens")
    return value


def validate_dashboard(value: Any) -> dict[str, Any]:
    if not isinstance(value, dict) or set(value) != {"admin", "roomUser"}:
        raise ValueError("dashboard must contain only admin and roomUser sections")
    admin = value["admin"]
    room_user = value["roomUser"]
    if not isinstance(admin, dict) or set(admin) != {
        "automationSubtitle", "healthyStates", "metrics", "devices", "activity", "controls"
    }:
        raise ValueError("admin dashboard fields are invalid")
    if not isinstance(room_user, dict) or set(room_user) != {"status", "controls"}:
        raise ValueError("roomUser dashboard fields are invalid")

    subtitle = admin["automationSubtitle"]
    healthy_states = admin["healthyStates"]
    if not isinstance(subtitle, str) or len(subtitle) > 200:
        raise ValueError("automationSubtitle must be a string of at most 200 characters")
    if (
        not isinstance(healthy_states, list)
        or len(healthy_states) > 32
        or any(not isinstance(item, str) or not item or len(item) > 80 for item in healthy_states)
        or len(set(healthy_states)) != len(healthy_states)
    ):
        raise ValueError("healthyStates is invalid")

    return {
        "admin": {
            "automationSubtitle": subtitle,
            "healthyStates": healthy_states,
            "metrics": _validate_list(admin["metrics"], WIDGET_IDS, "admin.metrics"),
            "devices": _validate_list(admin["devices"], WIDGET_IDS, "admin.devices"),
            "activity": _validate_list(admin["activity"], WIDGET_IDS, "admin.activity"),
            "controls": _validate_list(admin["controls"], CONTROL_IDS, "admin.controls"),
        },
        "roomUser": {
            "status": _validate_list(room_user["status"], WIDGET_IDS, "roomUser.status"),
            "controls": _validate_list(room_user["controls"], CONTROL_IDS, "roomUser.controls"),
        },
    }
