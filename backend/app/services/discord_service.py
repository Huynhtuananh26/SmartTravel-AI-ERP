from typing import Any, Dict, List, Optional
import httpx
from app.config import now_vn
from app.services.event_bus import event_bus

DEPT_DISCORD_COLORS = {
    "CEO": 0xDC2626,
    "COO": 0x4F46E5,
    "SALES": 0x2563EB,
    "MARKETING": 0xDB2777,
    "OPS": 0xEA580C,
    "HR": 0x059669,
    "FINANCE": 0xD97706,
    "PAYROLL": 0xDC2626,
}

DEPT_COLOR_HEX = {
    "CEO": "#DC2626",
    "COO": "#4F46E5",
    "SALES": "#2563EB",
    "MARKETING": "#DB2777",
    "OPS": "#EA580C",
    "HR": "#059669",
    "FINANCE": "#D97706",
    "PAYROLL": "#DC2626",
}


def fmt_currency(val: float) -> str:
    return f"{int(round(val)):,}".replace(",", ".") + " VNĐ"


async def send_discord_embed(
    webhook_url: str,
    title: str,
    description: str,
    dept_code: str = "COO",
    fields: Optional[List[Dict[str, Any]]] = None,
    emit_toast: bool = True,
) -> Dict[str, Any]:
    """
    Gửi thẻ báo cáo Discord Rich Embed phân màu theo phòng ban và phát sự kiện Toast thông báo nổi trên giao diện.
    """
    clean_url = (webhook_url or "").strip()
    timestamp_vn = now_vn().strftime("%d/%m/%Y %H:%M:%S")
    color_int = DEPT_DISCORD_COLORS.get(dept_code, 0x4F46E5)
    color_hex = DEPT_COLOR_HEX.get(dept_code, "#4F46E5")

    embed_obj: Dict[str, Any] = {
        "title": title,
        "description": description[:1900],
        "color": color_int,
        "fields": fields or [],
        "footer": {
            "text": f"SmartTravel AI-ERP • Hoàn thành lúc {timestamp_vn} (GMT+7)",
        },
    }

    payload = {
        "username": "SmartTravel AI-ERP Bot",
        "embeds": [embed_obj],
    }

    if not clean_url:
        result = {
            "sent": False,
            "simulated": True,
            "http_status": 0,
            "status_text": "Chế độ Xem trước (Chưa cấu hình Discord Webhook URL)",
            "title": title,
            "summary": description[:240],
            "color_hex": color_hex,
            "timestamp": timestamp_vn,
            "embed": embed_obj,
        }
        if emit_toast:
            await event_bus.broadcast("discord_toast", result)
        return result

    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(clean_url, json=payload)
            ok = resp.status_code in (200, 204)
            result = {
                "sent": ok,
                "simulated": False,
                "http_status": resp.status_code,
                "status_text": f"HTTP {resp.status_code} - Đã gửi Discord thành công" if ok else f"HTTP {resp.status_code} - Lỗi Webhook",
                "title": title,
                "summary": description[:240],
                "color_hex": color_hex,
                "timestamp": timestamp_vn,
                "embed": embed_obj,
            }
    except Exception as exc:
        result = {
            "sent": False,
            "simulated": False,
            "http_status": 503,
            "status_text": f"Không thể kết nối Discord ({type(exc).__name__})",
            "title": title,
            "summary": description[:240],
            "color_hex": color_hex,
            "timestamp": timestamp_vn,
            "embed": embed_obj,
        }

    if emit_toast:
        await event_bus.broadcast("discord_toast", result)
    return result
