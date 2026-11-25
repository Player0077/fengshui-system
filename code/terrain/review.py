"""人工复核流程（三段，MODULE_PLAN.md §4）。

三段：
1. 系统给：疑似龙脉走向（DEM 提取的山脊线，一律标“疑似”）+ 高程剖面
   + 底图叠加 + 形势关注清单（9 子项，见 MODULE_PLAN.md §3.3）。
2. 人确认：主脉是哪一条、来龙去脉是否成立、水口位置、明堂/案山/朝山
   是否成立、砂水形态、煞气布局是否存在、财运穴位候选区是否成立。
   结穴不由系统定，只由人在“大势参考 + 人工标注入口”里标注。
3. 复核后才进正式报告：只有 status="已复核" 的项才能进报告；其余
   （含全部“疑似”）只留在“待复核”区。

状态机：疑似 -> 已复核 / 已驳回；已复核 -> 已驳回（可追溯，不可删除记录）。
记录字段：item_id、item_kind（ridge / lailong / shuikou / shashui /
mingtang / anshan / shaqi / caiyun / jiexue）、decision、reviewer、
reviewed_at、note。
硬性 guard：
- 结穴（jiexue）系统永远不能生成候选、不能自动确认：30 米 DEM 看不了
  小区级结穴；结穴记录只允许人工标注（source 必须为 "human_annotation"）。
- report_items() 只返回已复核项；未复核项调用即报错或被排除，不得混入报告。
"""
import json
import sqlite3
from dataclasses import asdict, dataclass
from datetime import datetime, timezone
from pathlib import Path

DEFAULT_DB = Path(__file__).resolve().parent / "cache" / "terrain_cache.sqlite3"

ITEM_KINDS = {"ridge", "lailong", "shuikou", "shashui", "mingtang",
              "anshan", "shaqi", "caiyun", "jiexue"}
DECISIONS = {"confirmed", "rejected"}  # 确认 / 驳回


class ReviewError(RuntimeError):
    pass


@dataclass
class ReviewRecord:
    item_id: str
    item_kind: str
    status: str  # 疑似 / 已复核 / 已驳回
    reviewer: str | None = None
    reviewed_at: str | None = None
    note: str = ""
    source: str = "system_suspect"  # system_suspect | human_annotation


class ReviewStore:
    """复核记录存 SQLite（与缓存同库不同表），可追溯：谁、何时、确认了什么。"""

    def __init__(self, db_path: Path | None = None):
        self.db_path = Path(db_path) if db_path else DEFAULT_DB
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        with sqlite3.connect(str(self.db_path)) as c:
            c.execute("""CREATE TABLE IF NOT EXISTS terrain_review (
                item_id TEXT PRIMARY KEY, item_kind TEXT NOT NULL, status TEXT NOT NULL,
                reviewer TEXT, reviewed_at TEXT, note TEXT, source TEXT NOT NULL)""")

    def register_suspect(self, item_id: str, item_kind: str) -> ReviewRecord:
        """系统登记一条疑似项（初始状态一律“疑似”）。结穴不允许系统登记。"""
        if item_kind not in ITEM_KINDS:
            raise ReviewError(f"未知的形势子项：{item_kind}")
        if item_kind == "jiexue":
            raise ReviewError("结穴不能由系统登记：30 米 DEM 看不了小区级结穴，"
                              "结穴只允许人工标注（annotate_jiexue）")
        rec = ReviewRecord(item_id, item_kind, "疑似")
        with sqlite3.connect(str(self.db_path)) as c:
            c.execute("INSERT OR IGNORE INTO terrain_review VALUES (?,?,?,?,?,?,?)",
                      (rec.item_id, rec.item_kind, rec.status, None, None, "", "system_suspect"))
        return self.get(item_id)

    def annotate_jiexue(self, item_id: str, reviewer: str, note: str) -> ReviewRecord:
        """人工标注结穴候选区（只留标注入口，不作系统判定；标注本身仍是“疑似”，
        须另行复核确认才能进报告）。"""
        rec = ReviewRecord(item_id, "jiexue", "疑似", note=note, source="human_annotation")
        with sqlite3.connect(str(self.db_path)) as c:
            c.execute("INSERT OR REPLACE INTO terrain_review VALUES (?,?,?,?,?,?,?)",
                      (rec.item_id, rec.item_kind, rec.status, None, None, note, "human_annotation"))
        return rec

    def review(self, item_id: str, decision: str, reviewer: str, note: str = "") -> ReviewRecord:
        """人复核：decision 为 confirmed（进报告）或 rejected（驳回）。"""
        if decision not in DECISIONS:
            raise ReviewError(f"decision 只能是 {sorted(DECISIONS)}，收到：{decision}")
        if not reviewer.strip():
            raise ReviewError("复核人不能为空（可追溯要求）")
        rec = self.get(item_id)
        if rec is None:
            raise ReviewError(f"复核项不存在：{item_id}（须先由系统登记或人工标注）")
        rec.status = "已复核" if decision == "confirmed" else "已驳回"
        rec.reviewer, rec.reviewed_at, rec.note = (
            reviewer, datetime.now(timezone.utc).isoformat(), note)
        with sqlite3.connect(str(self.db_path)) as c:
            c.execute("UPDATE terrain_review SET status=?, reviewer=?, reviewed_at=?, note=? "
                      "WHERE item_id=?", (rec.status, rec.reviewer, rec.reviewed_at, rec.note, item_id))
        return rec

    def get(self, item_id: str) -> ReviewRecord | None:
        with sqlite3.connect(str(self.db_path)) as c:
            row = c.execute("SELECT * FROM terrain_review WHERE item_id=?", (item_id,)).fetchone()
        return ReviewRecord(*row) if row else None

    def pending(self) -> list[ReviewRecord]:
        """待复核区：全部“疑似”项（不进报告）。"""
        with sqlite3.connect(str(self.db_path)) as c:
            rows = c.execute("SELECT * FROM terrain_review WHERE status='疑似'").fetchall()
        return [ReviewRecord(*r) for r in rows]

    def report_items(self) -> list[ReviewRecord]:
        """正式报告准入清单：只含“已复核”项。未复核/已驳回一律不在内。"""
        with sqlite3.connect(str(self.db_path)) as c:
            rows = c.execute("SELECT * FROM terrain_review WHERE status='已复核'").fetchall()
        return [ReviewRecord(*r) for r in rows]

    def to_json(self, records: list[ReviewRecord]) -> str:
        return json.dumps([asdict(r) for r in records], ensure_ascii=False, indent=2)
