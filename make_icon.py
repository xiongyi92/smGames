#!/usr/bin/env python3
"""生成桌面快捷方式与浏览器标签页图标 static/favicon.ico（纯标准库，无需 Pillow）。

图案：金色硬币 + 白色五角星 + 糖果色描边，与「小金游戏厅」品牌一致。
"""

from __future__ import annotations

import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "static" / "favicon.ico"
SIZE = 64
SS = 4  # 超采样倍数，用于抗锯齿


def lerp(a, b, t):
    return a + (b - a) * t


def mix(c1, c2, t):
    return tuple(int(round(lerp(c1[i], c2[i], t))) for i in range(3))


def in_star(x, y, cx, cy, r_out, r_in, points=5, rot=-math.pi / 2):
    """判断点是否落在五角星内（射线法）。"""
    verts = []
    for i in range(points * 2):
        a = rot + i * math.pi / points
        r = r_out if i % 2 == 0 else r_in
        verts.append((cx + math.cos(a) * r, cy + math.sin(a) * r))
    inside = False
    n = len(verts)
    for i in range(n):
        x1, y1 = verts[i]
        x2, y2 = verts[(i + 1) % n]
        if (y1 > y) != (y2 > y):
            xin = x1 + (y - y1) * (x2 - x1) / (y2 - y1)
            if x < xin:
                inside = not inside
    return inside


def render(size: int) -> list[list[tuple[int, int, int, int]]]:
    """以 size×size 渲染（RGBA 像素）。"""
    px = [[(0, 0, 0, 0)] * size for _ in range(size)]
    c = size / 2.0
    R = size * 0.46
    for y in range(size):
        for x in range(size):
            dx, dy = x + 0.5 - c, y + 0.5 - c
            d = math.hypot(dx, dy)
            # 硬币主体
            if d <= R:
                t = (y / size)
                base = mix((255, 226, 102), (245, 159, 0), t)
                # 边缘描边与内圈高光
                if d >= R - size * 0.055:
                    col = (179, 92, 0)
                    a = 255
                elif d >= R - size * 0.13:
                    col = mix((255, 249, 219), base, 0.35)
                    a = 255
                else:
                    col = base
                    a = 255
                # 左上高光
                hl = max(0.0, 1.0 - math.hypot(dx + R * 0.35, dy + R * 0.4) / (R * 0.85))
                if hl > 0 and d < R - size * 0.13:
                    col = mix(col, (255, 255, 255), hl * 0.45)
                # 五角星
                if in_star(x, y, c, c + size * 0.012, R * 0.56, R * 0.24):
                    col = (255, 253, 245)
                # 小星点
                for ox, oy, rr in ((-0.29, -0.26, 0.05), (0.3, 0.24, 0.045), (0.27, -0.3, 0.04)):
                    if math.hypot(dx - ox * size, dy - oy * size) <= rr * size:
                        col = (255, 255, 255)
                px[y][x] = (col[0], col[1], col[2], a)
            elif d <= R + size * 0.035:
                # 外发光描边
                k = 1.0 - (d - R) / (size * 0.035)
                px[y][x] = (255, 209, 102, int(140 * max(0.0, k)))
    return px


def downsample(px, size: int, ss: int):
    out_size = size // ss
    out = []
    for y in range(out_size):
        row = []
        for x in range(out_size):
            r = g = b = a = 0
            for j in range(ss):
                for i in range(ss):
                    p = px[y * ss + j][x * ss + i]
                    r += p[0] * p[3]
                    g += p[1] * p[3]
                    b += p[2] * p[3]
                    a += p[3]
            n = ss * ss
            if a == 0:
                row.append((0, 0, 0, 0))
            else:
                row.append((r // a, g // a, b // a, a // n))
        out.append(row)
    return out


def encode_png(rows) -> bytes:
    h = len(rows)
    w = len(rows[0])
    raw = bytearray()
    for row in rows:
        raw.append(0)
        for (r, g, b, a) in row:
            raw += bytes((r, g, b, a))

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")


def build_ico(png: bytes, size: int) -> bytes:
    header = struct.pack("<HHH", 0, 1, 1)
    entry = struct.pack("<BBBBHHII", size if size < 256 else 0, size if size < 256 else 0, 0, 0, 1, 32, len(png), 6 + 16)
    return header + entry + png


def main() -> None:
    big = render(SIZE * SS)
    small = downsample(big, SIZE * SS, SS)
    png = encode_png(small)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_bytes(build_ico(png, SIZE))
    print(f"图标已生成：{OUT}（{OUT.stat().st_size} 字节）")


if __name__ == "__main__":
    main()
