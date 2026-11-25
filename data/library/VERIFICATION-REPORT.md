# 断语库出处核对报告（2026-11-25）

范围：`data/library/` 四库 206 条（飞星 81、格局 10、八宅 64、九星/流年/择日 51）。样本 `data/samples/flying-stars-10.json` 不在本轮内，status 未改。逐条机器可读判定见同目录 `verification-results.json`。

## 总览

- 判定完成 206/206（CEO 复核后）：verified 34、revise_verified 96、keep_pending 76、revise_pending 0。
- status_after：verified 130、待核对 76。numeric_check：206 条全 pass。

| type | verified | 待核对 |
|---|---:|---:|
| flying_star | 49 | 32 |
| pattern | 6 | 4 |
| bazhai | 64 | 0 |
| nine_star | 4 | 5 |
| annual | 7 | 12 |
| zeri | 0 | 23 |

## 口径与方法

- 先试核 1 条（FS-14 一四同宫）：数值 pass、组合称谓无篇章级原文支持，保持待核对；确认字段口径与来源门槛后按 claim 簇扩大并发（星性/组合称谓、八宅、格局、流年、择日、飞星数值六簇），失败只补缺失项，检查点保留。
- 每条分开核 numeric_check（REPORT/G6/引擎重算）与 source_check（古籍原文）。verified 必须有 book+chapter+quote_short+locator+supports_claim；现代网页仅作线索；查不到篇章不 verified，不编页码/篇章/断语。
- text 中范围限定句（“须结合…不可单凭…以实地勘察为准”“不作吉凶分数”）与数值陈述句不要求古籍出处，分别按方法论限定与 numeric_check 处理；实质断语断言逐项须有原文支持，部分支持则改写删无据子断言（80–150 字）。
- verified 仅指该条出处原文核对通过（G11 口径），不代表产品已验证准确。G9 命卦外部对照、G1 许可证澄清仍未绿；G11 全量出处未满（76 条待核对），未全绿。
- manager 复核状态：说卦、沈氏卷一、安居金镜、八宅明镜星煞吉凶、协纪卷十八转录页已亲核引文；360doc 玄空秘旨/飞星赋转录页 manager 复开抓取失败，相关引文按 worker 核对结果采用，待 CEO 复核再开（见来源清单标注）。
- CEO 复核（2026-11-25）：360doc 三个定位（玄空秘旨、飞星赋、紫白诀）在 CEO 网络均连接重置，无法再开。《飞星赋》引文（“二黑在一二运为天医。余运为病符”“青楼染疾。只因七弼同黄”“黑黄兮酿疾堪伤”）与《紫白诀》引文（“下元七八九。各管二十年”）经搜索索引逐字佐证；《玄空秘旨》九星应验引文未获佐证。据此：42 条有断言仅靠玄空秘旨引文支持的条目降回待核对（见缺口清单 CEO 复核降级项）；30 条的玄空秘旨依赖可由飞星赋同义引文覆盖，保持 verified 且 source 已移除玄空秘旨。降级后 verified 130、待核对 76。

## 来源清单

| 古籍 | 篇章 | 引用条目数 | 复核状态 |
|---|---|---:|---|
| 《八宅明镜》 | 卷上 星煞吉凶 | 64 | manager 已复开转录页亲核引文 |
| 《周易·说卦传》 | 第十一章 | 34 | manager 已复开转录页亲核引文 |
| 《安居金镜》 | 卷四 第一变 生气图 | 8 | manager 已复开转录页亲核引文 |
| 《安居金镜》 | 卷四 第七变 绝命图 | 8 | manager 已复开转录页亲核引文 |
| 《安居金镜》 | 卷四 第三变 延年图 | 8 | manager 已复开转录页亲核引文 |
| 《安居金镜》 | 卷四 第二变 五鬼图 | 8 | manager 已复开转录页亲核引文 |
| 《安居金镜》 | 卷四 第五变 祸害图 | 8 | manager 已复开转录页亲核引文 |
| 《安居金镜》 | 卷四 第八变 伏位图 | 8 | manager 已复开转录页亲核引文 |
| 《安居金镜》 | 卷四 第六变 天医图 | 8 | manager 已复开转录页亲核引文 |
| 《安居金镜》 | 卷四 第四变 六煞图 | 8 | manager 已复开转录页亲核引文 |
| 《安居金镜》 | 卷四（紫白之序） | 53 | manager 已复开转录页亲核引文 |
| 《沈氏玄空学》 | 卷一「论七星打劫」 | 4 | manager 已复开转录页亲核引文 |
| 《沈氏玄空学》 | 卷一「论夫妇合十」 | 1 | manager 已复开转录页亲核引文 |
| 《沈氏玄空学》 | 卷一「论夫妇合十」志伊案 | 1 | manager 已复开转录页亲核引文 |
| 《沈氏玄空学》 | 卷一「论起星」 | 3 | manager 已复开转录页亲核引文 |
| 《沈氏玄空学》 | 卷一「论阴阳零正」 | 1 | manager 已复开转录页亲核引文 |
| 《沈氏玄空学》 | 卷四「九宫挨星掌诀」 | 21 | manager 已复开转录页亲核引文 |
| 《沈氏玄空学》 | 卷四「天元乾山巽向挨星图」 | 1 | manager 已复开转录页亲核引文 |
| 《沈氏玄空学》 | 卷四「天元子山午向挨星图」 | 1 | manager 已复开转录页亲核引文 |
| 《沈氏玄空学》 | 卷四「天元艮山坤向挨星图」 | 1 | manager 已复开转录页亲核引文 |
| 《阳宅三要》 | 卷一 大游年歌·八门套九星 | 64 | worker 已核 |
| 周易·说卦传 | 第七章 | 19 | worker 已核 |
| 周易·说卦传 | 第十一章 | 36 | worker 已核 |
| 玄空秘旨 | 九星应验 | 84 | worker 已核 |
| 紫白诀 | 上篇 | 4 | worker 已核 |
| 钦定协纪辨方书 | 卷三·义例一·太岁 | 1 | worker 已核 |
| 钦定协纪辨方书 | 卷三·义例一·岁煞及五兵总图 | 1 | worker 已核 |
| 钦定协纪辨方书 | 卷三·义例一·岁破大耗 | 1 | worker 已核 |
| 钦定协纪辨方书 | 卷十八·年表五（甲辰至癸丑）·丙午条 | 3 | worker 已核 |
| 飞星赋 | 第三段（黑黄兮酿疾堪伤注） | 19 | worker 已核 |
| 飞星赋 | 第二段（青楼染疾注） | 19 | worker 已核 |

