from __future__ import annotations

import asyncio
from typing import Any

import voluptuous as vol

from homeassistant.components import websocket_api
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers.storage import Store

from .const import DOMAIN, STORAGE_KEY, STORAGE_VERSION
from .dashboard_storage import validate_area_id, validate_dashboard

DATA_STORE = "dashboard_store"
DATA_LOCK = "dashboard_lock"
DATA_REGISTERED = "websocket_registered"


async def async_setup(hass: HomeAssistant, config: dict[str, Any]) -> bool:
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    domain_data = hass.data.setdefault(DOMAIN, {})
    domain_data.setdefault(DATA_STORE, Store(hass, STORAGE_VERSION, STORAGE_KEY))
    domain_data.setdefault(DATA_LOCK, asyncio.Lock())
    if not domain_data.get(DATA_REGISTERED):
        websocket_api.async_register_command(hass, websocket_get_dashboard)
        websocket_api.async_register_command(hass, websocket_save_dashboard)
        domain_data[DATA_REGISTERED] = True
    return True



@websocket_api.websocket_command({
    vol.Required("type"): f"{DOMAIN}/dashboard/get",
    vol.Required("area_id"): str,
})
@websocket_api.async_response
async def websocket_get_dashboard(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    try:
        area_id = validate_area_id(msg["area_id"])
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_format", str(err))
        return

    store: Store[dict[str, Any]] = hass.data[DOMAIN][DATA_STORE]
    data = await store.async_load() or {"dashboards": {}}
    connection.send_result(msg["id"], {"dashboard": data.get("dashboards", {}).get(area_id)})


@websocket_api.websocket_command({
    vol.Required("type"): f"{DOMAIN}/dashboard/save",
    vol.Required("area_id"): str,
    vol.Required("dashboard"): dict,
})
@websocket_api.async_response
async def websocket_save_dashboard(
    hass: HomeAssistant,
    connection: websocket_api.ActiveConnection,
    msg: dict[str, Any],
) -> None:
    user = connection.user
    if user is None or not user.is_admin:
        connection.send_error(msg["id"], "unauthorized", "Administrator access required")
        return

    try:
        area_id = validate_area_id(msg["area_id"])
        dashboard = validate_dashboard(msg["dashboard"])
    except ValueError as err:
        connection.send_error(msg["id"], "invalid_format", str(err))
        return

    store: Store[dict[str, Any]] = hass.data[DOMAIN][DATA_STORE]
    lock: asyncio.Lock = hass.data[DOMAIN][DATA_LOCK]
    async with lock:
        data = await store.async_load() or {"dashboards": {}}
        dashboards = dict(data.get("dashboards", {}))
        dashboards[area_id] = dashboard
        await store.async_save({"dashboards": dashboards})

    connection.send_result(msg["id"], {"saved": True, "area_id": area_id})
