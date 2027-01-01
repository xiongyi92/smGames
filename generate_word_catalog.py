#!/usr/bin/env python3
"""生成 8000 道小学数学应用题（一年级到六年级），接入 games.json。

每道题包含题干、答案、单位、三档难度配置、提示与分步解析；
题目文本全局唯一，按年级分为 word-g1 ~ word-g6 六个分类。
"""

from __future__ import annotations

import math
import random
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent

GRADE_NAMES = {1: "一年级", 2: "二年级", 3: "三年级", 4: "四年级", 5: "五年级", 6: "六年级"}
GRADE_COUNTS = {1: 1334, 2: 1334, 3: 1333, 4: 1333, 5: 1333, 6: 1333}
GRADE_DIFF = {1: 1, 2: 1, 3: 2, 4: 2, 5: 3, 6: 3}

NAMES = ["小明", "小红", "小刚", "小丽", "小华", "小美", "小强", "小芳", "乐乐", "朵朵"]
FRUITS = ["苹果", "橘子", "香蕉", "草莓", "桃子", "梨"]
VEGGIES = ["白菜", "萝卜", "土豆", "西红柿", "黄瓜"]
STATIONERY = ["铅笔", "橡皮", "尺子", "笔记本", "彩笔"]
TOYS = ["积木", "贴纸", "气球", "玻璃球", "小汽车"]


def fmt_num(v) -> str:
    if isinstance(v, str):
        return v
    if abs(v - round(v)) < 1e-9:
        return str(int(round(v)))
    return f"{round(v, 2):.2f}".rstrip("0").rstrip(".")


def with_unit(v, unit: str = "") -> str:
    return fmt_num(v) + (unit or "")


def round2(v):
    return round(v + 1e-9, 2)


def pick_two_names(rng: random.Random):
    a, b = rng.sample(NAMES, 2)
    return a, b


def make_choices(ans, unit, wrong, rng: random.Random, fixed=None):
    """构造 4 个选项：正确答案 + 易错答案，不足时用邻近数补齐。"""
    correct = with_unit(ans, unit)
    out = [correct]
    if fixed:
        for c in fixed:
            s = c if isinstance(c, str) else with_unit(c, unit)
            if s and s not in out and len(out) < 4:
                out.append(s)
    for w in wrong:
        if len(out) >= 4:
            break
        if isinstance(w, (int, float)) and (not math.isfinite(w) or w < 0):
            continue
        s = w if isinstance(w, str) else with_unit(w, unit)
        if s and s not in out:
            out.append(s)
    step = 1
    n = 1
    while len(out) < 4:
        for d in (n, -n):
            v = ans + d * step if isinstance(ans, (int, float)) else None
            if v is not None and v >= 0:
                s = with_unit(v, unit)
                if s not in out:
                    out.append(s)
            if len(out) >= 4:
                break
        n += 1
        if n > 200:
            break
    rng.shuffle(out)
    return out, correct


def grade_topics():
    """返回 {年级: [(题型名, 图标, 生成函数), ...]}。"""
    return {g: list(TOPICS[g]) for g in range(1, 7)}


# ---------------- 一年级 ----------------

def g1_add(rng):
    name = rng.choice(NAMES)
    item, unit = rng.choice([
        ("苹果", "个"), ("橘子", "个"), ("香蕉", "根"), ("草莓", "颗"), ("桃子", "个"), ("梨", "个"),
        ("铅笔", "支"), ("橡皮", "块"), ("尺子", "把"), ("笔记本", "本"), ("彩笔", "支"),
        ("积木", "块"), ("贴纸", "张"), ("气球", "个"), ("玻璃球", "颗"), ("小汽车", "辆"),
    ])
    a, b = rng.randint(1, 9), rng.randint(1, 9)
    ans = a + b
    text = f"{name}有 {a} {unit}{item}，妈妈又买来 {b} {unit}，现在一共有多少{unit}？"
    return dict(text=text, ans=ans, unit=unit, icon="🍎", mode="choice",
                steps=[f"求一共有多少，用加法：{a} + {b} = {ans}（{unit}）。", f"答：一共有 {ans} {unit}。"],
                hint="把原来的和又买来的合在一起。",
                wrong=[abs(a - b), a * b, ans + 1])


def g1_sub(rng):
    name = rng.choice(NAMES)
    food, unit = rng.choice([
        ("苹果", "个"), ("橘子", "个"), ("香蕉", "根"), ("草莓", "颗"), ("桃子", "个"), ("梨", "个"),
        ("饼干", "块"), ("糖果", "颗"), ("饺子", "个"),
    ])
    a = rng.randint(5, 20)
    b = rng.randint(1, a - 1)
    ans = a - b
    text = f"盘子里有 {a} {unit}{food}，{name}吃掉了 {b} {unit}，还剩多少{unit}？"
    return dict(text=text, ans=ans, unit=unit, icon="🍊", mode="choice",
                steps=[f"求还剩多少，用减法：{a} − {b} = {ans}（{unit}）。", f"答：还剩 {ans} {unit}。"],
                hint="从总数里去掉吃掉的，就是剩下的。",
                wrong=[a + b, b, ans + 1])


def g1_compare(rng):
    n1, n2 = pick_two_names(rng)
    a, d = rng.randint(5, 20), rng.randint(2, 8)
    if rng.random() < 0.5:
        ans = a + d
        text = f"{n1}有 {a} 朵花，{n2}比{n1}多 {d} 朵，{n2}有多少朵？"
        steps = [f"{n2}比{n1}多 {d} 朵，用加法：{a} + {d} = {ans}（朵）。", f"答：{n2}有 {ans} 朵。"]
        hint = "谁比谁多，求多的那个用加法。"
    else:
        ans = a
        text = f"{n1}有 {a + d} 朵花，{n2}比{n1}少 {d} 朵，{n2}有多少朵？"
        steps = [f"{n2}比{n1}少 {d} 朵，用减法：{a + d} − {d} = {ans}（朵）。", f"答：{n2}有 {ans} 朵。"]
        hint = "谁比谁少，求少的那个用减法。"
    return dict(text=text, ans=ans, unit="朵", icon="🌸", mode="choice",
                steps=steps, hint=hint, wrong=[a + d + 1, a - d, d])


def g1_queue(rng):
    name = rng.choice(NAMES)
    a, b = rng.randint(1, 15), rng.randint(1, 15)
    ans = a + b + 1
    text = f"同学们排队做操，{name}前面有 {a} 人，后面有 {b} 人，这一队一共有多少人？"
    return dict(text=text, ans=ans, unit="人", icon="🚶", mode="choice",
                steps=[f"前面 {a} 人 + {name} 1 人 + 后面 {b} 人 = {ans}（人）。", f"答：这一队一共有 {ans} 人。"],
                hint="别忘了把说话的小朋友自己也数进去。",
                wrong=[a + b, ans - 1, ans + 1])


