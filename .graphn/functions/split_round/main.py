"""Split parallel advisor outputs into per-advisor fields."""

from __future__ import annotations

import json
import re
from typing import Any

try:
    from foundry_helpers import function
except ImportError:
    def function(fn):
        return fn


ADVISORS = ("Vitalia", "Maven", "Sterling", "Ember")


def _extract_json_block(text: str) -> str:
    text = text.strip()
    if not text:
        return ""
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    if fence:
        return fence.group(1).strip()
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end > start:
        return text[start : end + 1]
    return text


def _parse_by_headers(blob: str) -> dict[str, str]:
    results: dict[str, str] = {}
    for name in ADVISORS:
        pattern = rf"##\s*{re.escape(name)}\s*\n([\s\S]*?)(?=\n##\s|\Z)"
        match = re.search(pattern, blob, re.IGNORECASE)
        if match:
            results[name.lower()] = _extract_json_block(match.group(1))
    return results


def _parse_raw(raw: Any) -> dict[str, str]:
    if raw is None:
        return {}

    if isinstance(raw, dict):
        if "analysts" in raw and isinstance(raw["analysts"], dict):
            raw = raw["analysts"]
        out: dict[str, str] = {}
        for name in ADVISORS:
            key_variants = [name, name.lower(), name.upper()]
            for key in key_variants:
                if key in raw:
                    val = raw[key]
                    out[name.lower()] = val if isinstance(val, str) else json.dumps(val)
                    break
        if out:
            return out
        if "brief" in raw or "output" in raw:
            inner = raw.get("output") or raw.get("brief") or raw.get("result")
            return _parse_raw(inner)
        blob = json.dumps(raw)
        header_parsed = _parse_by_headers(blob)
        return header_parsed if header_parsed else {}

    blob = str(raw)
    header_parsed = _parse_by_headers(blob)
    if header_parsed:
        return header_parsed

    try:
        parsed = json.loads(blob)
        return _parse_raw(parsed)
    except json.JSONDecodeError:
        return {}


@function
async def split_round(
    round_output: str = "",
    vitalia: str = "",
    maven: str = "",
    sterling: str = "",
    ember: str = "",
    **kwargs,
) -> dict[str, Any]:
    """
    Parse advisor outputs into per-advisor strings.

    Accepts either a combined round_output blob or individual advisor fields.
    """
    direct = {k: v for k, v in {
        "vitalia": vitalia,
        "maven": maven,
        "sterling": sterling,
        "ember": ember,
    }.items() if v}

    try:
        if direct:
            parsed = direct
        else:
            parsed = _parse_raw(round_output if round_output else kwargs.get("round_output"))

        result: dict[str, Any] = {"parsed": bool(parsed)}
        for name in ADVISORS:
            key = name.lower()
            result[key] = parsed.get(key, "")
            result[f"{key}_r1"] = result[key]
        return result
    except Exception as exc:
        return {
            "error": str(exc),
            "vitalia": "",
            "maven": "",
            "sterling": "",
            "ember": "",
        }
