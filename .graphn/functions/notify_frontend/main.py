"""POST council events to the frontend callback URL."""

from __future__ import annotations

import hashlib
import hmac
import json
import os
import time
from typing import Any

import httpx

try:
    from foundry_helpers import function
except ImportError:
    def function(fn):
        return fn


@function
async def notify_frontend(
    session_id: str = "",
    callback_url: str = "",
    event: str = "advisor_thought",
    round: int = 1,
    advisor: str = "",
    payload: Any = "",
    exec_id: str = "",
    **kwargs,
) -> dict[str, Any]:
    """
    Notify frontend via HTTP POST with optional HMAC signature.

    Args:
        session_id: Council session id.
        callback_url: Target URL (skipped if empty).
        event: Event type (session_started, advisor_thought, round_complete, etc.).
        round: Debate round number.
        advisor: Advisor name for thought events.
        payload: JSON string or plain text payload.
        exec_id: GraphN execution id if available.
    """
    if not callback_url:
        return {"skipped": True, "reason": "no callback_url"}

    body: dict[str, Any] = {
        "session_id": session_id,
        "event": event,
        "round": round,
        "timestamp": int(time.time()),
    }
    if advisor:
        body["advisor"] = advisor
    if exec_id:
        body["exec_id"] = exec_id

    if isinstance(payload, (dict, list)):
        body["payload"] = payload
    elif isinstance(payload, str):
        stripped = payload.strip()
        if stripped.startswith(("{", "[")):
            try:
                body["payload"] = json.loads(stripped)
            except json.JSONDecodeError:
                body["payload"] = payload
        else:
            body["payload"] = payload
    else:
        body["payload"] = payload

    raw = json.dumps(body, separators=(",", ":"))
    headers = {"Content-Type": "application/json"}

    secret = os.environ.get("FRONTEND_WEBHOOK_SECRET", "")
    if secret:
        sig = hmac.new(secret.encode(), raw.encode(), hashlib.sha256).hexdigest()
        headers["X-Council-Signature"] = f"sha256={sig}"

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.post(callback_url, content=raw, headers=headers)
            return {
                "delivered": resp.status_code < 400,
                "status_code": resp.status_code,
                "event": event,
                "advisor": advisor or None,
            }
    except Exception as exc:
        return {
            "delivered": False,
            "error": str(exc),
            "event": event,
            "advisor": advisor or None,
        }
