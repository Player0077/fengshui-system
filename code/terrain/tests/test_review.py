"""人工复核流程测试（状态机 + guard；不碰真实报告）。"""
import pytest

from terrain.review import ReviewError, ReviewStore


@pytest.fixture()
def store(tmp_path):
    return ReviewStore(tmp_path / "review.sqlite3")


def test_suspect_not_in_report_until_reviewed(store):
    store.register_suspect("ridge-001", "ridge")
    assert store.pending()[0].item_id == "ridge-001"
    assert store.report_items() == []  # 未复核不进报告
    store.review("ridge-001", "confirmed", reviewer="复核人甲", note="主脉确认")
    assert [r.item_id for r in store.report_items()] == ["ridge-001"]
    assert store.pending() == []


def test_rejected_not_in_report(store):
    store.register_suspect("ridge-002", "ridge")
    store.review("ridge-002", "rejected", reviewer="复核人甲", note="非主脉")
    assert store.report_items() == []
    assert store.get("ridge-002").status == "已驳回"


def test_review_requires_reviewer_and_known_item(store):
    store.register_suspect("ridge-003", "ridge")
    with pytest.raises(ReviewError):
        store.review("ridge-003", "confirmed", reviewer="  ")
    with pytest.raises(ReviewError):
        store.review("ridge-404", "confirmed", reviewer="复核人甲")
    with pytest.raises(ReviewError):
        store.review("ridge-003", "maybe", reviewer="复核人甲")


def test_jiexue_cannot_be_system_registered(store):
    with pytest.raises(ReviewError):
        store.register_suspect("jiexue-001", "jiexue")
    # 只允许人工标注，且标注本身仍是“疑似”，不进报告
    rec = store.annotate_jiexue("jiexue-001", reviewer="复核人甲", note="人工标注候选区")
    assert rec.status == "疑似" and rec.source == "human_annotation"
    assert store.report_items() == []
    store.review("jiexue-001", "confirmed", reviewer="复核人甲")
    assert [r.item_id for r in store.report_items()] == ["jiexue-001"]
