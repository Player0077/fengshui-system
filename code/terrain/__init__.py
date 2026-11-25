# 风水系统 · 形势峦头（地形）模块
"""Terrain module: DEM + geocoding + point elevation + review workflow.

入口坐标系约定（全模块统一）：
- 对外入口只收 WGS-84 经纬度；高德底图展示用 GCJ-02，换算只在服务端做（coords.py）。
- 系统只输出“疑似”走向 + 高程剖面，不自动判定龙脉吉凶，不自动定穴。
- 未经人工复核的内容不进正式报告（review.py）。
"""
from .coords import gcj02_to_wgs84, wgs84_to_gcj02
from .review import ReviewRecord, ReviewStore

__all__ = ["gcj02_to_wgs84", "wgs84_to_gcj02", "ReviewRecord", "ReviewStore"]
