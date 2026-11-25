"""密钥配置：只读环境变量或本地配置文件，代码里只留占位，绝不写真实 Key。

优先级：环境变量 > 配置文件 > 报错（MissingKeyError，附配置指引）。
配置文件默认位置：~/.config/fengshui/terrain.json（不要放进仓库）。
配置文件格式示例（只写占位，不要填真实 Key）：
    {"amap_key": "YOUR_AMAP_KEY_HERE", "opentopography_key": "YOUR_OPENTOPOGRAPHY_KEY_HERE"}

环境变量：
    AMAP_API_KEY             高德 Web 服务 Key（个人认证 15 万次/月，1 年免费权益）
    OPENTOPOGRAPHY_API_KEY   OpenTopography 免费 Key（点查单点高程用）
"""
import json
import os
from pathlib import Path

ENV_AMAP = "AMAP_API_KEY"
ENV_OPENTOPO = "OPENTOPOGRAPHY_API_KEY"
DEFAULT_CONFIG_PATH = Path.home() / ".config" / "fengshui" / "terrain.json"

_PLACEHOLDERS = {"", "YOUR_AMAP_KEY_HERE", "YOUR_OPENTOPOGRAPHY_KEY_HERE", "xxx", "TODO"}


class MissingKeyError(RuntimeError):
    """Key 未配置。消息只写配置方式，不回显任何 Key 内容。"""


def _from_config_file(path: Path | None) -> dict:
    p = path or DEFAULT_CONFIG_PATH
    if not p.exists():
        return {}
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
    except (json.JSONDecodeError, OSError):
        return {}
    return data if isinstance(data, dict) else {}


def _clean(value: str | None) -> str | None:
    if value is None:
        return None
    v = str(value).strip()
    return v if v and v not in _PLACEHOLDERS else None


def get_amap_key(config_path: Path | None = None) -> str:
    """返回高德 Key；未配置时抛 MissingKeyError（不含 Key 内容）。"""
    key = _clean(os.environ.get(ENV_AMAP)) or _clean(_from_config_file(config_path).get("amap_key"))
    if not key:
        raise MissingKeyError(
            "高德 Key 未配置：设置环境变量 AMAP_API_KEY，或在 "
            "~/.config/fengshui/terrain.json 里写 amap_key（Key 从高德开放平台个人认证申请，"
            "不要把 Key 写进代码或仓库）。"
        )
    return key


def get_opentopography_key(config_path: Path | None = None) -> str:
    """返回 OpenTopography 免费 Key；未配置时抛 MissingKeyError。"""
    key = _clean(os.environ.get(ENV_OPENTOPO)) or _clean(_from_config_file(config_path).get("opentopography_key"))
    if not key:
        raise MissingKeyError(
            "OpenTopography Key 未配置：设置环境变量 OPENTOPOGRAPHY_API_KEY，或在 "
            "~/.config/fengshui/terrain.json 里写 opentopography_key（免费 Key 在 "
            "OpenTopography 个人资料页申请，不要把 Key 写进代码或仓库）。"
        )
    return key


def key_configured(which: str, config_path: Path | None = None) -> bool:
    """只返回是否已配置（布尔值），不返回 Key 本身。"""
    try:
        if which == "amap":
            get_amap_key(config_path)
        elif which == "opentopography":
            get_opentopography_key(config_path)
        else:
            raise ValueError(f"unknown key name: {which}")
    except MissingKeyError:
        return False
    return True
