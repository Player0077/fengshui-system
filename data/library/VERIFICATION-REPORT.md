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


---

## 2026-12-18 续核轮整合（执行者 D）

本章为 2026-12-18 三组续核（飞星 / 格局 / 九星流年择日）的整合记录，覆盖上方
2026-11-25 轮的计数结论；上方逐条表与缺口清单为该轮历史记录，不再代表现状。
现状以本章 + `verification-results.json`（已同步逐条 status）+ 四库 JSON 为准。

### 总览：189 verified / 17 待核对（G11 现 189/206，未全绿）

| 库文件 | 总数 | verified | 待核对 |
|---|---:|---:|---:|
| flying-stars.json（飞星） | 81 | 81 | 0 |
| patterns.json（格局） | 10 | 10 | 0 |
| bazhai.json（八宅） | 64 | 64 | 0 |
| nine-stars-annual.json（九星/流年/择日） | 51 | 34 | 17 |
| 合计 | 206 | 189 | 17 |

按 type：flying_star 81/81、pattern 10/10、bazhai 64/64、nine_star 9/9、
annual 19/19、zeri 6/23（待核对 17 条全为 zeri 类）。
本轮新增 verified 59 条（130 → 189）：飞星 32 + 格局 4 + 九星古籍 17 + 历法事实 6。
verified 仅指出处/历法核对通过，不代表产品已验证准确；G1（Calc 许可证）、
G9（命卦外部对照）、G10（罗盘接入验证）仍未绿，G11 现 189/206 未全绿，
不得对外宣称已验证准确，价格仍为 `[价格待定]`。八宅 64 条「命卦公式未经外部
权威对照（G9 未绿）」限定句保留未动。

### 三组核对要点

- **飞星 32 条全 verified**（FS-11–20、23、29、32、38–47、50、56、59、65、68、
  74、77、83、86）：一白/四绿星性改据《紫白诀下篇》（载《增广沈氏玄空学》下）
  「盖四绿为文昌之神，职司禄位；一白为官星之应，主宰文章」，替代旧《玄空秘旨》
  引文；locator https://www.daowen.com/book/content/215496716/14789039.html
  总监已亲核。一白/四绿/五黄主张已弱化至可达原文可支撑范围（删「当运主聪明、
  文贵」类及五黄失运子断言，五黄只保留《飞星赋》注「五黄性毒」）。
- **格局 4 条全 verified**（FS-95 反吟、FS-96 上山下水、FS-97 伏吟、FS-100 连珠）：
  - FS-95 反吟据《玄空辑要》「逆局为反吟」（「山、向两星五入中宫，顺局为伏吟，
    逆局为反吟」）。**异说标注**：另一转录本沈氏按语称五入中逆排「不作反吟论」；
    本条按《玄空辑要》明文 + G6 称谓取反吟，异说在此明示，不掩盖分歧。
  - FS-100 连珠按《玄空秘旨》古义：鲍注谓连珠指一六、二七、三八、四九等生成数
    相值。**判据切割**：此与现代「每宫运/山/向三星相连」的连珠判据不同；
    产品不得引用本条判定现代连珠，条目正文已明示「不可混同」。
- **九星组新增 verified 23 条**：古籍类 17 条（NS-01/03/04/08/09/10/12/13/17/18/
  19/20/21/22/23/27/28，星性断言弱化至《紫白诀》上篇 /《周易·说卦传》/
  《选择纪要》上编可达原文范围）+ 历法事实类 6 条（NS-32/39/40/49/50/51）。
  历法事实类以香港天文台 2026 节气表 + lunar_python 实算核对：2026 年 24 节气
  实算与 HKO 差 −30 ~ +21 秒，24/24 在 ±1 分钟内（NS-40）。
  **口径区分**：历法事实类 verified 指天文台公布时刻与实算对照通过，是历法事实
  核实，不是古籍出处核对；与古籍 verified 分开计数、分开表述，不得混称
  「古籍已核」。NS-32/39 另核立春分年须按精确时刻（2026-02-04 04:02:08），
  按日翻年接口约 4 小时窗口错划。

### 一致性修复：旧 verified 13 条五黄表述弱化

飞星旧 verified 中 13 条（FS-24、33、48、49、51、52、53、54、55、60、69、78、87）
原含「五黄廉贞性毒，失运主目疾、火灾」表述，与本轮新核口径不一致（可达原文
只有《飞星赋》注「五黄性毒」）。已逐条弱化为「五黄廉贞性毒」，source 补
《飞星赋》（载《增广沈氏玄空学》下）「青楼染疾，只因七弼同黄」注「五黄性毒」
+ locator https://www.daowen.com/book/content/215496716/14788976.html；
text 修复后 95–126 字（仍在 80–150 内），8 字段、status 不变，其余旧 verified
条目未动（脚本断言逐条比对）。
**遗留标注（已修复）**：nine-stars-annual 旧 verified NS-05、NS-14 原含同一
「失运主目疾、火灾」表述，经总监裁决与本轮 13 条同法处理：已弱化为
「五黄廉贞性毒」，source 补《飞星赋》（载《增广沈氏玄空学》下）
「青楼染疾，只因七弼同黄」注「五黄性毒」
+ locator https://www.daowen.com/book/content/215496716/14788976.html；
text 修复后 NS-05 102 字、NS-14 91 字（仍在 80–150 内），8 字段、
status 仍 verified，其余条目未动；前端副本与 verification-results
（source_after/text_after）已同步。

### 待核对 17 条逐条卡点（全在 nine-stars-annual.json）

项目状态 / Calc 对照无法复现 9 条（无古籍出处可核、对照值无法复现，不改 status）：