## 逐条结果表

| id | decision | source_after | numeric | 证据定位（首项） |
|---|---|---|---|---|
| FS-11 | keep_pending | 《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-12 | keep_pending | 《玄空秘旨》九星应验；《飞星赋》第三段（黑黄兮酿疾堪伤注） | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-13 | keep_pending | 《玄空秘旨》九星应验；《周易·说卦传》第七章、第十一章 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-14 | keep_pending | 《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-15 | keep_pending | 《玄空秘旨》九星应验；《飞星赋》第二段（青楼染疾注） | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-16 | keep_pending | 《玄空秘旨》九星应验；《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-17 | keep_pending | 《玄空秘旨》九星应验；《周易·说卦传》第十一章 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-18 | keep_pending | 《玄空秘旨》九星应验；《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-19 | keep_pending | 《玄空秘旨》九星应验；《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-20 | keep_pending | 《飞星赋》第三段（黑黄兮酿疾堪伤注）；《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-21 | revise_verified | 《飞星赋》第三段（黑黄兮酿疾堪伤注） | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-22 | revise_verified | 《飞星赋》第三段（黑黄兮酿疾堪伤注）；《周易·说卦传》第七章、第十一章 | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-23 | keep_pending | 《飞星赋》第三段（黑黄兮酿疾堪伤注）；《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-24 | revise_verified | 《飞星赋》第三段（黑黄兮酿疾堪伤注）；《飞星赋》第二段（青楼染疾注） | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-25 | revise_verified | 《飞星赋》第三段（黑黄兮酿疾堪伤注）；《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」 | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-26 | revise_verified | 《飞星赋》第三段（黑黄兮酿疾堪伤注）；《周易·说卦传》第十一章 | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-27 | revise_verified | 《飞星赋》第三段（黑黄兮酿疾堪伤注）；《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-28 | revise_verified | 《飞星赋》第三段（黑黄兮酿疾堪伤注）；《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-29 | keep_pending | 《周易·说卦传》第七章、第十一章；《玄空秘旨》九星应验 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-30 | revise_verified | 《周易·说卦传》第七章、第十一章；《飞星赋》第三段（黑黄兮酿疾堪伤注） | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-31 | revise_verified | 《周易·说卦传》第七章、第十一章 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-32 | keep_pending | 《周易·说卦传》第七章、第十一章；《玄空秘旨》九星应验 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-33 | revise_verified | 《周易·说卦传》第七章、第十一章；《飞星赋》第二段（青楼染疾注） | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-34 | revise_verified | 《周易·说卦传》第七章、第十一章；《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-35 | revise_verified | 《周易·说卦传》第七章、第十一章；《周易·说卦传》第十一章 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-36 | revise_verified | 《周易·说卦传》第七章、第十一章；《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-37 | revise_verified | 《周易·说卦传》第七章、第十一章；《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-38 | keep_pending | 《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-39 | keep_pending | 《玄空秘旨》九星应验；《飞星赋》第三段（黑黄兮酿疾堪伤注） | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-40 | keep_pending | 《玄空秘旨》九星应验；《周易·说卦传》第七章、第十一章 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-41 | keep_pending | 《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-42 | keep_pending | 《玄空秘旨》九星应验；《飞星赋》第二段（青楼染疾注） | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-43 | keep_pending | 《玄空秘旨》九星应验；《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-44 | keep_pending | 《玄空秘旨》九星应验；《周易·说卦传》第十一章 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-45 | keep_pending | 《玄空秘旨》九星应验；《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-46 | keep_pending | 《玄空秘旨》九星应验；《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.360doc.cn/article/7442455_423872875.html |
| FS-47 | keep_pending | 《飞星赋》第二段（青楼染疾注）；《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-48 | revise_verified | 《飞星赋》第二段（青楼染疾注）；《飞星赋》第三段（黑黄兮酿疾堪伤注） | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-49 | revise_verified | 《飞星赋》第二段（青楼染疾注）；《周易·说卦传》第七章、第十一章 | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-50 | keep_pending | 《飞星赋》第二段（青楼染疾注）；《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-51 | revise_verified | 《飞星赋》第二段（青楼染疾注） | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-52 | revise_verified | 《飞星赋》第二段（青楼染疾注）；《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」 | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-53 | revise_verified | 《飞星赋》第二段（青楼染疾注）；《周易·说卦传》第十一章 | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-54 | revise_verified | 《飞星赋》第二段（青楼染疾注）；《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-55 | revise_verified | 《飞星赋》第二段（青楼染疾注）；《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.360doc.cn/article/547411_49779808.html |
| FS-56 | keep_pending | 《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」；《玄空秘旨》九星应验 | pass | https://www.shidianguji.com/book/CADAL02094267/chapter/1lb2gfkfwwoir 卷四L346 |
| FS-57 | revise_verified | 《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」；《飞星赋》第三段（黑黄兮酿疾堪伤注） | pass | https://www.shidianguji.com/book/CADAL02094267/chapter/1lb2gfkfwwoir 卷四L346 |
| FS-58 | revise_verified | 《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」；《周易·说卦传》第七章、第十一章 | pass | https://www.shidianguji.com/book/CADAL02094267/chapter/1lb2gfkfwwoir 卷四L346 |
| FS-59 | keep_pending | 《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」；《玄空秘旨》九星应验 | pass | https://www.shidianguji.com/book/CADAL02094267/chapter/1lb2gfkfwwoir 卷四L346 |
| FS-60 | revise_verified | 《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」；《飞星赋》第二段（青楼染疾注） | pass | https://www.shidianguji.com/book/CADAL02094267/chapter/1lb2gfkfwwoir 卷四L346 |
| FS-61 | revise_verified | 《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」 | pass | https://www.shidianguji.com/book/CADAL02094267/chapter/1lb2gfkfwwoir 卷四L346 |
| FS-62 | revise_verified | 《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」；《周易·说卦传》第十一章 | pass | https://www.shidianguji.com/book/CADAL02094267/chapter/1lb2gfkfwwoir 卷四L346 |
| FS-63 | revise_verified | 《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」；《周易·说卦传》第十一章 | pass | https://www.shidianguji.com/book/CADAL02094267/chapter/1lb2gfkfwwoir 卷四L346 |
| FS-64 | revise_verified | 《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」；《周易·说卦传》第十一章 | pass | https://www.shidianguji.com/book/CADAL02094267/chapter/1lb2gfkfwwoir 卷四L346 |
| FS-65 | keep_pending | 《周易·说卦传》第十一章；《玄空秘旨》九星应验 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-66 | revise_verified | 《周易·说卦传》第十一章；《飞星赋》第三段（黑黄兮酿疾堪伤注） | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-67 | revise_verified | 《周易·说卦传》第十一章；《周易·说卦传》第七章、第十一章 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-68 | keep_pending | 《周易·说卦传》第十一章；《玄空秘旨》九星应验 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-69 | revise_verified | 《周易·说卦传》第十一章；《飞星赋》第二段（青楼染疾注） | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-70 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-71 | revise_verified | 《周易·说卦传》第十一章 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-72 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-73 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.eee-learning.com/book/juicy-ch10 |
| FS-74 | keep_pending | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《玄空秘旨》九星应验 | pass | https://www.eee-learning.com/book/juicy-ch10 L106 |
| FS-75 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《飞星赋》第三段（黑黄兮酿疾堪伤注） | pass | https://www.eee-learning.com/book/juicy-ch10 L106 |
| FS-76 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《周易·说卦传》第七章、第十一章 | pass | https://www.eee-learning.com/book/juicy-ch10 L106 |
| FS-77 | keep_pending | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《玄空秘旨》九星应验 | pass | https://www.eee-learning.com/book/juicy-ch10 L106 |
| FS-78 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《飞星赋》第二段（青楼染疾注） | pass | https://www.eee-learning.com/book/juicy-ch10 L106 |
| FS-79 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」 | pass | https://www.eee-learning.com/book/juicy-ch10 L106 |
| FS-80 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.eee-learning.com/book/juicy-ch10 L106 |
| FS-81 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.eee-learning.com/book/juicy-ch10 L106 |
| FS-82 | verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.eee-learning.com/book/juicy-ch10 L106 |
| FS-83 | keep_pending | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《玄空秘旨》九星应验 | pass | https://www.eee-learning.com/book/juicy-ch10 L102 |
| FS-84 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《飞星赋》第三段（黑黄兮酿疾堪伤注） | pass | https://www.eee-learning.com/book/juicy-ch10 L102 |
| FS-85 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《周易·说卦传》第七章、第十一章 | pass | https://www.eee-learning.com/book/juicy-ch10 L102 |
| FS-86 | keep_pending | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《玄空秘旨》九星应验 | pass | https://www.eee-learning.com/book/juicy-ch10 L102 |
| FS-87 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《飞星赋》第二段（青楼染疾注） | pass | https://www.eee-learning.com/book/juicy-ch10 L102 |
| FS-88 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」 | pass | https://www.eee-learning.com/book/juicy-ch10 L102 |
| FS-89 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.eee-learning.com/book/juicy-ch10 L102 |
| FS-90 | verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.eee-learning.com/book/juicy-ch10 L102 |
| FS-91 | revise_verified | 《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序） | pass | https://www.eee-learning.com/book/juicy-ch10 L102 |
| FS-92 | revise_verified | 《沈氏玄空学》卷一「论起星」「论夫妇合十」志伊案、卷四「天元乾山巽向挨星图」 | pass | https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533 |
| FS-93 | revise_verified | 《沈氏玄空学》卷一「论起星」 | pass | https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533 |
| FS-94 | revise_verified | 《沈氏玄空学》卷一「论起星」；卷四「九宫挨星掌诀」 | pass | https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533 |
| FS-95 | keep_pending | 《沈氏玄空学》卷四「九宫挨星掌诀」 | pass | https://www.diancangwang.cn/xuanxuewushu/f6f37803664b/90b563d9cb41.html |
| FS-96 | keep_pending | 待核对 | pass | https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533 |
| FS-97 | keep_pending | 待核对 | pass | — |
| FS-98 | revise_verified | 《沈氏玄空学》卷一「论夫妇合十」；卷四挨星图各山头注 | pass | https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533 |
| FS-99 | revise_verified | 《沈氏玄空学》卷一「论七星打劫」 | pass | https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533 |
| FS-100 | keep_pending | 待核对 | pass | https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533 |
| FS-101 | revise_verified | 《沈氏玄空学》卷一「论七星打劫」；卷四「天元艮山坤向挨星图」 | pass | https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533 |
| BZ-01 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-02 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-03 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-04 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-05 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-06 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-07 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-08 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-09 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-10 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-11 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-12 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-13 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-14 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-15 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-16 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-17 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-18 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-19 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-20 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-21 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-22 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-23 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-24 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-25 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-26 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-27 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-28 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-29 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-30 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-31 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-32 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-33 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-34 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-35 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-36 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-37 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-38 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-39 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-40 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-41 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-42 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-43 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-44 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-45 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-46 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-47 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-48 | revise_verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-49 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-50 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-51 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-52 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-53 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-54 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-55 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-56 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-57 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-58 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-59 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-60 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-61 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-62 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-63 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| BZ-64 | verified | 《阳宅三要》卷一 大游年歌·八门套九星 | pass | 光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca |
| NS-01 | keep_pending | 《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| NS-02 | revise_verified | 《飞星赋》第三段（黑黄兮酿疾堪伤注） | pass | https://www.360doc.cn/article/547411_49779808.html |
| NS-03 | keep_pending | 《周易·说卦传》第七章；《玄空秘旨》九星应验 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| NS-04 | keep_pending | 《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| NS-05 | revise_verified | 《飞星赋》第二段（青楼染疾注） | pass | https://www.360doc.cn/article/547411_49779808.html |
| NS-06 | revise_verified | 《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」 | pass | https://www.shidianguji.com/book/CADAL02094267/chapter/1lb2gfkfwwoir 卷四L346 |
| NS-07 | revise_verified | 《周易·说卦传》第十一章 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| NS-08 | keep_pending | 《紫白诀》上篇；《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/43439688_965185174.html |
| NS-09 | keep_pending | 《紫白诀》上篇；《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/43439688_965185174.html |
| NS-10 | keep_pending | 《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| NS-11 | revise_verified | 《飞星赋》第三段（黑黄兮酿疾堪伤注） | pass | https://www.360doc.cn/article/547411_49779808.html |
| NS-12 | keep_pending | 《周易·说卦传》第七章；《玄空秘旨》九星应验 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| NS-13 | keep_pending | 《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/7442455_423872875.html |
| NS-14 | revise_verified | 《飞星赋》第二段（青楼染疾注） | pass | https://www.360doc.cn/article/547411_49779808.html |
| NS-15 | revise_verified | 《安居金镜》卷四（紫白之序）；《沈氏玄空学》卷四「九宫挨星掌诀」 | pass | https://www.shidianguji.com/book/CADAL02094267/chapter/1lb2gfkfwwoir 卷四L346 |
| NS-16 | revise_verified | 《周易·说卦传》第十一章 | pass | https://www.eee-learning.com/book/juicy-ch10 |
| NS-17 | keep_pending | 《紫白诀》上篇；《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/43439688_965185174.html |
| NS-18 | keep_pending | 《紫白诀》上篇；《玄空秘旨》九星应验 | pass | https://www.360doc.cn/article/43439688_965185174.html |
| NS-19 | keep_pending | 待核对 | pass | — |
| NS-20 | keep_pending | 待核对 | pass | — |
| NS-21 | keep_pending | 待核对 | pass | — |
| NS-22 | keep_pending | 待核对 | pass | — |
| NS-23 | keep_pending | 待核对 | pass | — |
| NS-24 | revise_verified | 《钦定协纪辨方书》卷三义例一·太岁；卷十八年表五·丙午条 | pass | 维基文库四库全书本卷十八 https://zh.wikisource.org/wiki/%E6%AC%BD%E5%AE%9A%E5%8D%94%E7%B4%80%E8%BE%A8%E6%96%B9%E6%9B%B8_(%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC)/%E5%8D%B718 |
| NS-25 | revise_verified | 《钦定协纪辨方书》卷三义例一·岁破大耗；卷十八年表五·丙午条 | pass | 卷三义例一·岁破大耗 https://iching10.com/yili/ |
| NS-26 | revise_verified | 《钦定协纪辨方书》卷三义例一·劫煞/灾煞/岁煞/五兵总图；卷十八年表五·丙午条 | pass | 卷三义例一·岁煞/五兵总图 https://iching10.com/yili/ |
| NS-27 | keep_pending | 待核对 | pass | — |
| NS-28 | keep_pending | 待核对 | pass | — |
| NS-29 | keep_pending | 待核对 | pass | — |
| NS-30 | keep_pending | 待核对 | pass | — |
| NS-31 | keep_pending | 待核对 | pass | — |
| NS-32 | keep_pending | 待核对 | pass | — |
| NS-33 | keep_pending | 待核对 | pass | — |
| NS-34 | keep_pending | 待核对 | pass | — |
| NS-35 | keep_pending | 待核对 | pass | — |
| NS-36 | keep_pending | 待核对 | pass | — |
| NS-37 | keep_pending | 待核对 | pass | — |
| NS-38 | keep_pending | 待核对 | pass | — |
| NS-39 | keep_pending | 待核对 | pass | — |
| NS-40 | keep_pending | 待核对 | pass | — |
| NS-41 | keep_pending | 待核对 | pass | — |
| NS-42 | keep_pending | 待核对 | pass | — |
| NS-43 | keep_pending | 待核对 | pass | — |
| NS-44 | keep_pending | 待核对 | pass | — |
| NS-45 | keep_pending | 待核对 | pass | — |
| NS-46 | keep_pending | 待核对 | pass | — |
| NS-47 | keep_pending | 待核对 | pass | — |
| NS-48 | keep_pending | 待核对 | pass | — |
| NS-49 | keep_pending | 待核对 | pass | — |
| NS-50 | keep_pending | 待核对 | pass | — |
| NS-51 | keep_pending | 待核对 | pass | — |