def g1_read(rng):
    name = rng.choice(NAMES)
    a, b = rng.randint(5, 30), rng.randint(5, 30)
    ans = a + b
    text = f"{name}看一本故事书，第一天看了 {a} 页，第二天看了 {b} 页，两天一共看了多少页？"
    return dict(text=text, ans=ans, unit="页", icon="📖", mode="choice",
                steps=[f"两天看的页数合起来：{a} + {b} = {ans}（页）。", f"答：两天一共看了 {ans} 页。"],
                hint="把两天看的页数加起来。",
                wrong=[abs(a - b), ans - 1, ans + 10])


def g1_shop(rng):
    name = rng.choice(NAMES)
    p, q = rng.randint(1, 10), rng.randint(1, 10)
    ans = p + q
    text = f"{name}买一支铅笔 {p} 元，一块橡皮 {q} 元，一共要付多少元？"
    return dict(text=text, ans=ans, unit="元", icon="🛒", mode="choice",
                steps=[f"把两样东西的价钱合起来：{p} + {q} = {ans}（元）。", f"答：一共要付 {ans} 元。"],
                hint="求一共花多少钱，用加法。",
                wrong=[abs(p - q), ans + 1, ans + 10])


def g1_age(rng):
    name = rng.choice(NAMES)
    age, d = rng.randint(4, 12), rng.randint(2, 10)
    ans = age + d
    text = f"{name}今年 {age} 岁，姐姐比{name}大 {d} 岁，姐姐今年多少岁？"
    return dict(text=text, ans=ans, unit="岁", icon="🎂", mode="choice",
                steps=[f"姐姐比{name}大 {d} 岁，用加法：{age} + {d} = {ans}（岁）。", f"答：姐姐今年 {ans} 岁。"],
                hint="求比谁大几岁的那个人的年龄，用加法。",
                wrong=[age - d, d, ans + 1])


def g1_overlap(rng):
    name = rng.choice(NAMES)
    k, m = rng.randint(2, 12), rng.randint(2, 12)
    ans = k + m - 1
    text = f"小朋友们排成一排，从左边数{name}是第 {k} 个，从右边数是第 {m} 个，这一排一共有多少人？"
    return dict(text=text, ans=ans, unit="人", icon="🧒", mode="choice",
                steps=[f"从左数和从右数，{name}都被数了一次，要减去 1。",
                       f"{k} + {m} − 1 = {ans}（人）。"],
                hint="同一个人被数了两次，记得减去 1。",
                wrong=[k + m, ans - 1, ans + 1])


def g1_time(rng):
    name = rng.choice(NAMES)
    activity = rng.choice(["写作业", "看书", "画画", "练琴"])
    h1 = rng.randint(1, 10)
    h2 = rng.randint(h1 + 1, min(12, h1 + 3))
    ans = h2 - h1
    text = f"{name}上午 {h1} 时开始{activity}，{h2} 时结束，一共{activity}了几小时？"
    return dict(text=text, ans=ans, unit="小时", icon="⏰", mode="choice",
                steps=[f"结束时刻减去开始时刻：{h2} − {h1} = {ans}（小时）。", f"答：一共{activity}了 {ans} 小时。"],
                hint="经过时间 = 结束时刻 − 开始时刻。",
                wrong=[h1 + h2, ans + 1, h2])


def g1_pattern(rng):
    name = rng.choice(NAMES)
    s, d = rng.randint(1, 30), rng.randint(2, 9)
    seq = [s, s + d, s + 2 * d, s + 3 * d]
    ans = s + 4 * d
    text = f"{name}发现一列数：{seq[0]}，{seq[1]}，{seq[2]}，{seq[3]}，… 照这样排下去，第 5 个数是多少？"
    return dict(text=text, ans=ans, unit="", icon="🔢", mode="choice",
                steps=[f"后一个数都比前一个数多 {d}。", f"{seq[3]} + {d} = {ans}。"],
                hint="先找出相邻两个数相差多少。",
                wrong=[ans + d, ans - 1, seq[3] + 1])


# ---------------- 二年级 ----------------

def g2_mul(rng):
    m, n = rng.randint(2, 9), rng.randint(2, 9)
    item, unit = rng.choice([("彩笔", "支"), ("铅笔", "支"), ("牛奶", "盒"), ("鸡蛋", "个"), ("乒乓球", "个")])
    ans = m * n
    text = f"每盒有 {m} {unit}{item}，{n} 盒一共有多少{unit}？"
    return dict(text=text, ans=ans, unit=unit, icon="✖️", mode="choice",
                steps=[f"求 {n} 个 {m} 是多少，用乘法：{m} × {n} = {ans}（{unit}）。", f"答：一共有 {ans} {unit}。"],
                hint="每盒同样多，求几盒一共多少，用乘法。",
                wrong=[m + n, ans + 1, ans - m])


def g2_div_share(rng):
    n, k = rng.randint(2, 9), rng.randint(2, 9)
    total = n * k
    item, unit = rng.choice([
        ("苹果", "个"), ("橘子", "个"), ("香蕉", "根"), ("草莓", "颗"), ("桃子", "个"), ("梨", "个"),
        ("糖果", "颗"), ("饼干", "块"), ("贴纸", "张"),
    ])
    text = f"把 {total} {unit}{item}平均分给 {n} 个小朋友，每人分到多少{unit}？"
    return dict(text=text, ans=k, unit=unit, icon="🍬", mode="choice",
                steps=[f"把 {total} 平均分成 {n} 份，用除法：{total} ÷ {n} = {k}（{unit}）。", f"答：每人分到 {k} {unit}。"],
                hint="平均分，求每份多少，用除法。",
                wrong=[total - n, k + 1, total])


def g2_div_contain(rng):
    m, n = rng.randint(2, 9), rng.randint(2, 9)
    total = m * n
    item, pack = rng.choice([("鸡蛋", "盒"), ("乒乓球", "盒"), ("糖果", "袋"), ("苹果", "箱"), ("月饼", "盒")])
    text = f"{total} 个{item}，每{pack}装 {m} 个，可以装几{pack}？"
    return dict(text=text, ans=n, unit=pack, icon="🥚", mode="choice",
                steps=[f"看 {total} 里面有几个 {m}，用除法：{total} ÷ {m} = {n}（{pack}）。", f"答：可以装 {n} {pack}。"],
                hint="求一个数里有几个另一个数，用除法。",
                wrong=[m, total - m, n + 1])


def g2_mix(rng):
    a = rng.randint(20, 90)
    b = rng.randint(5, min(a, 40))
    c = rng.randint(3, 20)
    ans = a - b + c
    text = f"公交车上原有 {a} 人，到站后下去 {b} 人，又上来 {c} 人，现在车上有多少人？"
    return dict(text=text, ans=ans, unit="人", icon="🚌", mode="choice",
                steps=[f"先算下去后还剩：{a} − {b} = {a - b}（人）。", f"再加上来的：{a - b} + {c} = {ans}（人）。"],
                hint="按事情发生的顺序，先减后加。",
                wrong=[a + b - c, a - b, a + c])