| id | 主题 | 卡点 |
|---|---|---|
| NS-29 | 择日事项总数 | 11 类事项名称与打分细则未见于 REPORT，无出处可核 |
| NS-30 | 择日历法依赖 | 项目依赖关系陈述，无古籍出处 |
| NS-31 | Calc 单日通书对照 | Calc 功能对照无法复现核实 |
| NS-33 | Calc 节气系统性偏早 | Calc 偏差对照值无法复现 |
| NS-34 | 择日月历未完成 | 项目缺口状态陈述，无出处可核 |
| NS-35 | 范围外功能未验证 | 验证边界陈述，无出处可核 |
| NS-36 | 择日打分机制 | 打分算法与分值未见于 REPORT |
| NS-37 | 通书黄历对照 | Calc 功能对照无法复现核实 |
| NS-38 | 缺历法依赖时退化 | 项目降级行为陈述，无出处可核 |

节气历法已核、但含 Calc 对照值无法复现 8 条（历法部分已核：HKO + lunar_python；
因条目含无法复现的 Calc 对照值，按口径保留待核对，不改 status）：

| id | 节气 | HKO（2026，UTC+8） | lunar_python 实算 | 差 |
|---|---|---|---|---|
| NS-41 | 小寒 | 1月5日16:23 | 1月5日16:23:10 | +10 秒 |
| NS-42 | 大寒 | 1月20日09:45 | 1月20日09:44:56 | −4 秒 |
| NS-43 | 立春 | 2月4日04:02 | 2月4日04:02:08 | +8 秒 |
| NS-44 | 雨水 | 2月18日23:52 | 2月18日23:51:56 | −4 秒 |
| NS-45 | 春分 | 3月20日22:46 | 3月20日22:45:59 | −1 秒 |
| NS-46 | 夏至 | 6月21日16:25 | 6月21日16:24:30 | −30 秒 |
| NS-47 | 秋分 | 9月23日08:05 | 9月23日08:05:14 | +14 秒 |
| NS-48 | 冬至 | 12月22日04:50 | 12月22日04:50:14 | +14 秒 |

### locator 清单（source 内 URL，2026-12-18 现状）

| locator | 引用条目数 | 对应原文 |
|---|---:|---|
| https://www.daowen.com/book/content/215496716/14789039.html | 34 | 《紫白诀下篇》（总监已亲核） |
| https://www.daowen.com/book/content/215496716/14788976.html | 23 | 《飞星赋》（含本轮 13 条 + NS-05/14 补引） |
| https://www.diancangwang.cn/xuanxuewushu/f6f37803664b/90b563d9cb41.html | 20 | 《沈氏玄空学》卷四「九宫挨星掌诀」 |
| https://www.diancangwang.cn/xuanxuewushu/e516eba21525/5181495f0c7f.html | 16 | 《周易·说卦传》 |
| https://www.hko.gov.hk/sc/gts/astronomy/Solar_Term.htm | 14 | 香港天文台 2026 节气表（历法事实类 + NS-41~48） |
| https://www.daowen.com/book/content/215496716/14789036.html | 12 | 《紫白诀》上篇 |
| https://www.shidianguji.com/book/HY3207/chapter/1kvpphngo8dv6 | 10 | 《周易·说卦传》 |
| https://zh.wikisource.org/zh-hans/选择纪要/上编 | 6 | 《选择纪要》上编 |
| https://www.daowen.com/book/content/215496716/14788800.html | 2 | 《玄空辑要》「反伏吟」（FS-95/97） |
| https://www.shicihui.com/zh-tw/book/shenshixuankongxue/199533 | 1 | 《沈氏玄空学》卷一（FS-96） |
| https://www.daowen.com/book/content/215496716/14788975.html | 1 | 《玄空秘旨》鲍注（FS-100） |

出处抽查统计（脚本实测）：206 条中 source 含 URL 82 条、含「」引文 87 条、
两者皆含 68 条（飞星 45/81、格局 4/10、九星 19/51；八宅 64 条 source 为
《阳宅三要》卷一篇章标注、无 URL，引文定位见 2026-11-25 章节抽查清单）。
其余 verified 条目 source 为篇章级标注（2026-11-25 轮已核），本轮未动。

### 前端副本同步与测试（2026-12-18 实测）

- `code/frontend/data/library/` 四个 JSON 已与 `data/library/` 原件逐字节一致
  （sha256 逐文件核对相同：flying-stars e661c42c…、patterns 04f4f077…、
  bazhai 73f4df69…、nine-stars-annual 28a16776…）。
- 数据校验：206 条、ID 唯一、每条恰 8 字段、text 84–144 字（80–150 内）、
  计数 189/17、前端副本 sha256 一致、verification-results 逐条 status 同步
  0 不符——全过。
- 引擎 pytest（code/engine）：80 passed。terrain pytest（code/terrain，
  其自带 .venv）：43 passed。
- 前端 Node 对照（engine-node-test.js，计数断言同步为 189/17）：PASS 35 / FAIL 0。
- 前端 Playwright E2E（e2e.spec.js）：28 passed。首跑 3 项失败：地图采样 2 项
  重跑通过（时序抖动）；390px 飞星页横向溢出 98px 为本轮新 source 长 URL
  不可断行所致，已修 `css/app.css` `.small{overflow-wrap:anywhere}` 后全量复测
  28 passed。
- XSS 审计：前端 js/html 无 innerHTML / insertAdjacentHTML / document.write /
  outerHTML 危险插入（innerHTML 仅出现在 map.js 注释中），本轮无新增。
- 本轮未推送 GitHub，未碰用户 PC。备份：
  `~/workspace/fengshui-system-backup-20261218-library76.tar.gz`（整合前）。
