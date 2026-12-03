from dashboard_storage import validate_area_id, validate_dashboard


def valid_dashboard():
    return {
        "admin": {
            "automationSubtitle": "Current room decision state",
            "healthyStates": ["Active"],
            "metrics": ["presence", "lighting:main"],
            "devices": ["lighting:main"],
            "activity": ["automation"],
            "controls": ["lighting:main", "overtime"],
        },
        "roomUser": {
            "status": ["presence", "lighting:main"],
            "controls": ["lighting:main"],
        },
    }


def main():
    assert validate_area_id("smp-it-room") == "smp-it-room"
    assert validate_dashboard(valid_dashboard())["admin"]["metrics"] == ["presence", "lighting:main"]

    duplicate = valid_dashboard()
    duplicate["admin"]["metrics"] = ["presence", "presence"]
    try:
        validate_dashboard(duplicate)
    except ValueError:
        pass
    else:
        raise AssertionError("Duplicate widgets must be rejected")

    unsafe = valid_dashboard()
    unsafe["admin"]["controls"] = ["script.turn_on"]
    try:
        validate_dashboard(unsafe)
    except ValueError:
        pass
    else:
        raise AssertionError("Unknown controls must be rejected")


if __name__ == "__main__":
    main()