def g2_compare2(rng):
    n1, n2 = pick_two_names(rng)
    a, d = rng.randint(10, 60), rng.randint(2, 20)
    ans = 2 * a + d
    text = f"{n1}跳绳 {a} 下，{n2}比{n1}多跳 {d} 下，两人一共跳了多少下？"
    return dict(text=text, ans=ans, unit="下", icon="🪢", mode="choice",
                steps=[f"{n2}跳了 {a} + {d} = {a + d} 下。", f"两人一共 {a} + {a + d} = {ans} 下。"],
                hint="先求出第二个人跳了多少下，再合起来。",
                wrong=[a + d, 2 * a, ans + d])


def g2_multiple(rng):
    n1, n2 = pick_two_names(rng)
    a, k = rng.randint(2, 20), rng.randint(2, 5)
    ans = a * k
    text = f"{n1}有 {a} 张卡片，{n2}的卡片数是{n1}的 {k} 倍，{n2}有多少张？"
    return dict(text=text, ans=ans, unit="张", icon="🃏", mode="choice",
                steps=[f"求 {a} 的 {k} 倍是多少，用乘法：{a} × {k} = {ans}（张）。", f"答：{n2}有 {ans} 张。"],
                hint="求一个数的几倍，用乘法。",
                wrong=[a + k, ans - a, ans + 1])


def g2_change(rng):
    name = rng.choice(NAMES)
    p = rng.randint(20, 90)
    ans = 100 - p
    text = f"{name}买一个书包花了 {p} 元，付给收银员 100 元，应找回多少元？"
    return dict(text=text, ans=ans, unit="元", icon="💵", mode="choice",
                steps=[f"找回的钱 = 付的钱 − 花的钱：100 − {p} = {ans}（元）。", f"答：应找回 {ans} 元。"],
                hint="付的钱减去商品价钱，就是找回的钱。",
                wrong=[p, ans + 10, 100 + p])


def g2_time(rng):
    name = rng.choice(NAMES)
    h = rng.randint(1, 11)
    m1 = rng.randint(0, 50)
    d = rng.randint(5, min(40, 59 - m1))
    m2 = m1 + d
    text = f"{name}从 {h} 时 {m1} 分开始看书，看到 {h} 时 {m2} 分，一共看了多少分钟？"
    return dict(text=text, ans=d, unit="分钟", icon="📚", mode="choice",
                steps=[f"在同一小时内，用结束分钟减开始分钟：{m2} − {m1} = {d}（分钟）。", f"答：一共看了 {d} 分钟。"],
                hint="开始和结束在同一个小时，直接用分钟数相减。",
                wrong=[m2 + m1, m2, d + 5])


def g2_unit(rng):
    a, b = rng.randint(1, 9), rng.randint(0, 99)
    ans = 100 * a + b
    text = f"一条彩带长 {a} 米 {b} 厘米，合多少厘米？"
    return dict(text=text, ans=ans, unit="厘米", icon="📏", mode="choice",
                steps=[f"1 米 = 100 厘米，{a} 米 = {100 * a} 厘米。", f"{100 * a} + {b} = {ans}（厘米）。"],
                hint="先把米换成厘米，再加剩下的厘米。",
                wrong=[a + b, 10 * a + b, ans + 100])


def g2_age(rng):
    name = rng.choice(NAMES)
    child = rng.randint(6, 12)
    mother = rng.randint(30, 45)
    years = rng.randint(1, 10)
    ans = mother - child
    text = f"今年{name} {child} 岁，妈妈 {mother} 岁，{years} 年后妈妈比{name}大几岁？"
    return dict(text=text, ans=ans, unit="岁", icon="👩", mode="choice",
                steps=["两人的年龄差不会随时间改变。", f"{mother} − {child} = {ans}（岁）。"],
                hint="两个人一起长大，年龄差始终不变。",
                wrong=[ans + years, mother + years, child + years])


# ---------------- 三年级 ----------------

def g3_mul2(rng):
    m, n = rng.randint(12, 99), rng.randint(2, 9)
    ans = m * n
    text = f"每箱牛奶有 {m} 盒，{n} 箱一共有多少盒？"
    return dict(text=text, ans=ans, unit="盒", icon="🥛", mode="input",
                steps=[f"求 {n} 个 {m} 是多少，用乘法：{m} × {n} = {ans}（盒）。", f"答：一共有 {ans} 盒。"],
                hint="用每箱的盒数乘箱数。",
                wrong=[m + n, ans + 10, ans - m])


def g3_add3(rng):
    a = rng.randint(100, 900)
    b = rng.randint(50, 300)
    if rng.random() < 0.6:
        ans = a + b
        text = f"图书馆原有 {a} 本书，又买来 {b} 本，现在一共有多少本？"
        steps = [f"原来的加上新买的：{a} + {b} = {ans}（本）。", f"答：现在一共有 {ans} 本。"]
        hint = "又买来，说明数量增加，用加法。"
    else:
        ans = a - b
        text = f"图书馆原有 {a} 本书，借出 {b} 本，还剩多少本？"
        steps = [f"原有的减去借出的：{a} − {b} = {ans}（本）。", f"答：还剩 {ans} 本。"]
        hint = "借出，说明数量减少，用减法。"
    return dict(text=text, ans=ans, unit="本", icon="📚", mode="input",
                steps=steps, hint=hint, wrong=[a + b, ans + 10, abs(a - b) + 100])


def g3_divrem(rng):
    n = rng.randint(3, 9)
    q = rng.randint(10, 99)
    r = rng.randint(1, n - 1)
    total = n * q + r
    text = f"有 {total} 个气球，每 {n} 个扎成一束，最多能扎成几束？"
    return dict(text=text, ans=q, unit="束", icon="🎈", mode="input",
                steps=[f"{total} ÷ {n} = {q}（束）……{r}（个）。", f"答：最多能扎 {q} 束，还剩 {r} 个。"],
                hint="余下的不够再扎一束，商就是最多能扎的束数。",
                wrong=[q + 1, q - 1, q + r])


def g3_multiple(rng):
    a, k = rng.randint(20, 80), rng.randint(2, 5)
    ans = a * k
    text = f"果园里有苹果树 {a} 棵，梨树的棵数是苹果树的 {k} 倍，梨树有多少棵？"
    return dict(text=text, ans=ans, unit="棵", icon="🌳", mode="input",
                steps=[f"求 {a} 的 {k} 倍：{a} × {k} = {ans}（棵）。", f"答：梨树有 {ans} 棵。"],
                hint="几倍就是几个这样的数，用乘法。",
                wrong=[a + k, ans - a, ans + k])


def g3_rect(rng):
    l = rng.randint(8, 40)
    w = rng.randint(3, l - 1)
    ans = 2 * (l + w)
    text = f"一个长方形花坛，长 {l} 米，宽 {w} 米，它的周长是多少米？"
    return dict(text=text, ans=ans, unit="米", icon="🟦", mode="input",
                steps=[f"长方形周长 =（长 + 宽）× 2。", f"（{l} + {w}）× 2 = {ans}（米）。"],
                hint="周长是围一圈的长度，长和宽各算两次。",
                wrong=[l + w, l * w, 2 * l + w])


