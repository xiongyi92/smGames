#!/usr/bin/env python3
"""生成 16800 款学科儿童游戏目录。

物理乐园 1600（25 套引擎 × 16 主题 × 4 模式，覆盖经典力学 / 流体压强 / 电路 / 磁学 / 光学 / 声学 / 热学）
化学 1200 + 语文 1600 + 数学 1600 + 美术 1200 + 科学 800（各 20 主题 × 10 模式）
生物乐园 8800（44 套引擎 × 20 主题 × 10 模式，覆盖动物 / 植物 / 人体 / 微观 / 生态）

全部由 static/js/ext/edu_*.js 动态注册，保证每款可玩、题目/参数/画面各异；
生成结束时会自动合并「引擎 + 参数」完全相同的重复条目，避免大厅出现同款游戏。
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent

EDU_CATS = {
    "edu-physics": ("物理乐园", "🔬", 1),
    "edu-chemistry": ("化学实验室", "🧪", 2),
    "edu-chinese": ("语文王国", "📚", 2),
    "edu-math": ("数学思维", "🧮", 2),
    "edu-art": ("美术创意", "🎨", 1),
    "edu-science": ("科学探索", "🌍", 1),
    "edu-biology": ("生物乐园", "🧬", 1),
}

# 各分类的主题数 × 模式数（乘积 × 引擎数 = 该分类游戏数）
CAT_PLAN = {
    "edu-physics": (16, 4),    # 25 套 × 16 × 4 = 1600
    "edu-biology": (20, 10),   # 44 套 × 20 × 10 = 8800
}
DEFAULT_PLAN = (20, 10)

THEMES = [
    "苹果园", "游乐园", "太空站", "海边", "森林", "雨天", "彩虹谷", "城堡", "农场", "雪地",
    "火山", "海底", "花园", "城市", "沙漠", "月球", "云朵岛", "糖果屋", "恐龙谷", "星空",
]
BANKS = [
    "fruit", "animal", "color", "number", "body", "family", "food", "vehicle", "school", "nature",
    "clothes", "sport", "music", "home", "job", "emotion", "week", "month", "flower", "ocean",
]
ARITH = ["add", "sub", "mul", "div", "mix"]
PALETTE = ["#51cf66", "#ffa94d", "#4dabf7", "#f06595", "#b197fc", "#ffd43b", "#20c997", "#ff6b6b"]

MODES = [
    ("轻松练习", {"target": 8, "lives": 6, "limit": 0}, "无时限、6 颗爱心"),
    ("标准挑战", {"target": 10, "lives": 5, "limit": 0}, "标准目标与 5 颗爱心"),
    ("限时冲刺", {"target": 8, "lives": 4, "limit": 60}, "60 秒限时"),
    ("闯关达人", {"target": 12, "lives": 4, "limit": 0}, "12 关通关"),
    ("快速反应", {"target": 6, "lives": 3, "limit": 40}, "40 秒快节奏"),
    ("耐心细做", {"target": 10, "lives": 8, "limit": 0}, "8 颗爱心慢慢玩"),
    ("高手试炼", {"target": 14, "lives": 3, "limit": 90}, "高目标、少爱心"),
    ("限时闯关", {"target": 10, "lives": 5, "limit": 75}, "75 秒闯关"),
    ("亲子同乐", {"target": 6, "lives": 8, "limit": 0}, "最适合亲子一起玩"),
    ("星章挑战", {"target": 16, "lives": 5, "limit": 120}, "16 关争夺星章"),
]


def tcfg(engine: str, i: int, name: str) -> dict:
    """按引擎语义生成 20 个主题的参数变体，保证玩法与画面有真实差异。"""
    base = {"bg": i % 6, "barColor": PALETTE[i % len(PALETTE)]}
    # 物理
    if engine == "p-gravity":
        return {**base, "gravity": 440 + (i % 5) * 45, "zone": 46 - (i % 4) * 4}
    if engine == "p-bounce":
        return {**base, "zone": 34 - (i % 5) * 3}
    if engine == "p-friction":
        return {**base, "zone": 56 - (i % 5) * 6}
    if engine == "p-lever":
        return {**base, "zone": 3 + (i % 3)}
    if engine == "p-pulley":
        return {**base, "weight": 8 + (i % 5) * 4}
    if engine in ("p-magnet", "p-circuit", "p-optics"):
        return {**base, "lives": 5 + (i % 4)}
    if engine.startswith("p-"):
        return {**base, "bg": i % 6}
    # 化学
    if engine == "c-element":
        return {**base, "mode": "symbol" if i % 2 == 0 else "name"}
    if engine == "c-molecule":
        return {**base, "mode": "formula" if i % 2 == 0 else "atoms"}
    if engine == "c-ph":
        return {**base, "zone": 1 + (i % 2)}
    if engine == "c-mix":
        # 每个主题使用独立场景编号，避免出现「引擎 + 参数」完全相同的重复条目
        return {**base, "bg": i % 20}
    if engine == "c-bubble":
        return {**base, "steps": 2 + (i % 3)}
    if engine == "c-state":
        return {**base, "bg": i % 6}
    # 语文
    if engine == "y-pinyin-tone":
        return {**base, "mode": "tone" if i % 2 == 0 else "reverse"}
    if engine == "y-radical":
        return {**base, "mode": "find" if i % 2 == 0 else "radical"}
    if engine == "y-synonym":
        return {**base, "mode": "antonym" if i % 3 else "synonym"}
    if engine == "y-reading":
        return {**base, "bank": BANKS[i]}
    if engine in ("y-idiom", "y-poem", "y-measure", "y-sentence"):
        return {**base, "bg": i % 6}
    # 数学
    if engine == "m-arith":
        return {**base, "topic": ARITH[i % 5], "max": 10 + (i // 5) * 12}
    if engine == "m-fraction":
        return {**base, "mode": ["part", "equiv", "compare"][i % 3], "max": 4 + (i % 5)}
    if engine == "m-shape":
        return {**base, "mode": "sides" if i % 2 == 0 else "name"}
    if engine == "m-money":
        return {**base, "mode": "total" if i % 2 == 0 else "change", "max": 8 + (i % 4) * 4}
    if engine == "m-geometry":
        return {**base, "mode": "area" if i % 2 == 0 else "perimeter", "max": 5 + (i % 5)}
    if engine == "m-logic":
        return {**base, "mode": "compare" if i % 2 == 0 else "queue"}
    if engine in ("m-clock", "m-pattern"):
        return {**base, "bg": i % 6}
    # 美术
    if engine == "a-symmetry":
        return {**base, "n": 4 + (i % 2) * 2}
    if engine == "a-pixel":
        return {**base, "n": 5 + (i % 3)}
    if engine in ("a-color-mix", "a-draw-shape", "a-pattern-decor", "a-collage"):
        return {**base, "bg": i % 6}
    # 科学
    if engine == "s-animal":
        return {**base, "mode": "habitat" if i % 2 == 0 else "pet"}
    if engine == "s-plant":
        return {**base, "mode": "part" if i % 2 == 0 else "growth"}
    if engine == "s-weather":
        return {**base, "mode": "season" if i % 2 == 0 else "weather"}
    if engine == "s-space":
        return {**base, "mode": "type" if i % 2 == 0 else "name"}
    return base


# (引擎, 分类, 图标, 系列名, 操作说明)
ENGINES = [
    # 物理 25 套 × 16 主题 × 4 模式 = 1600
    # 经典力学与流体
    ("p-gravity", "edu-physics", "🏀", "重力投篮", "点击 +/- 调力度，再点发射把球投进篮筐"),
    ("p-bounce", "edu-physics", "⚽", "弹力实验室", "选择弹性等级后释放小球，弹进目标高度圈"),
    ("p-friction", "edu-physics", "🛷", "摩擦滑行赛", "选择地面与推力，让滑块停在目标区"),
    ("p-lever", "edu-physics", "⚖️", "杠杆平衡", "增减左右砝码，让两边力矩相等再检测"),
    ("p-pulley", "edu-physics", "🛠️", "滑轮起吊机", "根据重物选择合适滑轮组合，点击起吊"),
    ("p-pendulum", "edu-physics", "🕰️", "单摆计时器", "点击 +/- 调摆长，再点放开摆动，让周期等于目标秒数"),
    ("p-spring", "edu-physics", "📏", "弹簧测力计", "增减砝码让指针指到目标刻度，再点测量刻度"),
    ("p-motion", "edu-physics", "🚗", "速度与路程", "根据路程和时间选出正确的速度，让小车准时到达终点"),
    ("p-energy", "edu-physics", "🎢", "能量转化站", "调出发高度，让小球刚好冲上目标平台"),
    ("p-orbit", "edu-physics", "🛰️", "卫星轨道", "调发射速度，让卫星进入目标圆形轨道"),
    ("p-buoyancy", "edu-physics", "🛟", "浮力实验室", "比较密度，选出能让物体浮起或下沉的液体"),
    ("p-pressure", "edu-physics", "📐", "压强实验室", "调压力与受力面积，让压强等于目标值"),
    # 电路
    ("p-circuit", "edu-physics", "💡", "电路连通", "点击旋转电路元件，点通电检测点亮灯泡"),
    ("p-series", "edu-physics", "🔌", "串并联电路", "选串联或并联，让总电阻等于目标值再测量"),
    ("p-ohm", "edu-physics", "⚡", "欧姆定律", "用电压和电阻算出电流，调电流表后通电检测"),
    ("p-conductor", "edu-physics", "🔩", "导体与绝缘体", "判断物品是导体还是绝缘体"),
    # 磁学
    ("p-magnet", "edu-physics", "🧲", "磁力分拣站", "移动磁铁吸起铁制品，避开非铁物品"),
    ("p-magnetpole", "edu-physics", "🧭", "磁极与指南针", "判断两磁极相互吸引还是相互排斥"),
    ("p-induction", "edu-physics", "🌀", "电磁感应", "调磁力与速度，让感应电流达到目标值"),
    # 光学
    ("p-optics", "edu-physics", "🪞", "镜子光路", "旋转两面镜子角度，发射光线命中星星"),
    ("p-lens", "edu-physics", "🔍", "凸透镜成像", "根据焦距和物距判断成像特点"),
    ("p-refract", "edu-physics", "🌈", "光的折射", "判断光进入另一种介质后折射角的变化"),
    ("p-shadow", "edu-physics", "🌑", "影子与小孔成像", "回答光沿直线传播、影子与小孔成像的问题"),
    # 声学与热学
    ("p-sound", "edu-physics", "🔔", "声音实验室", "回答声音的产生、传播与三要素问题"),
    ("p-heat", "edu-physics", "🌡️", "热传递实验室", "判断热传导、热对流、热辐射与热胀冷缩"),
    # 化学 6 × 200 = 1200
    ("c-element", "edu-chemistry", "⚗️", "元素符号", "看元素名选符号，或看符号选元素名"),
    ("c-molecule", "edu-chemistry", "🧪", "分子拼装", "根据化学式选名称，或数出分子中的原子数"),
    ("c-ph", "edu-chemistry", "🌈", "酸碱彩虹", "加酸加碱调 pH 到目标颜色，再点检测"),
    ("c-mix", "edu-chemistry", "🎨", "试剂调色", "选出两种试剂混合出目标颜色"),
    ("c-bubble", "edu-chemistry", "🫧", "气泡配方", "按配方顺序点击试剂，产生泡泡"),
    ("c-state", "edu-chemistry", "♨️", "物态变化", "加热或冷却，把物质变成目标状态再点完成"),
    # 语文 8 × 200 = 1600
    ("y-pinyin-tone", "edu-chinese", "🔤", "声调小课堂", "为拼音选出正确声调，或判断声调是第几声"),
    ("y-radical", "edu-chinese", "✍️", "偏旁归类", "找汉字的偏旁，或选同偏旁的字"),
    ("y-idiom", "edu-chinese", "📜", "成语填字", "补全成语中缺少的汉字"),
    ("y-poem", "edu-chinese", "🌙", "古诗接龙", "根据上句选出正确的下一句古诗"),
    ("y-measure", "edu-chinese", "🏷️", "量词搭配", "为名词选出合适的量词"),
    ("y-synonym", "edu-chinese", "🤝", "词语对对碰", "选出近义词或反义词"),
    ("y-sentence", "edu-chinese", "✏️", "连词成句", "从打乱的组合中选出通顺的句子"),
    ("y-reading", "edu-chinese", "🖼️", "看图识字", "看图选词语或英文，认识更多字词"),
    # 数学 8 × 200 = 1600
    ("m-arith", "edu-math", "🧮", "四则速算", "计算加减乘除，点出正确答案"),
    ("m-fraction", "edu-math", "🍰", "分数认知", "认识分数、等值分数与分数比较"),
    ("m-shape", "edu-math", "🔺", "图形认知", "数图形边数或按边数找图形"),
    ("m-clock", "edu-math", "🕒", "认识钟表", "读懂时间并推算再过一小时是几点"),
    ("m-money", "edu-math", "🛒", "超市算账", "计算总价或找零，学会用钱"),
    ("m-pattern", "edu-math", "🔍", "规律填数", "找出数列规律并填出下一个数"),
    ("m-geometry", "edu-math", "📐", "周长面积", "计算长方形的周长或面积"),
    ("m-logic", "edu-math", "🤔", "逻辑推理", "根据条件比较高矮或推算排队位置"),
    # 美术 6 × 200 = 1200
    ("a-color-mix", "edu-art", "🎨", "小小调色盘", "选两种颜料调出目标颜色"),
    ("a-symmetry", "edu-art", "🦋", "镜像对称画", "给左半边涂色，右半边自动镜像完成对称图案"),
    ("a-draw-shape", "edu-art", "✒️", "连点成画", "按数字顺序点击圆点，连出完整图形"),
    ("a-pixel", "edu-art", "🟩", "像素小画家", "照着参考图给对应像素格上色"),
    ("a-pattern-decor", "edu-art", "🎀", "花纹设计师", "找出花纹重复规律，补全下一个图案"),
    ("a-collage", "edu-art", "🖼️", "贴纸拼贴屋", "按虚线位置把贴纸贴到画板上"),
    # 科学 4 × 200 = 800
    ("s-animal", "edu-science", "🐾", "动物小百科", "判断动物栖息地或家养野生分类"),
    ("s-plant", "edu-science", "🌱", "植物成长记", "认识植物器官作用与生长顺序"),
    ("s-weather", "edu-science", "☀️", "天气观察员", "识别天气图标与四季特征"),
    ("s-space", "edu-science", "🚀", "小小宇航员", "认识太阳系天体与太空知识"),
    # 生物 44 套 × 20 主题 × 10 模式 = 8800
    # 动物 9
    ("b-animal-habitat", "edu-biology", "🏡", "动物住哪里", "看动物名称与图标，选出它生活的栖息地"),
    ("b-animal-food", "edu-biology", "🍃", "动物吃什么", "判断动物是草食、肉食还是杂食"),
    ("b-animal-baby", "edu-biology", "🍼", "动物宝宝", "选出动物宝宝的名字"),
    ("b-animal-cover", "edu-biology", "🪶", "体表特征", "判断动物体表是毛、羽毛、鳞片还是甲壳"),
    ("b-animal-move", "edu-biology", "🏃", "运动方式", "选出动物主要的运动方式"),
    ("b-animal-class", "edu-biology", "🧬", "动物类别", "判断动物属于哺乳类、鸟类、鱼类还是昆虫"),
    ("b-animal-riddle", "edu-biology", "🕵️", "动物谜语", "读谜语，猜出它是哪种动物"),
    ("b-animal-sound", "edu-biology", "🔊", "动物叫声", "根据叫声认出动物"),
    ("b-animal-talent", "edu-biology", "🏆", "动物之最", "读题目，选出对应的「动物之最」"),
    # 植物 9
    ("b-plant-type", "edu-biology", "🌳", "植物类型", "判断植物属于乔木、灌木、草本、水生还是多肉"),
    ("b-plant-seed", "edu-biology", "🌬️", "种子传播", "判断种子靠风、水、动物还是弹射传播"),
    ("b-plant-use", "edu-biology", "🌻", "植物本领", "选出植物对应的特点与用途"),
    ("b-plant-part", "edu-biology", "🌱", "植物器官", "说出根、茎、叶、花、果实、种子的作用"),
    ("b-plant-grow", "edu-biology", "🌼", "植物成长", "按顺序点击卡片，排出植物生长过程"),
    ("b-plant-leaf", "edu-biology", "🍃", "叶子小课堂", "回答叶子与光合作用的问题"),
    ("b-plant-flower", "edu-biology", "🌸", "花与果实", "回答花、传粉与果实的问题"),
    ("b-plant-habitat", "edu-biology", "🏞️", "植物住哪里", "判断植物最适合的生长环境"),
    ("b-plant-reproduce", "edu-biology", "🌱", "植物繁殖", "选出植物正确的繁殖或种子传播方式"),
    # 人体 9
    ("b-body-organ", "edu-biology", "❤️", "器官本领", "根据器官名称选出它的主要本领"),
    ("b-body-sense", "edu-biology", "👀", "感觉器官", "根据感觉选出对应的感觉器官"),
    ("b-body-digest", "edu-biology", "🍲", "消化顺序", "按顺序点击卡片，排出食物消化过程"),
    ("b-body-grow", "edu-biology", "👶", "成长顺序", "按顺序点击卡片，排出人成长的过程"),
    ("b-body-bone", "edu-biology", "🦴", "骨骼运动", "回答骨骼与运动的常识问题"),
    ("b-body-blood", "edu-biology", "🩸", "血液循环", "回答心脏与血液的问题"),
    ("b-body-breath", "edu-biology", "🫁", "呼吸小课堂", "回答呼吸与气体交换的问题"),
    ("b-body-tooth", "edu-biology", "🦷", "牙齿保护", "回答牙齿作用与护牙方法"),
    ("b-body-brain", "edu-biology", "🧠", "大脑与神经", "回答大脑、脊髓与神经系统的知识"),
    # 微观 8
    ("b-cell-part", "edu-biology", "🔬", "细胞结构", "根据功能选出对应的细胞结构"),
    ("b-cell-plant", "edu-biology", "🧫", "细胞对比", "判断结构是植物细胞特有还是两者都有"),
    ("b-micro-type", "edu-biology", "🦠", "微生物类别", "判断微生物是细菌、病毒还是真菌"),
    ("b-micro-find", "edu-biology", "🧬", "微生物识别", "根据描述认出对应的微生物"),
    ("b-microscope-step", "edu-biology", "🔭", "显微镜", "按顺序点击卡片，排出显微镜使用步骤"),
    ("b-germ-hand", "edu-biology", "🧼", "洗手卫生", "回答洗手与卫生习惯的问题"),
    ("b-virus", "edu-biology", "🛡️", "病毒小知识", "回答病毒与疫苗的小知识"),
    ("b-dna", "edu-biology", "🧬", "遗传基因", "回答遗传、基因与 DNA 的问题"),
    # 生态 9
    ("b-eco-role", "edu-biology", "🌍", "生态角色", "判断生物是生产者、消费者还是分解者"),
    ("b-eco-habitat", "edu-biology", "🏝️", "生态系统", "根据特点描述判断是哪个生态系统"),
    ("b-eco-chain", "edu-biology", "🔗", "食物链", "从太阳开始，按顺序点击卡片排出食物链"),
    ("b-eco-cycle", "edu-biology", "🔄", "生命周期", "按顺序点击卡片，排出生物的生命过程"),
    ("b-eco-adapt", "edu-biology", "🦋", "适应本领", "判断保护色、拟态还是警戒色"),
    ("b-eco-behavior", "edu-biology", "🐻", "动物行为", "判断迁徙、冬眠、储食还是换毛"),
    ("b-eco-protect", "edu-biology", "♻️", "保护环境", "回答保护环境的小常识"),
    ("b-eco-balance", "edu-biology", "⚖️", "生态平衡", "回答生态平衡与食物链的问题"),
    ("b-eco-foodweb", "edu-biology", "🕸️", "食物网", "回答食物网、能量流动与生态平衡的问题"),
]


def merge_duplicates(games: list[dict]) -> tuple[list[dict], int]:
    """合并同分类下「引擎 + 参数」完全一致的重复条目，避免大厅出现同款重复游戏。"""
    seen: dict[tuple, dict] = {}
    out: list[dict] = []
    merged = 0
    for g in games:
        sig = (g.get("category"), g.get("engine"),
               json.dumps(g.get("cfg", {}), ensure_ascii=False, sort_keys=True))
        if g.get("engine") and sig in seen:
            seen[sig].setdefault("_merged", []).append(g["name"])
            merged += 1
            continue
        if g.get("engine"):
            seen[sig] = g
        out.append(g)
    for g in out:
        scenes = g.pop("_merged", None)
        if scenes:
            g["desc"] = f"{g['desc']}（已与 {len(scenes)} 个同参数主题合并）"
    return out, merged


def build_edu(existing: list[dict] | None = None) -> list[dict]:
    games = list(existing or [])
    used_ids = {g["id"] for g in games}
    used_names = {g["name"] for g in games}
    for engine, cat, icon, base_name, controls in ENGINES:
        cat_name, cat_icon, diff = EDU_CATS[cat]
        n_theme, n_mode = CAT_PLAN.get(cat, DEFAULT_PLAN)
        for ti, theme in enumerate(THEMES[:n_theme]):
            tcfg_ = tcfg(engine, ti, theme)
            for mi, (mode_name, mcfg, mdesc) in enumerate(MODES[:n_mode], 1):
                gid = f"e-{engine}-{ti + 1:02d}-{mi:02d}"
                if gid in used_ids:
                    raise ValueError(f"重复 ID: {gid}")
                name = f"{base_name}·{theme}·{mode_name}"
                if name in used_names:
                    name = f"{name}·{cat_name}"
                cfg = dict(tcfg_)
                cfg.update(mcfg)
                used_ids.add(gid)
                used_names.add(name)
                games.append({
                    "id": gid,
                    "name": name,
                    "en": engine.upper().replace("-", " "),
                    "category": cat,
                    "icon": icon,
                    "difficulty": diff,
                    "desc": f"学科乐园：{theme}，{mdesc}。{controls}。",
                    "controls": controls,
                    "engine": engine,
                    "cfg": cfg,
                })
    return games


if __name__ == "__main__":
    current = json.loads((ROOT / "games.json").read_text(encoding="utf-8"))
    base = [g for g in current if not g["id"].startswith("e-")]
    out, merged = merge_duplicates(build_edu(base))
    (ROOT / "games.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    from collections import Counter
    print(f"生成完成：{len(out)} 款游戏（合并重复 {merged} 款）-> {ROOT / 'games.json'}")
    print(Counter(g["category"] for g in out))