## 未核实缺口清单（76 条待核对）

- FS-95（pattern）：现有source只证明五入中逆飞规则；'山星反吟'术语及'五入中逆飞即反吟'的定义未见沈氏原文支持，该定义见于现代Skill口径与G6 §4.5推导，非古籍原文。；沈氏反伏吟另有所指：卷四分金表以山向飞星配卦与先天卦爻互校论反伏吟，挨星图各山头注所列犯反伏吟之运（如乾巽四六运、艮坤二五八运）不含子午九运，与现代'五入中逆飞'定义对应未证。；卷二「论反吟伏吟」正文未取得可读转录，无法据以核对定义，缺口待补。
- FS-96（pattern）：正文断言经核均为裁决事实：Calc曾判上山下水、G6裁决Skill对Calc错且判定作废，均与G6 §4.5/§5一致。；但'九运下卦二十四山本无上山下水'依赖现代定义（当令山星到向、向星到坐），G6 §3.2所引为现代教材，§4.6明言未考证挨星图'犯上山'shorthand与现代术语对应；沈氏原文未定位到该定义及九运无此格的明文，故不能据裁决事实直接verified。；卷二「论上山下水到山到向」正文未取得可读转录，定义缺口待补。
- FS-97（pattern）：现代定义'五入中顺飞、与洛书元旦盘相同为伏吟'未见沈氏原文支持；沈氏反伏吟见卷四分金表卦爻互校语境及挨星图各山运别注记，与现代飞星伏吟定义对应未证。；卷二「论反吟伏吟」正文未取得可读转录，定义与成立条件缺口待补；现代网页定义只能作线索。
- FS-100（pattern）：'连珠'名目未见沈氏卷一、卷四原文；沈氏连数三数称三般卦且明言适用於零正两神，与现代'连珠三般卦（每宫运山向三星相连）'判据的对应未证。；现代网页对连珠的定义只能作线索，不能单独作为verified依据。
- NS-19（annual）：条目断言仅为依 REPORT 核对的现代流年分布事实，无古籍断语可核，不硬塞古籍出处；numeric pass 与 status 待核对并存。
- NS-20（annual）：条目断言仅为依 REPORT 核对的现代流年分布事实，无古籍断语可核，不硬塞古籍出处；numeric pass 与 status 待核对并存。
- NS-21（annual）：条目断言仅为依 REPORT 核对的现代流年分布事实，无古籍断语可核，不硬塞古籍出处；numeric pass 与 status 待核对并存。
- NS-22（annual）：条目断言仅为依 REPORT 核对的现代流年分布事实，无古籍断语可核，不硬塞古籍出处；numeric pass 与 status 待核对并存。
- NS-23（annual）：条目断言仅为依 REPORT 核对的现代流年分布全表，无古籍断语可核，不硬塞古籍出处；numeric pass 与 status 待核对并存。
- NS-27（annual）：条目为现代流年同参使用口径陈述，无古籍断语原文可逐字核对该口径，不硬塞古籍出处；numeric pass 与 status 待核对并存。
- NS-28（annual）：条目为现代软件计算分工与验证状态陈述，古籍无从核对，不硬塞古籍出处；numeric pass 与 status 待核对并存。
- NS-29（zeri）：11 类是 Skill zeri 模块的现代分类计数，条目未列类别名称，无从与《协纪辨方书》事项分类原文逐项对照；无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §2.1 覆盖矩阵择日行：fengshui.skill「✅ 11 类事项筛选 + 打分（依赖 lunar_python）」；REPORT §2.2 fengshui.skill 缺点④「择日只有 11 类事项」
- NS-30（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §1.1 历法依赖行（lunar_python>=1.4、2 月 4 日近似）；REPORT §3.5 F-6（单日查询直接失败并提示安装；命卦降级为 2 月 4 日近似立春）；REPORT §2.2 缺点②「择日与单日历法强依赖第三方 lunar_python」
- NS-31（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §2.1 择日行：Calc「只有单日通书，无筛选」；REPORT §1.1：Calc「自研 Meeus 引擎」
- NS-32（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.4 立春分年边界（INC-3）：00:00–03:59 返回丙午年、约 4 小时窗口；REPORT §3.5 INC-3/F-3：Skill 立春分年按日不按时刻
- NS-33（zeri）：§3.5 明细范围为 −10 至 +3 分钟（秋分 +3 为例外），text 的「偏早 2–10 分钟」沿用 REPORT §2.2/§5 简称，未把任何 Calc 时刻写成正确值。无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.5 INC-2/F-2：0/8 在 ±1 分钟内（−10 至 +3 分钟，偏早为主）；REPORT §2.2 缺点⑤「节气时刻系统性偏早 2–10 分钟（INC-2）」；REPORT §3.5 计数汇总：Calc 0/8 在 ±1 分钟内
- NS-34（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §5.6 形势峦头缺口（择日月历未完成）；REPORT §2.2 缺点④（11 类事项、无完整通书日历与择日月历）
- NS-35（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §5.8 验证缺口：替卦/流月/择日未验证、Calc 奇门未交叉核对
- NS-36（zeri）：打分算法与分值未见于 REPORT，无古籍择日打分原文可核；无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §2.1 择日行：11 类事项筛选 + 打分（依赖 lunar_python）
- NS-37（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §2.1 通书黄历行：Skill「⚠️ 单日信息（依赖 lunar_python）」、Calc「✅ 完整」；REPORT §2.1 择日行：Calc「只有单日通书，无筛选」
- NS-38（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §1.1 历法依赖行（2 月 4 日近似、每月 6 日近似）；REPORT §3.5 F-6（单日查询直接失败并提示安装）
- NS-39（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §6 G7 立春分年边界回归（五时刻、约 4 小时/约 7 分钟窗口待修）；REPORT §3.4：Calc 03:55–04:02 约 7 分钟窗口错划一年
- NS-40（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §6 G8 24 节气 HKO 全量核对（Skill 4/4、Calc 0/8、其余 15 个未核对）；REPORT §3.5 计数汇总：Skill 4/4、Calc 0/8 在 ±1 分钟内
- NS-41（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.4 节气表小寒行：HKO 1 月 5 日 16:23、Skill 未验证、Calc 1 月 5 日 16:18 −5 分钟
- NS-42（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.4 节气表大寒行：HKO 1 月 20 日 09:45、Skill 未验证、Calc 1 月 20 日 09:40 −5 分钟
- NS-43（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.4 节气表立春行：HKO 2 月 4 日 04:02、Skill 04:02:08 +8 秒、Calc 03:55 −7 分钟
- NS-44（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.4 节气表雨水行：HKO 2 月 18 日 23:52、Skill 23:51:56 −4 秒、Calc 23:45 −7 分钟
- NS-45（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.4 节气表春分行：HKO 3 月 20 日 22:46、Skill 22:45:59 −1 秒、Calc 22:36 −10 分钟；REPORT §3.4 注：春分 Skill 行月份「2 月 4 日」为分报告笔误
- NS-46（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.4 节气表夏至行：HKO 6 月 21 日 16:25、Skill 16:24:30 −30 秒、Calc 16:19 −6 分钟
- NS-47（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.4 节气表秋分行：HKO 9 月 23 日 08:05、Skill 未验证、Calc 08:08 +3 分钟
- NS-48（zeri）：无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.4 节气表冬至行：HKO 12 月 22 日 04:50、Skill 未验证、Calc 04:48 −2 分钟
- NS-49（zeri）：HKO 绝对时刻与 Calc 值未见于 REPORT，条目正确保持待核对、未由差 0 秒反推编造 HKO 时刻；G8 全量核对未绿。无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.4 注：惊蛰 Skill 3 月 5 日 21:59:00 与 HKO 差 0 秒
- NS-50（zeri）：具体时刻未见于 REPORT，须待 G8 全量核对后才可填值；无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.4 注：清明、小暑 Skill 值与旁证一致（HKO 原页未直接打开核对）；REPORT §6 G8：其余 15 个未核对
- NS-51（zeri）：具体时刻未见于 REPORT，须待 G8 全量核对后才可填值；无古籍断语可核：本条为现代历法核对事实/项目状态陈述，不得硬塞古籍出处；出处门禁 G11 未绿/未适用，故即使 numeric pass 仍保持待核对。 数值依据定位：REPORT §3.4 注：清明、小暑 Skill 值与旁证一致（HKO 原页未直接打开核对）；REPORT §6 G8：其余 15 个未核对