def g3_square(rng):
    s = rng.randint(3, 60)
    ctx = rng.choice(["手帕", "相框", "方桌", "花园"])
    ans = 4 * s
    text = f"一块正方形{ctx}，边长 {s} 厘米，它的周长是多少厘米？"
    return dict(text=text, ans=ans, unit="厘米", icon="🟨", mode="input",
                steps=[f"正方形四条边一样长：{s} × 4 = {ans}（厘米）。", f"答：周长是 {ans} 厘米。"],
                hint="正方形周长 = 边长 × 4。",
                wrong=[2 * s, s * s, ans + 4])


def g3_time(rng):
    name = rng.choice(NAMES)
    h1 = rng.randint(8, 11)
    m1 = rng.randint(0, 50)
    dur = rng.randint(10, 110)
    total = h1 * 60 + m1 + dur
    h2, m2 = total // 60, total % 60
    text = f"{name} {h1} 时 {m1} 分开始写作业，{h2} 时 {m2} 分写完，一共用了多少分钟？"
    return dict(text=text, ans=dur, unit="分钟", icon="✏️", mode="input",
                steps=[f"从 {h1} 时 {m1} 分到 {h2} 时 {m2} 分，经过 {dur} 分钟。", f"答：一共用了 {dur} 分钟。"],
                hint="可以先把两个时刻都换成分钟数再相减。",
                wrong=[m2 - m1, dur + 10, (h2 - h1) * 60 + m2])


def g3_mass(rng):
    a, b = rng.randint(5, 25), rng.randint(2, 8)
    item = rng.choice(["苹果", "大米", "面粉", "橘子"])
    ans = a * b
    text = f"一箱{item}重 {a} 千克，{b} 箱一共重多少千克？"
    return dict(text=text, ans=ans, unit="千克", icon="⚖️", mode="input",
                steps=[f"求 {b} 个 {a} 千克：{a} × {b} = {ans}（千克）。", f"答：一共重 {ans} 千克。"],
                hint="每箱同样重，用乘法求总重量。",
                wrong=[a + b, ans + a, ans - 5])


def g3_fraction(rng):
    n = rng.randint(2, 12)
    k = rng.randint(1, n - 1)
    ctx = rng.choice(["蛋糕", "披萨", "西瓜", "巧克力"])
    name = rng.choice(NAMES)
    ans = f"{k}/{n}"
    fixed = [f"{k}/{n + 1}", f"{k + 1}/{n}", f"{k + 1}/{n + 1}", f"{n - k}/{n}",
             f"1/{n}", f"{n - k + 1}/{n}", f"{k}/{n + 2}", f"{k + 2}/{n + 1}"]
    text = f"把一个{ctx}平均分成 {n} 份，{name}吃了 {k} 份，吃掉的占这个{ctx}的几分之几？"
    return dict(text=text, ans=ans, unit="", icon="🍰", mode="choice", choices=fixed,
                steps=[f"平均分成 {n} 份，每份是 1/{n}。", f"{k} 份就是 {k}/{n}。"],
                hint="分母是平均分的份数，分子是吃掉的份数。",
                wrong=[])


def g3_shop2(rng):
    name = rng.choice(NAMES)
    p = rng.randint(5, 20)
    n = rng.randint(2, 5)
    a = rng.randint(50, 200)
    if n * p >= a:
        a = n * p + rng.randint(5, 50)
    ans = a - n * p
    text = f"{name}带了 {a} 元，买了 {n} 本 {p} 元的笔记本，还剩多少元？"
    return dict(text=text, ans=ans, unit="元", icon="🛍️", mode="input",
                steps=[f"买笔记本花了 {n} × {p} = {n * p}（元）。", f"还剩 {a} − {n * p} = {ans}（元）。"],
                hint="先算一共花了多少，再从带的钱里减去。",
                wrong=[a - n, a - p, ans + p])


# ---------------- 四年级 ----------------

def g4_mul3x2(rng):
    n, p = rng.randint(12, 99), rng.randint(100, 999)
    ans = n * p
    text = f"学校买了 {n} 套课桌椅，每套 {p} 元，一共花了多少元？"
    return dict(text=text, ans=ans, unit="元", icon="🪑", mode="input",
                steps=[f"总价 = 单价 × 数量：{p} × {n} = {ans}（元）。", f"答：一共花了 {ans} 元。"],
                hint="用每套的价钱乘套数。",
                wrong=[n + p, ans + 100, ans - p])


def g4_div2(rng):
    n, k = rng.randint(12, 99), rng.randint(10, 99)
    total = n * k
    text = f"学校有 {total} 本图书，平均分给 {n} 个班，每个班分到多少本？"
    return dict(text=text, ans=k, unit="本", icon="📗", mode="input",
                steps=[f"把 {total} 平均分成 {n} 份：{total} ÷ {n} = {k}（本）。", f"答：每个班分到 {k} 本。"],
                hint="平均分，求每份多少，用除法。",
                wrong=[n, k + 10, total - n])


def g4_speed(rng):
    v, t = rng.randint(40, 120), rng.randint(2, 12)
    ans = v * t
    text = f"一辆汽车每小时行驶 {v} 千米，{t} 小时行驶多少千米？"
    return dict(text=text, ans=ans, unit="千米", icon="🚗", mode="input",
                steps=[f"路程 = 速度 × 时间：{v} × {t} = {ans}（千米）。", f"答：{t} 小时行驶 {ans} 千米。"],
                hint="路程 = 速度 × 时间。",
                wrong=[v + t, v * (t + 1), ans - v])


def g4_price(rng):
    p, n = rng.randint(8, 50), rng.randint(3, 20)
    ans = p * n
    text = f"每支钢笔 {p} 元，买 {n} 支一共需要多少元？"
    return dict(text=text, ans=ans, unit="元", icon="🖊️", mode="input",
                steps=[f"总价 = 单价 × 数量：{p} × {n} = {ans}（元）。", f"答：一共需要 {ans} 元。"],
                hint="每支价钱乘支数。",
                wrong=[p + n, ans + p, ans - n])


def g4_area_rect(rng):
    l, w = rng.randint(10, 90), rng.randint(10, 90)
    ans = l * w
    text = f"一个长方形操场，长 {l} 米，宽 {w} 米，面积是多少平方米？"
    return dict(text=text, ans=ans, unit="平方米", icon="🏟️", mode="input",
                steps=[f"长方形面积 = 长 × 宽 = {l} × {w} = {ans}（平方米）。", f"答：面积是 {ans} 平方米。"],
                hint="面积是铺满平面的大小，用长乘宽。",
                wrong=[2 * (l + w), l + w, ans + 10])


def g4_bignum(rng):
    a, b = rng.randint(1, 99), rng.randint(0, 9999)
    ans = a * 10000 + b
    text = f"一个数由 {a} 个万和 {b} 个一组成，这个数是多少？"
    return dict(text=text, ans=ans, unit="", icon="🔢", mode="input",
                steps=[f"{a} 个万是 {a * 10000}。", f"{a * 10000} + {b} = {ans}。"],
                hint="万位上的数表示几个万，个位上的数表示几个一。",
                wrong=[a * 1000 + b, a * 10000, a + b])


