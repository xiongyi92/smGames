#!/usr/bin/env python3
"""生成完整游戏目录 games.json：基础 60 款 + 进阶 200 款 + 儿童 8000 款 + 学科 16800 款
+ 小学数学应用题 8000 款 = 33060 款。

基础目录来自 catalog_base.json；扩展游戏采用「引擎 + 规则/内容配置」架构，
由 static/js/ext/*.js 中的共享引擎动态注册，保证每款游戏都可玩且规则/题目不同。
学科部分由 generate_edu_catalog.build_edu 生成，应用题由 generate_word_catalog.build_words
生成，最后统一做重复条目合并。
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
BASE = json.loads((ROOT / "catalog_base.json").read_text(encoding="utf-8"))

CATS = {
    "advance": ("进阶街机", "🚀"),
    "classic": ("经典变奏", "🧩"),
    "brain": ("脑力训练", "🧠"),
    "kids-math": ("儿童数学", "🔢"),
    "kids-chinese": ("儿童语文", "📖"),
    "kids-english": ("儿童英语", "🔤"),
    "kids-cognition": ("儿童认知", "🌈"),
    "kids-play": ("儿童乐园", "🧸"),
}

CAT_DIFF = {"advance": 3, "classic": 2, "brain": 2,
            "kids-math": 2, "kids-chinese": 2, "kids-english": 2,
            "kids-cognition": 1, "kids-play": 1}


def combo(themes, levels):
    """由主题变体 × 难度/规则变体组合出配置列表。"""
    out = []
    for tname, tcfg, tdesc in themes:
        for lname, lcfg, ldesc in levels:
            cfg = dict(tcfg)
            cfg.update(lcfg)
            out.append((f"{tname}·{lname}", tdesc + "，" + ldesc, cfg))
    return out


# ---------- 200 款进阶游戏（25 引擎 × 8 配置） ----------
GENERAL = [
    ("g-merge", "advance", "🔢", "数字合并", "方向键 / WASD 滑动合并相同数字，达到目标值获胜。",
     combo([
         ("四宫2048", {"size": 4, "target": 2048, "bank": "pow2"}, "4×4 经典合并"),
         ("三宫速合", {"size": 3, "target": 256, "bank": "pow2"}, "3×3 小盘快节奏"),
         ("五宫大盘", {"size": 5, "target": 4096, "bank": "pow2"}, "5×5 大盘长线"),
         ("三倍合成", {"size": 4, "target": 729, "bank": "pow3"}, "按 3 的倍数合并"),
     ], [
         ("自由模式", {"moves": 0, "obstacles": 0}, "不限步数"),
         ("障碍限步", {"moves": 45, "obstacles": 2}, "含障碍块且限步"),
     ])),
    ("g-mines", "classic", "💣", "智能扫雷", "左键翻开安全格，右键插旗，避开地雷。",
     combo([
         ("初级雷区", {"cols": 8, "rows": 8, "mines": 10}, "8×8 共 10 雷"),
         ("标准雷区", {"cols": 10, "rows": 9, "mines": 16}, "10×9 共 16 雷"),
         ("密集雷区", {"cols": 9, "rows": 8, "mines": 18}, "高密度布雷"),
         ("宽幅雷区", {"cols": 11, "rows": 8, "mines": 20}, "宽屏雷区"),
     ], [
         ("经典模式", {"limit": 0}, "无倒计时"),
         ("限时排雷", {"limit": 90}, "90 秒限时"),
     ])),
    ("g-snake", "advance", "🐍", "贪吃蛇新篇", "方向键 / WASD 控制方向，吃食物变长并避开危险。",
     combo([
         ("穿墙蛇", {"wrap": True, "speed": 0.11, "walls": 0}, "可穿墙循环"),
         ("障碍迷宫蛇", {"wrap": False, "speed": 0.1, "walls": 14}, "场地布满石墙"),
         ("极速光蛇", {"wrap": False, "speed": 0.065, "walls": 0}, "高速移动"),
         ("双食贪吃蛇", {"wrap": True, "speed": 0.095, "walls": 6}, "金果普通果交替"),
     ], [
         ("生存模式", {"goal": 0}, "尽可能吃更多食物"),
         ("限时冲刺", {"goal": 120}, "120 秒内冲击目标分"),
     ])),
    ("g-breakout", "advance", "🧱", "弹板破砖", "鼠标或方向键移动挡板，弹球清空砖块。",
     combo([
         ("金字塔阵", {"pattern": "pyramid", "paddle": 100}, "金字塔砖阵"),
         ("棋盘砖阵", {"pattern": "checker", "paddle": 96}, "交错棋盘砖阵"),
         ("堡垒砖阵", {"pattern": "fortress", "paddle": 90}, "双层堡垒砖阵"),
         ("双球连击", {"pattern": "rainbow", "paddle": 110}, "彩虹砖阵双球开局"),
     ], [
         ("三命挑战", {"lives": 3, "speed": 230}, "3 条命"),
         ("一命高手", {"lives": 1, "speed": 280}, "仅 1 条命、球速更快"),
     ])),
    ("g-shooter", "advance", "🚀", "星际弹幕", "移动战机自动或按键开火，击落敌机并躲避弹幕。",
     combo([
         ("直线编队", {"formation": "line", "weapon": "single"}, "敌机直线压进"),
         ("波浪编队", {"formation": "sine", "weapon": "spread"}, "正弦波飞行，三向散射弹"),
         ("俯冲编队", {"formation": "dive", "weapon": "single"}, "敌机快速俯冲"),
         ("激光战机", {"formation": "sine", "weapon": "laser"}, "穿透激光武器"),
     ], [
         ("生存 45 秒", {"duration": 45, "rate": 0.9}, "坚持 45 秒"),
         ("击落 15 架", {"duration": 75, "rate": 0.65}, "敌机更密集，目标 15 击落"),
     ])),
    ("g-dodge", "advance", "⚡", "极限闪避", "移动角色躲開不断袭来的危险物，坚持到时间结束。",
     combo([
         ("落石雨", {"hazard": "fall"}, "从上方坠落的陨石块"),
         ("横扫激光", {"hazard": "beam"}, "预警后横扫的激光"),
         ("追踪光球", {"hazard": "homing"}, "缓慢追踪你的光球"),
         ("交叉弹幕", {"hazard": "cross"}, "四方向交错飞来的能量弹"),
     ], [
         ("30 秒存活", {"duration": 30, "rate": 0.7}, "坚持 30 秒"),
         ("60 秒耐力", {"duration": 60, "rate": 0.5}, "坚持 60 秒，密度更高"),
     ])),
    ("g-catcher", "advance", "🧺", "接物大师", "移动容器接住好物、避开炸弹，达成目标分。",
     combo([
         ("金币雨", {"items": "coin"}, "金币、宝石与炸弹"),
         ("字母收集", {"items": "letter"}, "按字母顺序接住 A~F"),
         ("数字收集", {"items": "number"}, "按从小到大接住数字"),
         ("宝石盛宴", {"items": "gem"}, "高价值宝石与少量炸弹"),
     ], [
         ("宽篮练习", {"width": 96, "speed": 1.0}, "宽篮、正常下落"),
         ("窄篮极限", {"width": 62, "speed": 1.4}, "窄篮、快速下落"),
     ])),
    ("g-maze", "advance", "🧭", "迷宫探秘", "方向键 / WASD 穿行迷宫，收集钥匙并抵达出口。",
     combo([
         ("小型迷宫", {"cols": 13, "rows": 9, "keys": 0}, "13×9 经典迷宫"),
         ("寻匙迷宫", {"cols": 15, "rows": 11, "keys": 2}, "先收集 2 把钥匙"),
         ("迷雾迷宫", {"cols": 15, "rows": 11, "keys": 1, "fog": True}, "视野受限，需探索"),
         ("巡逻迷宫", {"cols": 15, "rows": 11, "keys": 2, "enemy": True}, "避开巡逻守卫"),
     ], [
         ("不限时", {"limit": 0}, "慢慢探索"),
         ("倒计时", {"limit": 60}, "60 秒内脱出"),
     ])),
    ("g-slide", "classic", "🀄", "滑块复原", "点击空白格相邻方块，按目标顺序复原图块。",
     combo([
         ("八格数字", {"n": 3, "mode": "number"}, "3×3 数字华容道"),
         ("十五格数字", {"n": 4, "mode": "number"}, "4×4 数字华容道"),
         ("动物拼图", {"n": 3, "mode": "emoji"}, "3×3 动物图案复原"),
         ("水果拼图", {"n": 4, "mode": "emoji"}, "4×4 水果图案复原"),
     ], [
         ("自由复原", {"limit": 0}, "不限步数"),
         ("限步挑战", {"limit": 120}, "限定步数内完成"),
     ])),
    ("g-link", "classic", "🔗", "连线消消", "点击两个相同图案，连线转弯不超过限定次数即可消除。",
     combo([
         ("水果连线", {"icons": "fruit", "cols": 8, "rows": 6}, "水果主题 8×6"),
         ("动物连线", {"icons": "animal", "cols": 8, "rows": 6}, "动物主题 8×6"),
         ("表情连线", {"icons": "emoji", "cols": 10, "rows": 6}, "表情主题 10×6"),
         ("国旗连线", {"icons": "flag", "cols": 8, "rows": 6}, "旗帜主题 8×6"),
     ], [
         ("两折连线", {"turns": 2, "limit": 0}, "最多 2 次转弯"),
         ("一折限时", {"turns": 1, "limit": 90}, "只能 1 折且限时 90 秒"),
     ])),
    ("g-match3", "classic", "💎", "三消进阶", "交换相邻元素凑成三连，达成目标分或清空指定元素。",
     combo([
         ("宝石三消", {"icons": "gem", "colors": 5, "n": 7}, "经典 5 色宝石"),
         ("水果三消", {"icons": "fruit", "colors": 6, "n": 7}, "6 色水果"),
         ("迷你棋盘", {"icons": "gem", "colors": 4, "n": 6}, "6×6 小盘快节奏"),
         ("表情三消", {"icons": "emoji", "colors": 5, "n": 8}, "8×8 大盘表情"),
     ], [
         ("25 步达标", {"moves": 25, "target": 800}, "25 步内达 800 分"),
         ("15 步冲刺", {"moves": 15, "target": 900}, "15 步内达 900 分"),
     ])),
    ("g-stack", "advance", "🏗️", "叠塔大师", "方块移动到重合位置时落下，堆出高塔。",
     combo([
         ("匀速叠塔", {"speed": 180, "decay": 0}, "经典匀速移动"),
         ("加速叠塔", {"speed": 220, "decay": 6}, "越叠越快"),
         ("窄塔挑战", {"speed": 200, "decay": 4, "startW": 130}, "起始更窄"),
         ("双态叠塔", {"speed": 240, "decay": 3, "bonus": True}, "完美重合额外加分"),
     ], [
         ("10 层目标", {"goal": 10}, "叠满 10 层"),
         ("16 层极限", {"goal": 16}, "叠满 16 层"),
     ])),
    ("g-timing", "advance", "🎯", "时机定格", "在指针扫中金色目标区时按下空格或点击停止。",
     combo([
         ("单向扫描", {"dir": "bounce", "zone": 70}, "往返扫描指针"),
         ("循环冲刺", {"dir": "loop", "zone": 60}, "从左到右循环冲刺"),
         ("移动靶心", {"dir": "bounce", "zone": 64, "movingTarget": True}, "目标区同时移动"),
         ("双目标区", {"dir": "bounce", "zone": 44, "twoZones": True}, "出现两块目标区"),
     ], [
         ("5 轮判定", {"rounds": 5, "speed": 300}, "5 轮计分"),
         ("8 轮高速", {"rounds": 8, "speed": 420}, "8 轮高速判定"),
     ])),
    ("g-reaction", "advance", "⏱️", "反应实验室", "根据信号迅速作出正确操作，测出反应与判断力。",
     combo([
         ("绿灯即按", {"mode": "go"}, "变绿瞬间按键"),
         ("红绿辨别", {"mode": "gonogo"}, "绿色按、红色不按"),
         ("方向箭头", {"mode": "arrow"}, "按箭头指示方向"),
         ("双重连击", {"mode": "double"}, "变绿后连按两次"),
     ], [
         ("5 轮测试", {"rounds": 5, "wait": 1.3}, "5 轮取平均"),
         ("8 轮进阶", {"rounds": 8, "wait": 0.9}, "8 轮更快随机等待"),
     ])),
    ("g-simon", "brain", "🔔", "序列记忆进阶", "记住灯光或方向序列并准确复现，难度逐轮递增。",
     combo([
         ("四色西蒙", {"pads": 4, "reverse": False}, "4 色灯光顺序"),
         ("五色西蒙", {"pads": 5, "reverse": False}, "5 色灯光顺序"),
         ("倒序复现", {"pads": 4, "reverse": True}, "按相反顺序复现"),
         ("方向序列", {"pads": 4, "mode": "arrow"}, "记住方向键序列"),
     ], [
         ("标准速度", {"showTime": 0.5, "rounds": 7}, "正常展示速度"),
         ("高速闪现", {"showTime": 0.32, "rounds": 9}, "更短展示时间"),
     ])),
    ("g-flip", "brain", "🃏", "翻牌记忆进阶", "翻开卡片找出所有配对，尽量减少翻牌次数。",
     combo([
         ("六对卡牌", {"pairs": 6, "cols": 4}, "6 对 12 张"),
         ("八对卡牌", {"pairs": 8, "cols": 4}, "8 对 16 张"),
         ("十对卡牌", {"pairs": 10, "cols": 5}, "10 对 20 张"),
         ("十二对卡牌", {"pairs": 12, "cols": 6}, "12 对 24 张"),
     ], [
         ("自由翻牌", {"preview": 0, "limit": 0}, "无预览不限时"),
         ("预览限时", {"preview": 2.0, "limit": 90}, "开局预览 2 秒并限时"),
     ])),
    ("g-nrow", "classic", "⚫", "连珠对弈", "与 AI 轮流落子，率先连成指定数量获胜。",
     combo([
         ("三连棋 5×5", {"n": 5, "win": 3}, "5×5 三子连珠"),
         ("四连棋 7×7", {"n": 7, "win": 4}, "7×7 四子连珠"),
         ("五连棋 9×9", {"n": 9, "win": 5}, "9×9 五子连珠"),
         ("禁手连珠", {"n": 9, "win": 5, "forbid": True}, "中心禁手的五子棋"),
     ], [
         ("普通 AI", {"ai": "greedy"}, "启发式 AI"),
         ("大师 AI", {"ai": "strong"}, "攻防兼备的强 AI"),
     ])),
    ("g-quiz", "brain", "🧠", "百科问答", "在限时内答题，连对有额外奖励。",
     combo([
         ("数学速答", {"bank": "math"}, "加减乘除口算"),
         ("逻辑推理", {"bank": "logic"}, "数列与规律推理"),
         ("科学常识", {"bank": "science"}, "天文地理与物理常识"),
         ("生活百科", {"bank": "life"}, "动植物与日常知识"),
     ], [
         ("10 题闯关", {"count": 10, "limit": 0}, "答完 10 题"),
         ("60 秒冲刺", {"count": 30, "limit": 60}, "60 秒尽可能多答"),
     ])),
    ("g-runner", "advance", "🏃", "跑酷新挑战", "跳跃越过障碍、收集晶石，速度随距离提升。",
     combo([
         ("低重力跑", {"gravity": 800, "jump": 380, "double": True}, "轻飘二段跳"),
         ("高重力跑", {"gravity": 1600, "jump": 480, "double": False}, "单跳硬核手感"),
         ("三连跳跑", {"gravity": 1100, "jump": 400, "jumps": 3}, "最多三连跳"),
         ("传送门跑", {"gravity": 1100, "jump": 420, "portals": True}, "穿越传送门加分"),
     ], [
         ("500 米目标", {"distance": 500}, "跑满 500 米"),
         ("1000 米耐力", {"distance": 1000}, "跑满 1000 米"),
     ])),
    ("g-aim", "advance", "🏹", "弹道实验室", "拖拽瞄准蓄力，考虑重力与风力击中目标。",
     combo([
         ("弹弓靶场", {"mode": "slingshot", "wind": 0}, "抛物线射击固定靶"),
         ("风力炮击", {"mode": "slingshot", "wind": 90}, "有横风干扰"),
         ("移动标靶", {"mode": "slingshot", "moving": True}, "靶子左右移动"),
         ("高尔夫推杆", {"mode": "golf", "wind": 0}, "绕开障碍入洞"),
     ], [
         ("5 发弹药", {"shots": 5}, "5 次机会"),
         ("8 发挑战", {"shots": 8}, "8 次机会，目标更多"),
     ])),
    ("g-sort", "brain", "📊", "排序挑战", "按指定规则依次点击元素完成排序。",
     combo([
         ("数字升序", {"bank": "num", "order": "asc"}, "从小到大点数字"),
         ("数字降序", {"bank": "num", "order": "desc"}, "从大到小点数字"),
         ("字母排序", {"bank": "alpha", "order": "asc"}, "按 A→Z 顺序点字母"),
         ("重量排序", {"bank": "weight", "order": "asc"}, "按物体重量从轻到重"),
     ], [
         ("5 个元素", {"count": 5, "limit": 0}, "5 项轻松排序"),
         ("9 个元素限时", {"count": 9, "limit": 30}, "9 项 30 秒限时"),
     ])),
    ("g-path", "classic", "🗺️", "路径解谜", "在网格中规划不重复路线，收集全部星星到达终点。",
     combo([
         ("星星巡游", {"size": 5, "stars": 4}, "5×5 收集 4 颗星"),
         ("大网格巡游", {"size": 6, "stars": 6}, "6×6 收集 6 颗星"),
         ("障碍穿行", {"size": 5, "stars": 4, "walls": 4}, "带障碍块"),
         ("限定步数", {"size": 5, "stars": 5, "maxSteps": 12}, "步数受限"),
     ], [
         ("单次挑战", {"retries": 0}, "失误即结束"),
         ("三次机会", {"retries": 3}, "允许 3 次失误"),
     ])),
    ("g-rhythm", "advance", "🎵", "节奏点拍", "按照提示的节奏在光点落到判定线时按键。",
     combo([
         ("四分节拍", {"bpm": 80, "lanes": 2}, "舒缓双轨节拍"),
         ("八分节拍", {"bpm": 110, "lanes": 3}, "中速三轨节拍"),
         ("快节奏舞曲", {"bpm": 140, "lanes": 3}, "高速三轨"),
         ("交错节奏", {"bpm": 100, "lanes": 4}, "四轨交错"),
     ], [
         ("12 拍练习", {"beats": 12}, "12 个音符"),
         ("24 拍挑战", {"beats": 24}, "24 个音符"),
     ])),
    ("g-stroop", "brain", "🌈", "干扰判断", "根据要求选出正确属性，抵抗文字或位置的干扰。",
     combo([
         ("字体颜色", {"mode": "color"}, "选字体颜色而非字义"),
         ("字体大小", {"mode": "size"}, "选最大/最小的字"),
         ("方向箭头", {"mode": "direction"}, "选箭头指向而非词义"),
         ("数字奇偶", {"mode": "parity"}, "快速判断数字奇偶"),
     ], [
         ("25 秒冲刺", {"limit": 25}, "25 秒限时"),
         ("15 题精准", {"count": 15, "limit": 0}, "答满 15 题"),
     ])),
    ("g-word", "brain", "🔤", "文字迷宫", "拼写、重组或补全单词与成语，考验词汇量。",
     combo([
         ("英文重组", {"mode": "anagram", "bank": "en"}, "打乱字母还原英文单词"),
         ("英文填字", {"mode": "missing", "bank": "en"}, "补全缺失字母"),
         ("成语填空", {"mode": "missing", "bank": "idiom"}, "补全四字成语"),
         ("分类找词", {"mode": "category", "bank": "cn"}, "选出不属于同类的词"),
     ], [
         ("8 题练习", {"count": 8, "limit": 0}, "答完 8 题"),
         ("45 秒挑战", {"count": 30, "limit": 45}, "45 秒限时"),
     ])),
]

# ---------- 8000 款儿童游戏（20 引擎 × 16 学段 × 5 主题 × 5 模式） ----------
# 16 个学段：幼儿园小班到六年级下，每个学段 5 个主题 × 5 种玩法 = 25 款/引擎
KID_STAGES = [
    ("幼儿园小班", 0), ("幼儿园中班", 0), ("幼儿园大班", 0), ("幼小衔接", 1),
    ("一年级上", 1), ("一年级下", 1), ("二年级上", 2), ("二年级下", 2),
    ("三年级上", 3), ("三年级下", 3), ("四年级上", 4), ("四年级下", 4),
    ("五年级上", 5), ("五年级下", 5), ("六年级上", 6), ("六年级下", 6),
]

KID_MODES = [
    ("轻松练习", {"limit": 0, "target": 6, "lives": 5, "hint": True}, "无时限、有提示"),
    ("限时挑战", {"limit": 60, "target": 10, "lives": 3, "hint": True}, "60 秒限时冲分"),
    ("连击闯关", {"limit": 0, "target": 12, "lives": 3, "combo": True}, "连对积攒星星连击"),
    ("小小大师", {"limit": 45, "target": 12, "lives": 2, "hint": False}, "45 秒、无提示、高目标"),
    ("星级挑战", {"limit": 90, "target": 15, "lives": 1, "hint": False, "combo": True}, "90 秒、仅 1 次机会、连击加分"),
]

# 部分引擎按学段调整难度参数（max / 翻牌网格 / 拼图阶数 / 迷宫大小）
KID_STAGE_OVERRIDES = {
    "k-math-visual": {"max": [5, 5, 5, 5, 10, 10, 10, 10, 10, 10, 12, 12, 12, 12, 12, 12]},
    "k-count": {"max": [5, 5, 8, 10, 10, 12, 15, 18, 20, 20, 24, 24, 24, 24, 24, 24]},
    "k-compare": {"max": [10, 20, 30, 50, 100, 100, 100, 200, 500, 500, 1000, 1000, 10000, 10000, 100000, 100000]},
    "k-pairmem": {"grid": [(4, 3), (4, 3), (4, 3), (4, 4), (4, 4), (4, 4), (5, 4), (5, 4),
                           (5, 4), (5, 4), (6, 4), (6, 4), (6, 4), (6, 4), (6, 4), (6, 4)]},
    "k-jigsaw": {"n": [2, 2, 2, 2, 3, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5]},
    "k-maze": {"grid": [(7, 5), (7, 5), (9, 5), (9, 7), (9, 7), (9, 7), (11, 7), (11, 7),
                        (11, 9), (11, 9), (13, 9), (13, 9), (13, 11), (15, 11), (15, 11), (17, 11)]},
}

# 按学段由易到难重新排列主题（只对需要调整顺序的引擎生效）
KID_TOPIC_ORDER = {
    "k-math-choice": [0, 1, 8, 7, 4, 2, 3, 13, 9, 10, 11, 12, 16, 5, 6, 14, 15, 17, 18, 19],
    "k-math-input": [0, 1, 2, 3, 8, 9, 10, 11, 4, 5, 12, 15, 6, 7, 13, 14, 16, 18, 17, 19],
}

KIDS = [
    ("k-math-choice", "kids-math", "➕", "数学选择题", "看题目，点击正确的答案卡片。", "点击正确选项", [
        ("10以内加法", {"topic": "add10"}), ("10以内减法", {"topic": "sub10"}),
        ("20以内进位加", {"topic": "add20"}), ("20以内退位减", {"topic": "sub20"}),
        ("100以内整十加", {"topic": "add100"}), ("2~5乘法口诀", {"topic": "mul25"}),
        ("6~9乘法口诀", {"topic": "mul69"}), ("比大小", {"topic": "compare"}),
        ("凑十法", {"topic": "make10"}), ("找规律填数", {"topic": "pattern"}),
        ("认识钟表", {"topic": "clock"}), ("认识人民币", {"topic": "money"}),
        ("单数双数", {"topic": "parity"}), ("数字分解", {"topic": "split"}),
        ("加法填空", {"topic": "addblank"}), ("减法填空", {"topic": "subblank"}),
        ("连加连减", {"topic": "chain"}), ("倍数启蒙", {"topic": "double"}),
        ("平方数启蒙", {"topic": "square"}), ("综合口算", {"topic": "mix"}),
    ]),
    ("k-math-input", "kids-math", "🧮", "数字键盘作答", "用屏幕数字键盘输入正确答案。", "点击下方数字键，按 ↵ 提交", [
        ("5以内加法", {"topic": "add5"}), ("5以内减法", {"topic": "sub5"}),
        ("10以内加法", {"topic": "add10"}), ("10以内减法", {"topic": "sub10"}),
        ("20以内加法", {"topic": "add20"}), ("20以内减法", {"topic": "sub20"}),
        ("乘法入门", {"topic": "mul25"}), ("除法入门", {"topic": "div"}),
        ("填相邻数", {"topic": "neighbor"}), ("按序填数", {"topic": "sequence"}),
        ("数的组成", {"topic": "split"}), ("比多少", {"topic": "more"}),
        ("凑十填空", {"topic": "make10"}), ("加倍减半", {"topic": "double"}),
        ("减法逆运算", {"topic": "inverse"}), ("整十加减", {"topic": "add100"}),
        ("单位换算", {"topic": "unit"}), ("找规律填数", {"topic": "pattern"}),
        ("钱数计算", {"topic": "money"}), ("混合心算", {"topic": "mix"}),
    ]),
    ("k-math-visual", "kids-math", "🍎", "看图学数学", "数一数画面中的小图案，完成图示算术。", "数清图案后点击答案", [
        ("数水果", {"topic": "fruit", "op": "count"}), ("数动物", {"topic": "animal", "op": "count"}),
        ("水果加法", {"topic": "fruit", "op": "+"}), ("水果减法", {"topic": "fruit", "op": "-"}),
        ("动物加法", {"topic": "animal", "op": "+"}), ("动物减法", {"topic": "animal", "op": "-"}),
        ("星星加法", {"topic": "star", "op": "+"}), ("气球加法", {"topic": "balloon", "op": "+"}),
        ("花朵减法", {"topic": "flower", "op": "-"}), ("小鱼加法", {"topic": "fish", "op": "+"}),
        ("糖果加法", {"topic": "candy", "op": "+"}), ("汽车减法", {"topic": "car", "op": "-"}),
        ("数星星", {"topic": "star", "op": "count"}), ("哪边更多", {"topic": "fruit", "op": "more"}),
        ("分组乘法", {"topic": "candy", "op": "×"}), ("平均分", {"topic": "candy", "op": "÷"}),
        ("图形计数", {"topic": "shape", "op": "count"}), ("气球数数", {"topic": "balloon", "op": "count"}),
        ("连乘图案", {"topic": "star", "op": "×"}), ("图示综合", {"topic": "animal", "op": "mix"}),
    ]),
    ("k-numberline", "kids-math", "📏", "数字跳跳乐", "沿数字轨道跳到正确位置，直观理解加减。", "点击目标数字或按左右键", [
        ("0~10 向前跳", {"max": 10, "op": "+"}), ("0~10 向后跳", {"max": 10, "op": "-"}),
        ("0~20 向前跳", {"max": 20, "op": "+"}), ("0~20 向后跳", {"max": 20, "op": "-"}),
        ("0~30 加法跳", {"max": 30, "op": "+"}), ("0~30 减法跳", {"max": 30, "op": "-"}),
        ("跳 2 格", {"max": 20, "op": "+", "step": 2}), ("跳 5 格", {"max": 50, "op": "+", "step": 5}),
        ("跳 10 格", {"max": 100, "op": "+", "step": 10}), ("往返跳", {"max": 20, "op": "mix"}),
        ("两步跳", {"max": 30, "op": "chain"}), ("凑十跳", {"max": 20, "op": "make10"}),
        ("单数跳格子", {"max": 20, "op": "odd"}), ("双数跳格子", {"max": 20, "op": "even"}),
        ("倒数跳", {"max": 20, "op": "countdown"}), ("数字接龙", {"max": 50, "op": "next"}),
        ("找邻居", {"max": 50, "op": "neighbor"}), ("大步跨跳", {"max": 100, "op": "big"}),
        ("青蛙跳荷叶", {"max": 20, "op": "frog"}), ("终点大挑战", {"max": 100, "op": "mix"}),
    ]),
    ("k-pinyin", "kids-chinese", "🅿️", "拼音小课堂", "看汉字找拼音，或看拼音找汉字。", "点击正确的拼音/汉字卡片", [
        ("声母认读", {"topic": "initial"}), ("韵母认读", {"topic": "final"}),
        ("整体认读", {"topic": "whole"}), ("单字拼读", {"topic": "char"}),
        ("水果拼音", {"topic": "fruit"}), ("动物拼音", {"topic": "animal"}),
        ("颜色拼音", {"topic": "color"}), ("数字拼音", {"topic": "number"}),
        ("身体拼音", {"topic": "body"}), ("家庭拼音", {"topic": "family"}),
        ("自然拼音", {"topic": "nature"}), ("食物拼音", {"topic": "food"}),
        ("交通拼音", {"topic": "vehicle"}), ("拼音找字", {"topic": "reverse"}),
        ("声调辨认", {"topic": "tone"}), ("同音字", {"topic": "homophone"}),
        ("看图选拼音", {"topic": "picture"}), ("拼音接龙", {"topic": "chain"}),
        ("四声练习", {"topic": "tone4"}), ("拼音总复习", {"topic": "mix"}),
    ]),
    ("k-hanzi", "kids-chinese", "✍️", "识字小能手", "看图认汉字、选汉字，积累常用字词。", "点击与图案对应的汉字", [
        ("数字汉字", {"topic": "number"}), ("方位汉字", {"topic": "direction"}),
        ("颜色汉字", {"topic": "color"}), ("动物汉字", {"topic": "animal"}),
        ("水果汉字", {"topic": "fruit"}), ("身体汉字", {"topic": "body"}),
        ("家庭称呼", {"topic": "family"}), ("自然汉字", {"topic": "nature"}),
        ("交通工具", {"topic": "vehicle"}), ("食物汉字", {"topic": "food"}),
        ("反义词配对", {"topic": "antonym"}), ("近义词辨析", {"topic": "synonym"}),
        ("量词填空", {"topic": "measure"}), ("偏旁部首", {"topic": "radical"}),
        ("组词游戏", {"topic": "group"}), ("成语补全", {"topic": "idiom"}),
        ("看图选词", {"topic": "picture"}), ("词语归类", {"topic": "sort"}),
        ("句子补字", {"topic": "sentence"}), ("汉字大闯关", {"topic": "mix"}),
    ]),
    ("k-antonym", "kids-chinese", "🔁", "反义词与规律", "找出意思相反的词或补全词语规律。", "点击正确的词语卡片", [
        ("大小多少", {"topic": "size"}), ("上下左右", {"topic": "direction"}),
        ("冷热明暗", {"topic": "temp"}), ("快慢新旧", {"topic": "speed"}),
        ("长短高矮", {"topic": "length"}), ("开关来去", {"topic": "action"}),
        ("早晚前后", {"topic": "time"}), ("里外轻重", {"topic": "space"}),
        ("甜苦香臭", {"topic": "taste"}), ("哭笑喜怒", {"topic": "emotion"}),
        ("黑白红绿", {"topic": "color"}), ("真假对错", {"topic": "judge"}),
        ("词语接龙", {"topic": "chain"}), ("AABB 词语", {"topic": "aabb"}),
        ("ABAB 词语", {"topic": "abab"}), ("看图反义", {"topic": "picture"}),
        ("反义大挑战", {"topic": "mix1"}), ("近义辨析", {"topic": "synonym"}),
        ("量词配对", {"topic": "measure"}), ("语文综合", {"topic": "mix2"}),
    ]),
    ("k-wordbuild", "kids-chinese", "🧱", "拼字组词", "把打乱的字或部件按顺序点成正确词语。", "依次点击卡片组成词语", [
        ("两字组词", {"len": 2, "topic": "word2"}), ("三字词语", {"len": 3, "topic": "word3"}),
        ("四字成语", {"len": 4, "topic": "idiom"}), ("数字成语", {"len": 4, "topic": "numidiom"}),
        ("动物成语", {"len": 4, "topic": "animalidiom"}), ("颜色词语", {"len": 3, "topic": "color3"}),
        ("水果词语", {"len": 3, "topic": "fruit3"}), ("叠词游戏", {"len": 2, "topic": "repeat"}),
        ("反义构词", {"len": 4, "topic": "anti4"}), ("近义构词", {"len": 4, "topic": "syn4"}),
        ("诗句补词", {"len": 3, "topic": "poem"}), ("歇后语补全", {"len": 4, "topic": "xiehou"}),
        ("看图组词", {"len": 3, "topic": "picture"}), ("偏旁组字", {"len": 2, "topic": "radical"}),
        ("句子排排队", {"len": 4, "topic": "sentence"}), ("礼貌用语", {"len": 3, "topic": "polite"}),
        ("节气词语", {"len": 3, "topic": "season"}), ("方位词组", {"len": 3, "topic": "dir3"}),
        ("动作词语", {"len": 2, "topic": "verb"}), ("词语大拼盘", {"len": 4, "topic": "mix"}),
    ]),
    ("k-en-choice", "kids-english", "🔤", "英语选择乐园", "看图或看中文，选出正确的英文单词。", "点击正确的英文选项", [
        ("颜色单词", {"topic": "color"}), ("动物单词", {"topic": "animal"}),
        ("水果单词", {"topic": "fruit"}), ("数字单词", {"topic": "number"}),
        ("身体部位", {"topic": "body"}), ("家庭成员", {"topic": "family"}),
        ("食物单词", {"topic": "food"}), ("交通工具", {"topic": "vehicle"}),
        ("学习用品", {"topic": "school"}), ("自然天气", {"topic": "nature"}),
        ("衣物单词", {"topic": "clothes"}), ("运动单词", {"topic": "sport"}),
        ("乐器单词", {"topic": "music"}), ("房间物品", {"topic": "home"}),
        ("职业单词", {"topic": "job"}), ("情绪单词", {"topic": "emotion"}),
        ("方位介词", {"topic": "prep"}), ("星期单词", {"topic": "week"}),
        ("月份单词", {"topic": "month"}), ("英语总复习", {"topic": "mix"}),
    ]),
    ("k-en-spell", "kids-english", "⌨️", "英语拼写屋", "根据提示，用字母键盘拼出正确单词。", "点字母键拼写，↵ 提交", [
        ("3字母单词", {"minLen": 3, "maxLen": 3}), ("4字母单词", {"minLen": 4, "maxLen": 4}),
        ("5字母单词", {"minLen": 5, "maxLen": 5}), ("颜色拼写", {"topic": "color"}),
        ("动物拼写", {"topic": "animal"}), ("水果拼写", {"topic": "fruit"}),
        ("数字拼写", {"topic": "number"}), ("身体拼写", {"topic": "body"}),
        ("食物拼写", {"topic": "food"}), ("学校用品拼写", {"topic": "school"}),
        ("交通拼写", {"topic": "vehicle"}), ("家庭拼写", {"topic": "family"}),
        ("天气拼写", {"topic": "nature"}), ("运动拼写", {"topic": "sport"}),
        ("衣物拼写", {"topic": "clothes"}), ("乐器拼写", {"topic": "music"}),
        ("职业拼写", {"topic": "job"}), ("情绪拼写", {"topic": "emotion"}),
        ("补全首字母", {"mode": "first"}), ("补全尾字母", {"mode": "last"}),
    ]),
    ("k-en-pair", "kids-english", "🔗", "中英连连看", "把英文单词与对应的中文或图案连起来。", "依次点击一对卡片", [
        ("颜色配对", {"topic": "color"}), ("动物配对", {"topic": "animal"}),
        ("水果配对", {"topic": "fruit"}), ("数字配对", {"topic": "number"}),
        ("身体配对", {"topic": "body"}), ("家庭配对", {"topic": "family"}),
        ("食物配对", {"topic": "food"}), ("交通配对", {"topic": "vehicle"}),
        ("文具配对", {"topic": "school"}), ("天气配对", {"topic": "nature"}),
        ("衣物配对", {"topic": "clothes"}), ("运动配对", {"topic": "sport"}),
        ("乐器配对", {"topic": "music"}), ("房间配对", {"topic": "home"}),
        ("职业配对", {"topic": "job"}), ("情绪配对", {"topic": "emotion"}),
        ("星期配对", {"topic": "week"}), ("月份配对", {"topic": "month"}),
        ("反义词配对", {"topic": "antonym"}), ("混合配对", {"topic": "mix"}),
    ]),
    ("k-en-abc", "kids-english", "🅰️", "字母小火车", "按字母表顺序点击字母，或找大小写配对。", "依次点击正确字母", [
        ("A~F 顺序", {"start": 0, "count": 6}), ("A~J 顺序", {"start": 0, "count": 10}),
        ("A~M 顺序", {"start": 0, "count": 13}), ("A~Z 顺序", {"start": 0, "count": 26}),
        ("大小写配对", {"mode": "case"}), ("找下一个字母", {"mode": "next"}),
        ("找前一个字母", {"mode": "prev"}), ("元音字母", {"mode": "vowel"}),
        ("辅音字母", {"mode": "consonant"}), ("首字母发音", {"mode": "initial"}),
        ("单词首字母", {"mode": "wordfirst"}), ("字母倒序", {"mode": "reverse"}),
        ("隔一个字母", {"mode": "skip"}), ("字母拼词", {"mode": "build"}),
        ("G~L 区间", {"start": 6, "count": 6}), ("M~R 区间", {"start": 12, "count": 6}),
        ("S~Z 区间", {"start": 18, "count": 8}), ("字母找朋友", {"mode": "pair"}),
        ("听音找字母", {"mode": "phonics"}), ("字母总动员", {"mode": "mix"}),
    ]),
    ("k-color-shape", "kids-cognition", "🎨", "颜色与形状", "认识颜色和几何图形，按提示找出来。", "点击符合提示的图形", [
        ("认红色", {"topic": "red"}), ("认黄色", {"topic": "yellow"}),
        ("认蓝色", {"topic": "blue"}), ("认绿色", {"topic": "green"}),
        ("认圆形", {"topic": "circle"}), ("认正方形", {"topic": "square"}),
        ("认三角形", {"topic": "triangle"}), ("认星形心形", {"topic": "star"}),
        ("混合颜色", {"topic": "mixcolor"}), ("混合图形", {"topic": "mixshape"}),
        ("颜色配对", {"topic": "colormatch"}), ("形状配对", {"topic": "shapematch"}),
        ("几边形", {"topic": "sides"}), ("颜色排序", {"topic": "colorseq"}),
        ("图形规律", {"topic": "shapepattern"}), ("彩虹顺序", {"topic": "rainbow"}),
        ("冷暖颜色", {"topic": "warmcool"}), ("找相同形状", {"topic": "sameshape"}),
        ("大小形状", {"topic": "size"}), ("形状总复习", {"topic": "mix"}),
    ]),
    ("k-count", "kids-cognition", "🔢", "数一数", "数清画面中物品的数量，选出正确数字。", "数一数，点击对应数字", [
        ("数苹果", {"item": "🍎"}), ("数星星", {"item": "⭐"}),
        ("数小猫", {"item": "🐱"}), ("数气球", {"item": "🎈"}),
        ("数花朵", {"item": "🌸"}), ("数小鱼", {"item": "🐟"}),
        ("数糖果", {"item": "🍬"}), ("数汽车", {"item": "🚗"}),
        ("数水果", {"item": "🍓"}), ("数小动物", {"item": "🐥"}),
        ("倒数练习", {"mode": "countdown"}), ("少了谁", {"mode": "missing"}),
        ("两堆合起来", {"mode": "two"}), ("数图形", {"item": "🔺"}),
        ("数颜色", {"mode": "color"}), ("填数字", {"mode": "fill"}),
        ("多的一堆", {"mode": "more"}), ("少的一堆", {"mode": "less"}),
        ("数数接龙", {"mode": "chain"}), ("数数大挑战", {"mode": "mix"}),
    ]),
    ("k-category", "kids-cognition", "🗂️", "分类小达人", "把物品放进正确的类别，找出不属于同类的一个。", "点击对应类别或不同项", [
        ("水果与蔬菜", {"cats": "fruitveg"}), ("动物与植物", {"cats": "animalplant"}),
        ("交通工具", {"cats": "vehicle"}), ("食物与玩具", {"cats": "foodtoy"}),
        ("颜色与形状", {"cats": "colorshape"}), ("天上地上水里", {"cats": "habitat"}),
        ("会飞与不会飞", {"cats": "fly"}), ("家养与野生", {"cats": "pet"}),
        ("衣服与文具", {"cats": "clotheschool"}), ("圆形与方形", {"cats": "shape"}),
        ("甜的和咸的", {"cats": "taste"}), ("白天与夜晚", {"cats": "daynight"}),
        ("春夏秋冬", {"cats": "season"}), ("职业工具", {"cats": "jobtool"}),
        ("运动器材", {"cats": "sport"}), ("乐器分类", {"cats": "music"}),
        ("找不同类", {"mode": "odd"}), ("找同类", {"mode": "same"}),
        ("两栏分类", {"mode": "two"}), ("分类大挑战", {"mode": "mix"}),
    ]),
    ("k-compare", "kids-cognition", "⚖️", "比一比", "比较大小、长短、高矮、轻重，选出正确的答案。", "点击更大/更小/更重的一方", [
        ("比大小", {"attr": "size"}), ("比长短", {"attr": "length"}),
        ("比高矮", {"attr": "height"}), ("比轻重", {"attr": "weight"}),
        ("比多少", {"attr": "count"}), ("比快慢", {"attr": "speed"}),
        ("比冷热", {"attr": "temp"}), ("比年龄", {"attr": "age"}),
        ("比价格", {"attr": "price"}), ("数字比大小", {"attr": "num"}),
        ("图形面积", {"attr": "area"}), ("容积比较", {"attr": "volume"}),
        ("序数位置", {"attr": "order"}), ("找最大", {"attr": "max"}),
        ("找最小", {"attr": "min"}), ("找最长", {"attr": "longest"}),
        ("找最重", {"attr": "heaviest"}), ("排队比位置", {"attr": "queue"}),
        ("天平平衡", {"attr": "balance"}), ("比较总动员", {"attr": "mix"}),
    ]),
    ("k-pairmem", "kids-play", "🃏", "儿童翻牌乐园", "翻开卡片找到相同的图案配对，全部找出即通关。", "点击两张卡片翻面", [
        ("水果翻牌", {"theme": "fruit"}), ("动物翻牌", {"theme": "animal"}),
        ("表情翻牌", {"theme": "emoji"}), ("颜色翻牌", {"theme": "color"}),
        ("数字翻牌", {"theme": "number"}), ("形状翻牌", {"theme": "shape"}),
        ("车辆翻牌", {"theme": "vehicle"}), ("字母翻牌", {"theme": "alpha"}),
        ("花朵翻牌", {"theme": "flower"}), ("海洋翻牌", {"theme": "ocean"}),
        ("食物翻牌", {"theme": "food"}), ("太空翻牌", {"theme": "space"}),
        ("恐龙翻牌", {"theme": "dino"}), ("音符翻牌", {"theme": "music"}),
        ("运动翻牌", {"theme": "sport"}), ("职业翻牌", {"theme": "job"}),
        ("天气翻牌", {"theme": "weather"}), ("汉字翻牌", {"theme": "hanzi"}),
        ("英文翻牌", {"theme": "en"}), ("超级记忆翻牌", {"theme": "emoji"}),
    ]),
    ("k-jigsaw", "kids-play", "🧩", "儿童拼图屋", "滑动或交换图块，把漂亮的图案拼回原样。", "点击两个图块交换，或点空位滑动", [
        ("苹果拼图", {"theme": "🍎"}), ("小猫拼图", {"theme": "🐱"}),
        ("彩虹拼图", {"theme": "🌈"}), ("火箭拼图", {"theme": "🚀"}),
        ("花园拼图", {"theme": "🌷"}), ("恐龙拼图", {"theme": "🦖"}),
        ("海洋拼图", {"theme": "🐳"}), ("蛋糕拼图", {"theme": "🎂"}),
        ("城堡拼图", {"theme": "🏰"}), ("汽车拼图", {"theme": "🚗"}),
        ("太阳拼图", {"theme": "☀️"}), ("气球拼图", {"theme": "🎈"}),
        ("数字拼图", {"theme": "🔢"}), ("字母拼图", {"theme": "🔤"}),
        ("水果拼图", {"theme": "🍓"}), ("动物拼图", {"theme": "🐼"}),
        ("太空拼图", {"theme": "🪐"}), ("森林拼图", {"theme": "🌲"}),
        ("音乐拼图", {"theme": "🎵"}), ("终极拼图", {"theme": "🌟"}),
    ]),
    ("k-maze", "kids-play", "🧭", "儿童迷宫探险", "帮小主角穿过迷宫，收集星星到达终点。", "方向键 / WASD 移动", [
        ("小兔找萝卜", {"hero": "🐰", "goal": "🥕"}),
        ("小猫找鱼", {"hero": "🐱", "goal": "🐟"}),
        ("小熊找蜜", {"hero": "🐻", "goal": "🍯"}),
        ("小狗找骨", {"hero": "🐶", "goal": "🦴"}),
        ("宇航员登月", {"hero": "👨‍🚀", "goal": "🌙"}),
        ("海底寻宝", {"hero": "🐠", "goal": "💎"}),
        ("骑士找城堡", {"hero": "🧑‍🚀", "goal": "🏰"}),
        ("蜜蜂采花", {"hero": "🐝", "goal": "🌸"}),
        ("火车进站", {"hero": "🚂", "goal": "🚉"}),
        ("小鸭找妈妈", {"hero": "🐥", "goal": "🐤"}),
        ("寻星之旅", {"hero": "⭐", "goal": "🌈"}),
        ("水果迷宫", {"hero": "🍎", "goal": "🍍"}),
        ("糖果迷宫", {"hero": "🍬", "goal": "🎂"}),
        ("恐龙迷宫", {"hero": "🦕", "goal": "🥚"}),
        ("圣诞送礼", {"hero": "🎅", "goal": "🎁"}),
        ("沙滩寻贝", {"hero": "🐢", "goal": "🐚"}),
        ("森林探险", {"hero": "🦊", "goal": "🍇"}),
        ("云端飞行", {"hero": "✈️", "goal": "☁️"}),
        ("冰雪城堡", {"hero": "⛄", "goal": "🏰"}),
        ("超级大迷宫", {"hero": "🦁", "goal": "👑"}),
    ]),
    ("k-paint-trace", "kids-play", "🖍️", "涂色与描摹", "选颜色给图案涂色，或沿着虚线把图形描完整。", "选颜色后点击区域涂色 / 按住拖动描线", [
        ("涂色·太阳", {"mode": "paint", "shape": "sun"}), ("涂色·花朵", {"mode": "paint", "shape": "flower"}),
        ("涂色·房子", {"mode": "paint", "shape": "house"}), ("涂色·小鱼", {"mode": "paint", "shape": "fish"}),
        ("涂色·气球", {"mode": "paint", "shape": "balloon"}), ("涂色·星星", {"mode": "paint", "shape": "star"}),
        ("涂色·爱心", {"mode": "paint", "shape": "heart"}), ("涂色·蛋糕", {"mode": "paint", "shape": "cake"}),
        ("涂色·彩虹", {"mode": "paint", "shape": "rainbow"}), ("涂色·小猫", {"mode": "paint", "shape": "cat"}),
        ("描摹·圆形", {"mode": "trace", "shape": "circle"}), ("描摹·方形", {"mode": "trace", "shape": "square"}),
        ("描摹·三角", {"mode": "trace", "shape": "triangle"}), ("描摹·星形", {"mode": "trace", "shape": "star"}),
        ("描摹·数字1~5", {"mode": "trace", "shape": "num15"}), ("描摹·数字6~10", {"mode": "trace", "shape": "num610"}),
        ("描摹·字母A~E", {"mode": "trace", "shape": "abcde"}), ("描摹·字母F~J", {"mode": "trace", "shape": "fghij"}),
        ("描摹·爱心", {"mode": "trace", "shape": "heart"}), ("自由画板", {"mode": "free", "shape": "free"}),
    ]),
]


def build():
    games = list(BASE)
    used_ids = {g["id"] for g in games}
    used_names = {g["name"] for g in games}

    def add(gid, name, engine, category, icon, desc, controls, cfg, difficulty):
        if gid in used_ids:
            raise ValueError(f"重复 ID: {gid}")
        key = name
        if key in used_names:
            key = f"{name}·{engine}"
        used_names.add(key)
        used_ids.add(gid)
        cat_name, cat_icon = CATS[category]
        games.append({
            "id": gid, "name": key, "en": engine.upper().replace("-", " "),
            "category": category, "icon": icon, "difficulty": difficulty,
            "desc": desc, "controls": controls,
            "engine": engine, "cfg": cfg,
        })

    for engine, cat, icon, base_name, controls, variants in GENERAL:
        cd, ci = CATS[cat]
        for i, (suffix, extra, cfg) in enumerate(variants, 1):
            add(f"x-{engine}-{i:02d}", f"{base_name}·{suffix}", engine, cat, icon,
                f"{cd}：{extra}。{controls}", controls, cfg, CAT_DIFF[cat])

    for engine, cat, icon, base_name, desc, controls, topics in KIDS:
        order = KID_TOPIC_ORDER.get(engine)
        if order:
            topics = [topics[i] for i in order]
        overrides = KID_STAGE_OVERRIDES.get(engine, {})
        idx = 0
        # 16 学段 × 每个学段 5 个主题 × 5 种玩法 = 400 款/引擎
        for si, (stage_name, grade) in enumerate(KID_STAGES):
            for topic_name, tcfg in topics[si:si + 5]:
                for mode_name, base_mcfg, mdesc in KID_MODES:
                    idx += 1
                    cfg = dict(tcfg)
                    cfg.update(base_mcfg)
                    cfg["grade"] = grade
                    cfg["stage"] = si
                    cfg["target"] = min(20, base_mcfg.get("target", 8) + grade)
                    if "max" in overrides:
                        cfg["max"] = overrides["max"][si]
                    if "grid" in overrides:
                        cfg["cols"], cfg["rows"] = overrides["grid"][si]
                    if "n" in overrides:
                        cfg["n"] = overrides["n"][si]
                    add(f"k-{engine}-{idx:03d}", f"{stage_name}·{topic_name}·{mode_name}",
                        engine, cat, icon,
                        f"儿童专区：{stage_name}，{topic_name}，{mdesc}。{desc}",
                        controls, cfg, CAT_DIFF[cat])

    from generate_edu_catalog import build_edu, merge_duplicates
    games, merged = merge_duplicates(build_edu(games))

    from generate_word_catalog import build_words
    games = build_words(games)

    out = ROOT / "games.json"
    out.write_text(json.dumps(games, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"生成完成：{len(games)} 款游戏（合并重复 {merged} 款）-> {out}")
    from collections import Counter
    print(Counter(g["category"] for g in games))


if __name__ == "__main__":
    build()