- FS-11（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-12（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-13（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-14（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-15（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-16（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-17（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-18（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-19（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-20（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-23（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-29（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-32（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-38（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-39（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-40（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-41（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-42（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-43（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-44（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-45（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-46（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-47（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-50（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-56（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-59（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-65（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-68（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-74（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-77（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-83（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- FS-86（flying_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- NS-01（nine_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- NS-03（nine_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- NS-04（nine_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- NS-08（nine_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- NS-09（nine_star）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- NS-10（annual）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- NS-12（annual）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- NS-13（annual）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- NS-17（annual）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。
- NS-18（annual）：CEO 复核降级——有断言仅靠《玄空秘旨》九星应验引文支持，该 360doc 定位在 CEO 复核时连接重置且搜索索引未佐证引文，按可追溯标准降回待核对；取得可再开的玄空秘旨原文定位后可恢复。

其他缺口：组合称谓 4 组（一四同宫、二三斗牛、二五交加、三七盗劫）无篇章级原文支持，相关 8 条已删称谓句改述通用星性，称谓本身仍待核对；《沈氏玄空学》卷二「论上山下水到山到向」「论反吟伏吟」「论一四同宫」可读转录未取得；命卦公式 G9 外部对照未做（八宅 verified 仅指游年对应）；Calc 许可证 G1 未澄清。