def g4_angle(rng):
    a = rng.randint(20, 100)
    b = rng.randint(20, 100 - min(10, 180 - a - 20))
    if a + b >= 180:
        b = 180 - a - 10
    c = 180 - a - b
    text = f"一个三角形中，∠1 = {a}°，∠2 = {b}°，∠3 是多少度？"
    return dict(text=text, ans=c, unit="°", icon="📐", mode="input",
                steps=[f"三角形内角和是 180°。", f"180 − {a} − {b} = {c}（度）。"],
                hint="三角形三个内角加起来一定是 180°。",
                wrong=[a + b, 180 - a, 180 - b])


def g4_tree(rng):
    d, n = rng.randint(3, 10), rng.randint(5, 40)
    L = d * n
    ctx = rng.choice(["小路", "跑道", "河堤"])
    ans = n + 1
    text = f"在一条长 {L} 米的{ctx}一旁植树，每隔 {d} 米栽一棵（两端都栽），一共要栽多少棵？"
    return dict(text=text, ans=ans, unit="棵", icon="🌲", mode="input",
                steps=[f"{L} 米里有 {n} 个 {d} 米，分成 {n} 段。", f"两端都栽：{n} + 1 = {ans}（棵）。"],
                hint="两端都栽时，棵数 = 段数 + 1。",
                wrong=[n, n + 2, n - 1])


def g4_chicken(rng):
    c, r = rng.randint(1, 30), rng.randint(1, 20)
    h = c + r
    f = 2 * c + 4 * r
    text = f"笼子里有鸡和兔共 {h} 只，一共有 {f} 条腿，兔有多少只？"
    return dict(text=text, ans=r, unit="只", icon="🐰", mode="input",
                steps=[f"假设全是鸡，腿数是 {2 * h} 条，比实际少 {f - 2 * h} 条。", f"每只兔比鸡多 2 条腿，兔有 {r} 只。"],
                hint="假设全是鸡，看少的腿数里有几个 2。",
                wrong=[c, r + 1, r - 1])


def g4_average(rng):
    avg = rng.randint(60, 90)
    x, y = rng.randint(1, 8), rng.randint(1, 8)
    vals = [avg - x, avg + x, avg - y, avg + y]
    rng.shuffle(vals)
    text = f"小明四次数学测验的成绩分别是 {vals[0]} 分、{vals[1]} 分、{vals[2]} 分、{vals[3]} 分，平均分是多少？"
    return dict(text=text, ans=avg, unit="分", icon="📊", mode="input",
                steps=[f"总分 = {vals[0]} + {vals[1]} + {vals[2]} + {vals[3]} = {sum(vals)}（分）。",
                       f"平均分 = {sum(vals)} ÷ 4 = {avg}（分）。"],
                hint="平均数 = 总数量 ÷ 总份数。",
                wrong=[max(vals), min(vals), avg + 5])


# ---------------- 五年级 ----------------

def g5_decimal_mul(rng):
    p = rng.choice([x / 2 for x in range(5, 20)])
    w = rng.choice([x / 10 for x in range(12, 51)])
    ans = round2(p * w)
    text = f"每千克苹果 {fmt_num(p)} 元，买 {fmt_num(w)} 千克，一共需要多少元？"
    return dict(text=text, ans=ans, unit="元", icon="🍎", mode="input",
                steps=[f"总价 = 单价 × 数量：{fmt_num(p)} × {fmt_num(w)} = {fmt_num(ans)}（元）。",
                       f"答：一共需要 {fmt_num(ans)} 元。"],
                hint="小数乘法先按整数算，再点上小数点。",
                wrong=[round2(p + w), round2(ans + 1), round2(p * w * 10)])


def g5_decimal_div(rng):
    p = rng.choice([x / 2 for x in range(5, 32)])
    w = rng.choice([x / 10 for x in range(15, 51)])
    total = round2(p * w)
    ans = round2(p)
    text = f"买 {fmt_num(w)} 千克香蕉一共花了 {fmt_num(total)} 元，每千克香蕉多少元？"
    return dict(text=text, ans=ans, unit="元", icon="🍌", mode="input",
                steps=[f"单价 = 总价 ÷ 数量：{fmt_num(total)} ÷ {fmt_num(w)} = {fmt_num(ans)}（元）。",
                       f"答：每千克香蕉 {fmt_num(ans)} 元。"],
                hint="已知总价和数量，求单价用除法。",
                wrong=[round2(total - w), round2(ans + 0.5), round2(total * w)])


def g5_triangle(rng):
    b = rng.randint(4, 30)
    h = rng.randint(4, 20)
    if (b * h) % 2:
        h += 1
    ans = round2(b * h / 2)
    text = f"一个三角形交通标志，底是 {b} 分米，高是 {h} 分米，面积是多少平方分米？"
    return dict(text=text, ans=ans, unit="平方分米", icon="🔺", mode="input",
                steps=[f"三角形面积 = 底 × 高 ÷ 2。", f"{b} × {h} ÷ 2 = {fmt_num(ans)}（平方分米）。"],
                hint="三角形面积别忘了除以 2。",
                wrong=[b * h, b + h, round2(ans + b)])


