# Junior High Building Control V2 RC1

**Status:** UI Baseline Frozen / Deployment Candidate  
**Baseline date:** 2026-09-02  
**Recommended version:** `v2.0.0-rc.1`  
**Recommended HAOS cache key:** `20260902-v2-rc1`

## Purpose

This document records the approved V2 visual and interaction baseline for Junior High Building Control. The intent is to stop redesigning the interface and use this version as the reference while final functional QA is completed.

## Frozen V2 scope

### NOC / Admin

- Junior High Building Overview
- Building Status
- Active Rooms
- Active Alerts
- System Health
- Room Status
- Safety Action
- Today's Schedule
- Alert Center
- School Schedule management
- Automation timer settings
- IT Room detail
- Makerspace detail
- Overtime request review

### Room User / Teacher / Staff

- Assigned-room-only dashboard
- Room readiness
- Room status cards
- Everyday lighting controls
- Automatic AC status for IT Room
- Natural light status for Makerspace
- Today's Access
- Request Overtime
- Request lifecycle: pending / approved / rejected
- Protected-room access notice

## Approved visual direction

The V2 design language is a restrained enterprise NOC/BMS interface rather than a consumer smart-home dashboard.

### Surfaces

- dark technical navy canvas
- flat / low-gradient panels
- subtle borders and top highlights
- limited shadow
- no decorative full-card colour washes

### Semantic accents

| Tone | Meaning |
|---|---|
| Green | normal, healthy, connected, ready |
| Blue | active device, information, navigation |
| Gold | warning, timer, overtime |
| Rose | danger, Force Close, rejected state |
| Grey | inactive, neutral, unavailable |

### Icon language

Icons represent **device/function**. Colour represents **state**.

Examples:

- Lighting -> bulb
- Air Conditioner -> HVAC / indoor AC unit
- Occupancy -> presence/occupancy
- Overtime -> clock-plus
- Schedule -> calendar
- Force Close -> power/safety action
- Weather -> animated weather icon where appropriate

## Responsive baseline

Responsive behaviour follows the **available React panel width**, not the physical browser viewport.

Primary ranges:

- Desktop: `>= 1024px`
- Tablet: `600-1023px`
- Mobile: `< 600px`

HAOS is the source of truth because production runs inside the Home Assistant panel iframe.

## Final small mobile adjustment

For Room User mobile, the `Available Today` and `Room Mode` cards should use equal width so `School Hours` is not truncated.

Expected layout:

```text
+-------------------+-------------------+
| AVAILABLE TODAY   | ROOM MODE         |
| Until 16:00       | School Hours      |
+-------------------+-------------------+
```

Implementation target in the mobile responsive rule:

```css
.ruv2-hero-side {
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
}
```

## Backend remains authoritative

V2 must not duplicate or move operational logic into React.

Home Assistant remains responsible for:

- schedules
- room automations
- timer helpers
- entity state
- service calls
- safety actions
- authorization enforcement

The frontend is presentation, navigation, and operator interaction.

## Freeze rule

From RC1 onward, do not redesign Building Overview, Room Control, or Room User unless a real usability defect is found in HAOS.

Permitted RC changes:

- responsive bug fixes
- icon consistency fixes
- text truncation fixes
- optimistic UI / interaction latency improvements
- backend/entity corrections
- permission/security corrections
- documentation

## Promotion criteria to V2.0.0

RC1 may be promoted to `v2.0.0` after:

1. HAOS desktop QA passes.
2. HAOS mobile QA passes.
3. Companion App QA passes.
4. IT Room controls pass.
5. Makerspace controls pass.
6. Room timers pass.
7. Force Close / Resume pass.
8. Overtime submit / approve / reject passes.
9. NOC, IT Room user, and Makerspace user permissions pass.
10. `unavailable` / reconnect / service-failure edge cases do not break the UI.

## Next project after V2

After V2 is released, future development should move toward **MWS Smart Building Studio**: a local configuration UI for rooms, sensors, entities, timers, and dashboard metadata so expanding the building does not require repeated manual dashboard code edits.