## G11 抽查 20 条可追溯清单

以下 20 条均可由 evidence locator 追溯到古籍原文（完整引文见 verification-results.json）：

- FS-81：《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）｜引文「艮为山，为径路，为小石，为门阙」｜https://www.eee-learning.com/book/juicy-ch10 L106
- FS-82：《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）｜引文「艮为山，为径路，为小石，为门阙」｜https://www.eee-learning.com/book/juicy-ch10 L106
- FS-90：《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）｜引文「离为火，为日，为电，为中女」｜https://www.eee-learning.com/book/juicy-ch10 L102
- FS-91：《周易·说卦传》第十一章；《安居金镜》卷四（紫白之序）｜引文「离为火，为日，为电，为中女」｜https://www.eee-learning.com/book/juicy-ch10 L102
- FS-92：《沈氏玄空学》卷一「论起星」「论夫妇合十」志伊案、卷四「天元乾山巽向挨星图」｜引文「时者，即旺山旺向之四十八局也」｜https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533
- FS-93：《沈氏玄空学》卷一「论起星」｜引文「本运令星双到山、或双到向」｜https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533
- FS-94：《沈氏玄空学》卷一「论起星」；卷四「九宫挨星掌诀」｜引文「本运令星双到山、或双到向」｜https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533
- FS-98：《沈氏玄空学》卷一「论夫妇合十」；卷四挨星图各山头注｜引文「夫妇即合十之谓……一白坎与九紫离对、二黑坤与八白艮对……均得合十」｜https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533
- FS-99：《沈氏玄空学》卷一「论七星打劫」｜引文「北斗七星去打劫，离宫要相合」｜https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533
- FS-101：《沈氏玄空学》卷一「论七星打劫」；卷四「天元艮山坤向挨星图」｜引文「父母三般卦即一四七也，二五八也，三六九也」｜https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533
- BZ-01：《阳宅三要》卷一 大游年歌·八门套九星｜引文「坎五天生延絕禍六」｜光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca
- BZ-02：《阳宅三要》卷一 大游年歌·八门套九星｜引文「坎五天生延絕禍六」｜光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca
- BZ-09：《阳宅三要》卷一 大游年歌·八门套九星｜引文「坤天延絕生禍五六」｜光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca
- BZ-17：《阳宅三要》卷一 大游年歌·八门套九星｜引文「震延生禍絕五天六」｜光绪六年（1880）扫叶山房刻本卷一叶4-5转录 https://Vugioi.com/bai-viet/duong-trach-tam-yeu-dong-tay-tu-trach-dai-du-nien-ca
- NS-24：《钦定协纪辨方书》卷三义例一·太岁；卷十八年表五·丙午条｜引文「太歲丙午……太歲〈午〉歲破〈子〉三煞〈亥子丑〉」｜维基文库四库全书本卷十八 https://zh.wikisource.org/wiki/%E6%AC%BD%E5%AE%9A%E5%8D%94%E7%B4%80%E8%BE%A8%E6%96%B9%E6%9B%B8_(%E5%9B%9B%E5%BA%AB%E5%85%A8%E6%9B%B8%E6%9C%AC)/%E5%8D%B718
- NS-25：《钦定协纪辨方书》卷三义例一·岁破大耗；卷十八年表五·丙午条｜引文「歲破者太歲所衝之辰也；子年在午順行十二辰」｜卷三义例一·岁破大耗 https://iching10.com/yili/
- NS-26：《钦定协纪辨方书》卷三义例一·劫煞/灾煞/岁煞/五兵总图；卷十八年表五·丙午条｜引文「劫煞災煞歲煞是為三煞；自戌至寅中為正北亥子丑，與寅午戌火局為敵」｜卷三义例一·岁煞/五兵总图 https://iching10.com/yili/
- FS-21：《飞星赋》第三段（黑黄兮酿疾堪伤注）｜引文「二黑在一二运为天医。余运为病符」｜https://www.360doc.cn/article/547411_49779808.html（CEO 复核：引文经搜索索引逐字佐证）
- FS-33：《飞星赋》第二段（青楼染疾注）；《周易·说卦传》第七章、第十一章｜引文「青楼染疾。只因七弼同黄」｜https://www.360doc.cn/article/547411_49779808.html（CEO 复核：引文经搜索索引逐字佐证）
- NS-02：《飞星赋》第三段（黑黄兮酿疾堪伤注）｜引文「二黑在一二运为天医。余运为病符」｜https://www.360doc.cn/article/547411_49779808.html（CEO 复核：引文经搜索索引逐字佐证）