def g5_parallelogram(rng):
    b, h = rng.randint(3, 20), rng.randint(2, 15)
    ans = b * h
    text = f"一个平行四边形花坛，底是 {b} 米，高是 {h} 米，面积是多少平方米？"
    return dict(text=text, ans=ans, unit="平方米", icon="▱", mode="input",
                steps=[f"平行四边形面积 = 底 × 高 = {b} × {h} = {ans}（平方米）。", f"答：面积是 {ans} 平方米。"],
                hint="平行四边形面积 = 底 × 高。",
                wrong=[b + h, ans // 2, ans + b])


def g5_trapezoid(rng):
    a = rng.randint(3, 20)
    b = rng.randint(a + 1, 25)
    h = rng.randint(2, 16)
    if ((a + b) * h) % 2:
        h += 1
    ans = round2((a + b) * h / 2)
    text = f"一个梯形水渠的横截面，上底 {a} 米，下底 {b} 米，高 {h} 米，面积是多少平方米？"
    return dict(text=text, ans=ans, unit="平方米", icon="🔷", mode="input",
                steps=[f"梯形面积 =（上底 + 下底）× 高 ÷ 2。", f"（{a} + {b}）× {h} ÷ 2 = {fmt_num(ans)}（平方米）。"],
                hint="先把上底和下底加起来，再乘高除以 2。",
                wrong=[(a + b) * h, a + b + h, round2(ans + a)])


def g5_lcm(rng):
    a = rng.randint(2, 20)
    b = rng.randint(2, 20)
    while b == a:
        b = rng.randint(2, 20)
    if rng.random() < 0.55:
        ans = math.lcm(a, b)
        text = f"{a} 和 {b} 的最小公倍数是多少？"
        steps = [f"分别列举 {a} 和 {b} 的倍数，找出最小的公共倍数。", f"{a} 和 {b} 的最小公倍数是 {ans}。"]
        hint = "先看较大数的倍数，再找能被另一个数整除的最小数。"
    else:
        ans = math.gcd(a, b)
        text = f"{a} 和 {b} 的最大公因数是多少？"
        steps = [f"分别列举 {a} 和 {b} 的因数，找出最大的公共因数。", f"{a} 和 {b} 的最大公因数是 {ans}。"]
        hint = "找出两个数共有的因数中最大的一个。"
    return dict(text=text, ans=ans, unit="", icon="🔗", mode="input",
                steps=steps, hint=hint, wrong=[a * b, abs(a - b), a + b])


def g5_equation(rng):
    n1, n2 = pick_two_names(rng)
    k = rng.randint(2, 4)
    base = rng.randint(5, 40)
    s = base * (k + 1)
    ans = base * k
    text = f"{n1}和{n2}一共有 {s} 张卡片，{n1}的张数是{n2}的 {k} 倍，{n1}有多少张？"
    return dict(text=text, ans=ans, unit="张", icon="🃏", mode="input",
                steps=[f"把{n2}看作 1 份，{n1}就是 {k} 份，一共 {k + 1} 份。",
                       f"每份 {s} ÷ {k + 1} = {base} 张，{n1}有 {base} × {k} = {ans} 张。"],
                hint="先求总份数，再求每份是多少。",
                wrong=[base, s, ans + base])


def g5_meeting(rng):
    n1, n2 = pick_two_names(rng)
    v1, v2 = rng.randint(40, 80), rng.randint(40, 80)
    t = rng.randint(2, 8)
    d = (v1 + v2) * t
    text = f"两地相距 {d} 米，{n1}每分钟走 {v1} 米，{n2}每分钟走 {v2} 米，两人同时从两地相向而行，几分钟后相遇？"
    return dict(text=text, ans=t, unit="分钟", icon="🚶", mode="input",
                steps=[f"两人每分钟共走 {v1} + {v2} = {v1 + v2}（米）。", f"相遇时间 = {d} ÷ {v1 + v2} = {t}（分钟）。"],
                hint="相向而行，先把两人的速度加起来。",
                wrong=[v1 + v2, t + 1, d // v1])


def g5_decimal_shop(rng):
    n = rng.randint(2, 6)
    p = rng.choice([x / 2 for x in range(5, 41)])
    total = round2(n * p)
    while total > 90:
        p = rng.choice([x / 2 for x in range(5, 41)])
        total = round2(n * p)
    pay = 50 if total < 45 else 100
    ans = round2(pay - total)
    text = f"买 {n} 本练习本，每本 {fmt_num(p)} 元，付了 {pay} 元，应找回多少元？"
    return dict(text=text, ans=ans, unit="元", icon="🧾", mode="input",
                steps=[f"买练习本花了 {n} × {fmt_num(p)} = {fmt_num(total)}（元）。",
                       f"找回 {pay} − {fmt_num(total)} = {fmt_num(ans)}（元）。"],
                hint="先算总价，再用付的钱减去总价。",
                wrong=[round2(pay - p), round2(total), round2(ans + 1)])


def g5_volume(rng):
    l, w, h = rng.randint(2, 12), rng.randint(2, 12), rng.randint(2, 12)
    ans = l * w * h
    text = f"一个长方体水箱，从里面量长 {l} 分米、宽 {w} 分米、高 {h} 分米，它的容积是多少升？"
    return dict(text=text, ans=ans, unit="升", icon="🧊", mode="input",
                steps=[f"容积 = 长 × 宽 × 高 = {l} × {w} × {h} = {ans}（立方分米）。",
                       f"1 立方分米 = 1 升，所以容积是 {ans} 升。"],
                hint="先算立方分米，再换成升。",
                wrong=[2 * (l + w) * h, l + w + h, ans + l])


# ---------------- 六年级 ----------------

def g6_fraction_mul(rng):
    n = rng.randint(2, 8)
    k = rng.randint(1, n - 1)
    B = rng.randint(2, 20)
    N = n * B
    ans = k * B
    name = rng.choice(NAMES)
    text = f"一本故事书有 {N} 页，{name}看了全书的 {k}/{n}，{name}看了多少页？"
    return dict(text=text, ans=ans, unit="页", icon="📖", mode="input",
                steps=[f"把全书 {N} 页平均分成 {n} 份，每份 {B} 页。", f"{B} × {k} = {ans}（页）。"],
                hint="先求 1 份是多少页，再乘看的份数。",
                wrong=[N * k, B, ans + n])


def g6_fraction_div(rng):
    n = rng.randint(2, 8)
    k = rng.randint(1, n - 1)
    B = rng.randint(2, 20)
    w = k * B
    total = n * B
    text = f"一袋大米，吃了它的 {k}/{n}，正好是 {w} 千克。这袋大米原来有多少千克？"
    return dict(text=text, ans=total, unit="千克", icon="🌾", mode="input",
                steps=[f"{w} 千克对应 {k} 份，每份 {w} ÷ {k} = {B} 千克。", f"整袋有 {n} 份：{B} × {n} = {total}（千克）。"],
                hint="已知一部分占几分之几，先求 1 份，再求整体。",
                wrong=[w * n, w + k, total - k])


def g6_discount(rng):
    p = rng.randint(2, 50) * 10
    d = rng.randint(5, 9)
    ans = round2(p * d / 10)
    text = f"一件衣服原价 {p} 元，现在打 {d} 折出售，现价是多少元？"
    return dict(text=text, ans=ans, unit="元", icon="👕", mode="input",
                steps=[f"打 {d} 折就是按原价的 {d * 10}% 出售。", f"{p} × {d}/10 = {fmt_num(ans)}（元）。"],
                hint="几折就是原价的十分之几。",
                wrong=[p - d * 10, round2(p * (10 - d) / 10), p - d])


def g6_attendance(rng):
    cls = rng.choice(["六（1）班", "六（2）班", "六（3）班", "五年级（1）班", "五年级（2）班", "四年级（1）班"])
    n = rng.choice([20, 25, 50, 100])
    m = n - rng.randint(0, n // 5)
    ans = m * 100 // n
    text = f"{cls}共有 {n} 人，今天出勤 {m} 人，出勤率是多少？"
    return dict(text=text, ans=ans, unit="%", icon="🏫", mode="input",
                steps=[f"出勤率 = 出勤人数 ÷ 总人数 × 100%。", f"{m} ÷ {n} × 100% = {ans}%。"],
                hint="用出勤人数除以总人数，再化成百分数。",
                wrong=[100 - ans, m, n - m])


def g6_circumference(rng):
    r = rng.randint(1, 30)
    ctx = rng.choice(["花坛", "水池", "草坪", "喷泉", "广场"])
    ans = round2(2 * 3.14 * r)
    text = f"一个圆形{ctx}的半径是 {r} 米，它的周长是多少米？"
    return dict(text=text, ans=ans, unit="米", icon="⭕", mode="input",
                steps=[f"圆的周长 C = 2πr，取 π = 3.14。", f"2 × 3.14 × {r} = {fmt_num(ans)}（米）。"],
                hint="周长 = 2 × 3.14 × 半径。",
                wrong=[round2(3.14 * r), round2(3.14 * r * r), round2(2 * 3.14 * r + 1)])


def g6_circle_area(rng):
    r = rng.randint(1, 25)
    ctx = rng.choice(["花坛", "水池", "草坪", "喷泉", "广场"])
    ans = round2(3.14 * r * r)
    text = f"一个圆形{ctx}的半径是 {r} 米，它的面积是多少平方米？"
    return dict(text=text, ans=ans, unit="平方米", icon="🟠", mode="input",
                steps=[f"圆的面积 S = πr²，取 π = 3.14。", f"3.14 × {r} × {r} = {fmt_num(ans)}（平方米）。"],
                hint="面积 = 3.14 × 半径 × 半径。",
                wrong=[round2(2 * 3.14 * r), round2(3.14 * r), round2(ans + 3.14)])


def g6_cylinder(rng):
    r = rng.randint(1, 10)
    h = rng.randint(2, 20)
    ctx = rng.choice(["储水罐", "油桶", "水泥柱", "木桶"])
    ans = round2(3.14 * r * r * h)
    text = f"一个圆柱形{ctx}，底面半径 {r} 分米，高 {h} 分米，它的体积是多少立方分米？"
    return dict(text=text, ans=ans, unit="立方分米", icon="🥫", mode="input",
                steps=[f"底面积 = 3.14 × {r} × {r} = {fmt_num(round2(3.14 * r * r))}（平方分米）。",
                       f"体积 = 底面积 × 高 = {fmt_num(ans)}（立方分米）。"],
                hint="圆柱体积 = 底面积 × 高。",
                wrong=[round2(3.14 * r * 2 * h), round2(3.14 * r * r), round2(ans + 3.14)])


def g6_cone(rng):
    r = rng.randint(1, 10)
    h = rng.choice([3, 6, 9, 12, 15, 18, 21, 24, 27, 30])
    ctx = rng.choice(["沙堆", "麦堆", "煤堆", "圆锥零件"])
    ans = round2(3.14 * r * r * h / 3)
    text = f"一个圆锥形{ctx}，底面半径 {r} 米，高 {h} 米，它的体积是多少立方米？"
    return dict(text=text, ans=ans, unit="立方米", icon="🍦", mode="input",
                steps=[f"底面积 = 3.14 × {r} × {r} = {fmt_num(round2(3.14 * r * r))}（平方米）。",
                       f"圆锥体积 = 底面积 × 高 ÷ 3 = {fmt_num(ans)}（立方米）。"],
                hint="圆锥体积是等底等高圆柱体积的三分之一。",
                wrong=[round2(3.14 * r * r * h), round2(3.14 * r * r * h / 2), round2(ans + 3.14)])


def g6_ratio(rng):
    small = rng.randint(1, 4)
    big = rng.randint(small + 1, 5)
    k = rng.randint(2, 20)
    total = (small + big) * k
    ans = big * k
    text = f"把 {total} 本书按 {small}:{big} 分给两个班，较多的班分到多少本？"
    return dict(text=text, ans=ans, unit="本", icon="📚", mode="input",
                steps=[f"总份数 = {small} + {big} = {small + big} 份，每份 {total} ÷ {small + big} = {k} 本。",
                       f"较多的班有 {big} 份：{k} × {big} = {ans} 本。"],
                hint="先求总份数和每份数量，再乘较多的份数。",
                wrong=[small * k, k, total - small * k + k])


def g6_work(rng):
    pa, pb, base = rng.choice([(6, 3, 2), (12, 4, 3), (10, 15, 6), (8, 8, 4), (20, 5, 4),
                               (30, 6, 5), (15, 10, 6), (24, 8, 6), (12, 6, 4), (30, 20, 12),
                               (18, 9, 6), (16, 16, 8)])
    m = rng.randint(1, 15)
    a, b, ans = pa * m, pb * m, base * m
    ctx = rng.choice(["修路", "建桥", "挖水渠", "装修", "绿化"])
    text = f"一项{ctx}工程，甲队单独做 {a} 天完成，乙队单独做 {b} 天完成，两队合作几天完成？"
    return dict(text=text, ans=ans, unit="天", icon="🏗️", mode="input",
                steps=[f"把工程总量看作 1，甲队每天完成 1/{a}，乙队每天完成 1/{b}。",
                       f"合作需要 1 ÷ (1/{a} + 1/{b}) = {ans}（天）。"],
                hint="把总工程量看作单位 1，先求两队一天合做几分之几。",
                wrong=[a + b, base, ans + 1])


def g6_concentration(rng):
    m = rng.randint(1, 10) * 100
    p = rng.choice([5, 10, 15, 20, 25, 30, 35, 40])
    ctx, solute = rng.choice([("盐水", "盐"), ("糖水", "糖"), ("药水", "药"), ("消毒水", "消毒液")])
    ans = m * p // 100
    text = f"配制 {m} 克{ctx}，含{solute}率是 {p}%，其中{solute}有多少克？"
    return dict(text=text, ans=ans, unit="克", icon="🧪", mode="input",
                steps=[f"{solute}的质量 = {ctx}质量 × 含{solute}率。", f"{m} × {p}% = {ans}（克）。"],
                hint="求一个数的百分之几是多少，用乘法。",
                wrong=[m * p, m // p, ans + 10])


def g6_interest(rng):
    m = rng.randint(1, 10) * 1000
    y = rng.randint(1, 5)
    rate = rng.choice([1.5, 2.0, 2.5, 3.0, 3.5, 4.0, 4.5])
    ans = round2(m * rate / 100 * y)
    text = f"把 {m} 元存入银行，定期 {y} 年，年利率是 {fmt_num(rate)}%，到期后可得利息多少元？"
    return dict(text=text, ans=ans, unit="元", icon="🏦", mode="input",
                steps=[f"利息 = 本金 × 年利率 × 存期。", f"{m} × {fmt_num(rate)}% × {y} = {fmt_num(ans)}（元）。"],
                hint="利息 = 本金 × 利率 × 时间。",
                wrong=[m * y, round2(m * rate / 100), round2(ans / y)])


TOPICS = {
    1: [
        ("加法应用题", "🍎", g1_add),
        ("减法应用题", "🍊", g1_sub),
        ("比多比少", "🌸", g1_compare),
        ("排队问题", "🚶", g1_queue),
        ("读书页数", "📖", g1_read),
        ("购物付钱", "🛒", g1_shop),
        ("年龄问题", "🎂", g1_age),
        ("重叠计数", "🧒", g1_overlap),
        ("经过时间", "⏰", g1_time),
        ("找规律", "🔢", g1_pattern),
    ],
    2: [
        ("乘法应用题", "✖️", g2_mul),
        ("平均分", "🍬", g2_div_share),
        ("包含除法", "🥚", g2_div_contain),
        ("加减混合", "🚌", g2_mix),
        ("比多求和", "🪢", g2_compare2),
        ("倍数问题", "🃏", g2_multiple),
        ("购物找零", "💵", g2_change),
        ("经过时间", "📚", g2_time),
        ("长度单位", "📏", g2_unit),
        ("年龄差", "👩", g2_age),
    ],
    3: [
        ("两位数乘法", "🥛", g3_mul2),
        ("三位数加减", "📚", g3_add3),
        ("有余数除法", "🎈", g3_divrem),
        ("倍数问题", "🌳", g3_multiple),
        ("长方形周长", "🟦", g3_rect),
        ("正方形周长", "🟨", g3_square),
        ("经过时间", "✏️", g3_time),
        ("质量计算", "⚖️", g3_mass),
        ("分数初步", "🍰", g3_fraction),
        ("购物剩余", "🛍️", g3_shop2),
    ],
    4: [
        ("三位数乘法", "🪑", g4_mul3x2),
        ("除法分班", "📗", g4_div2),
        ("速度路程", "🚗", g4_speed),
        ("单价总价", "🖊️", g4_price),
        ("长方形面积", "🏟️", g4_area_rect),
        ("大数组成", "🔢", g4_bignum),
        ("三角形内角", "📐", g4_angle),
        ("植树问题", "🌲", g4_tree),
        ("鸡兔同笼", "🐰", g4_chicken),
        ("平均数", "📊", g4_average),
    ],
    5: [
        ("小数乘法", "🍎", g5_decimal_mul),
        ("小数除法", "🍌", g5_decimal_div),
        ("三角形面积", "🔺", g5_triangle),
        ("平行四边形面积", "▱", g5_parallelogram),
        ("梯形面积", "🔷", g5_trapezoid),
        ("公因数公倍数", "🔗", g5_lcm),
        ("和倍问题", "🃏", g5_equation),
        ("相遇问题", "🚶", g5_meeting),
        ("小数购物", "🧾", g5_decimal_shop),
        ("长方体容积", "🧊", g5_volume),
    ],
    6: [
        ("分数乘法", "📖", g6_fraction_mul),
        ("分数除法", "🌾", g6_fraction_div),
        ("折扣问题", "👕", g6_discount),
        ("出勤率", "🏫", g6_attendance),
        ("圆的周长", "⭕", g6_circumference),
        ("圆的面积", "🟠", g6_circle_area),
        ("圆柱体积", "🥫", g6_cylinder),
        ("圆锥体积", "🍦", g6_cone),
        ("按比分配", "📚", g6_ratio),
        ("工程问题", "🏗️", g6_work),
        ("浓度问题", "🧪", g6_concentration),
        ("利息问题", "🏦", g6_interest),
    ],
}


def _finalize(p, mode, rng):
    ans = p["ans"]
    unit = p.get("unit", "")
    if isinstance(ans, str):
        correct = ans
        choices = [correct]
        for c in p.get("choices", []) + p.get("wrong", []):
            s = c if isinstance(c, str) else with_unit(c, unit)
            if s and s not in choices:
                choices.append(s)
        if len(choices) < 4:
            raise ValueError(f"分数选项不足：{p['text']}")
        rng.shuffle(choices)
        p["choices"] = choices[:4]
        if correct not in p["choices"]:
            p["choices"][0] = correct
            rng.shuffle(p["choices"])
        p["answerText"] = correct
    else:
        ans = round2(ans)
        if not math.isfinite(ans) or ans < 0:
            raise ValueError(f"答案异常：{p['text']} -> {ans}")
        if mode == "choice":
            p["choices"], correct = make_choices(ans, unit, p.get("wrong", []), rng, p.get("choices"))
            p["answerText"] = correct
        else:
            p["answerText"] = with_unit(ans, unit)
        p["ans"] = ans
    p["mode"] = mode
    p.pop("wrong", None)
    return p


def build_words(existing=None):
    games = list(existing or [])
    used_ids = {g["id"] for g in games}
    used_names = {g["name"] for g in games}
    used_texts = set()
    rng = random.Random(20270101)
    added = Counter()
    samples = {}

    for grade in range(1, 7):
        topics = TOPICS[grade]
        count = GRADE_COUNTS[grade]
        base, rem = divmod(count, len(topics))
        buckets = []
        for ti, (topic_name, icon, gen) in enumerate(topics):
            need = base + (1 if ti < rem else 0)
            bucket = []
            attempts = 0
            while len(bucket) < need and attempts < need * 120:
                attempts += 1
                try:
                    p = gen(rng)
                except Exception as exc:  # 生成参数异常时继续尝试
                    continue
                if not p or p["text"] in used_texts:
                    continue
                mode = "choice" if isinstance(p["ans"], str) else p.get("mode", "input")
                if mode == "input" and (len(bucket) % 4 == 0):
                    mode = "choice"
                try:
                    p = _finalize(p, mode, rng)
                except ValueError:
                    continue
                used_texts.add(p["text"])
                p["_n"] = len(bucket) + 1
                p["topic"] = topic_name
                p["icon"] = icon
                bucket.append(p)
            if len(bucket) < need:
                raise RuntimeError(f"题量不足：{GRADE_NAMES[grade]} {topic_name} 只生成 {len(bucket)}/{need}")
            buckets.append(bucket)

        # 轮流出题，让同年级列表里题型交错，而不是 130 道同题型连排
        merged = []
        idx = 0
        while any(idx < len(b) for b in buckets):
            for b in buckets:
                if idx < len(b):
                    merged.append(b[idx])
            idx += 1

        for seq, p in enumerate(merged, 1):
            gid = f"w-{grade}-{seq:04d}"
            if gid in used_ids:
                raise ValueError(f"重复 ID: {gid}")
            used_ids.add(gid)
            title = f"{GRADE_NAMES[grade]}·{p['topic']}·第{p['_n']:03d}题"
            if title in used_names:
                title = f"{title}·{seq}"
            used_names.add(title)
            cfg = {
                "text": p["text"],
                "answer": p["ans"],
                "answerText": p["answerText"],
                "unit": p.get("unit", ""),
                "grade": grade,
                "topic": p["topic"],
                "hint": True,
                "hintText": p["hint"],
                "steps": p["steps"],
                "target": 1,
                "lives": 3,
                "limit": 0,
                "mode": p["mode"],
            }
            if p["mode"] == "choice":
                cfg["choices"] = p["choices"]
            games.append({
                "id": gid,
                "name": title,
                "en": f"WORD G{grade}",
                "category": f"word-g{grade}",
                "icon": p.get("icon", "📝"),
                "difficulty": GRADE_DIFF[grade],
                "desc": f"小学{GRADE_NAMES[grade]}应用题：{p['topic']}。答对后可查看分步解析。",
                "controls": "数字键盘输入答案，Enter 提交" if p["mode"] == "input" else "点击 A/B/C/D 选择答案",
                "engine": "w-apply",
                "cfg": cfg,
            })
            added[grade] += 1
            if grade not in samples:
                samples[grade] = p

    print(f"小学数学应用题：新增 {sum(added.values())} 道 -> " +
          "，".join(f"{GRADE_NAMES[g]} {added[g]} 道" for g in range(1, 7)))
    for grade in range(1, 7):
        s = samples.get(grade)
        if s:
            print(f"  样例 {GRADE_NAMES[grade]}：{s['text']} 答案 {s['answerText']}")
    return games


if __name__ == "__main__":
    import json

    path = ROOT / "games.json"
    existing = json.loads(path.read_text(encoding="utf-8")) if path.exists() else []
    base = [g for g in existing if not str(g.get("category", "")).startswith("word-g")]
    out = build_words(base)
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("总条目：", len(out), "->", path)