## 校验与测试证据

- 数据校验脚本：206 条计数、ID 唯一、每条恰 8 字段、type/status 合法、text 80–150 字、verified 条目 source 非“待核对”且 evidence 非空、numeric 全 pass、无 ¥ 价格表述——全部通过（0 错误）。
- A2 Skill 口径：23 条 A1/A2/A3 条目与引擎 feixing_chart 逐宫比对 0 不符（A2 山星为 Skill/G6 值）。
- Calc 03:55 仅出现在 NS-39（回归测试点）与 NS-43（明示与 HKO 差 −7 分钟的错误对照），正确立春为 HKO 04:02，未把 03:55 写成正确时刻。
- 八宅 64 条终稿均保留“命卦公式未经外部权威对照（G9 未绿）”限定句。样本 10 条 status 仍为 sample。
- 测试：引擎 pytest 80 passed；地形 pytest 20 passed；前端 Playwright E2E 23 passed（合计 123，0 失败）。

## 审计口径

- 无据 verified 检查：脚本断言 verified 条目 source 非待核对且 evidence 非空；逐条 evidence 含篇章与定位，无篇章者未改 verified。
- 字段漂移检查：每条恰 8 字段断言通过；combination/verified_against/school 未改（仅改有据的 source/status/text）。
- 数值漂移检查：numeric_check 206 全 pass 且 A1/A2/A3 引擎逐宫复核 0 不符；本轮未改引擎数值口径。
- 改动文件：data/library/flying-stars.json、patterns.json、bazhai.json、nine-stars-annual.json、verification-results.json（新增）、VERIFICATION-REPORT.md（新增）、data/README.md、data/samples/SCHEMA.md、README.md。未推 GitHub，未碰用户 PC。

