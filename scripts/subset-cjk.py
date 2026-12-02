"""生成中文展示字子集：fonts/noto-sc-display-900.woff2

来源：Google Fonts 的 Noto Sans SC 可变字（OFL 1.1，许可证副本见
fonts/OFL-NotoSansSC.txt）。原始可变字 16.95 MB，不入库，放在
仓库外的 E:\\opencode\\.assets-src\\NotoSansSC-wght.ttf（需要时从
https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf 重新下载）。

用字表只有一个来源：scripts/cjk-title-charset.txt（由 scripts/cjk-display.mjs 从
真正使用展示字的页面/脚本里抽出来）。所以顺序固定是：
    node scripts/cjk-display.mjs      # 刷新用字表
    python scripts/subset-cjk.py      # 重新切字体
    powershell scripts/build-static.ps1 && powershell scripts/check-build.ps1

OFL 第 3 条：改过的字体不能沿用保留字体名（这份的 RFN 是 'Source'）。
所以派生字体改名为 "Kaibang Display SC"，CSS 里也用这个名字。

依赖：pip install fonttools brotli（系统 Python 若被 PEP 668 挡住，用 venv）。
"""

from __future__ import annotations

import sys
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HERE = Path(__file__).resolve().parent
SITE = HERE.parent
MANIFEST = SITE / "scripts" / "cjk-title-charset.txt"
OUT = SITE / "fonts" / "noto-sc-display-900.woff2"
SRC_CANDIDATES = [
    Path(r"E:\opencode\.assets-src\NotoSansSC-wght.ttf"),
    Path(
        r"E:\文档\默认项目\.assets-src\NotoSansSC-wght.ttf"
    ),  # 2026-12-01 工作区迁移前的旧路径
    Path(r"C:\Users\myq13\AppData\Local\Temp\opencode\fontsub\NotoSansSC.ttf"),
]
FAMILY = "Kaibang Display SC"
WEIGHT = 900


def find_src() -> Path:
    for p in SRC_CANDIDATES:
        if p.exists():
            return p
    sys.exit(
        "找不到 Noto Sans SC 可变字。请下载后放到 "
        f"{SRC_CANDIDATES[0]}\n"
        "  https://cdn.jsdelivr.net/gh/google/fonts@main/ofl/notosanssc/"
        "NotoSansSC%5Bwght%5D.ttf"
    )


def main() -> int:
    if not MANIFEST.exists():
        sys.exit(f"缺少用字表 {MANIFEST}，先跑 node scripts/cjk-display.mjs")
    chars = [c for c in MANIFEST.read_text(encoding="utf-8").strip()]
    if not chars:
        sys.exit("用字表是空的")

    src = find_src()
    font = TTFont(str(src))
    instancer.instantiateVariableFont(font, {"wght": WEIGHT}, inplace=True)

    opt = Options()
    opt.layout_features = ["kern"]
    opt.hinting = False
    opt.desubroutinize = True
    opt.drop_tables += ["GSUB", "GPOS", "GDEF"]
    sub = Subsetter(options=opt)
    sub.populate(unicodes=[ord(c) for c in chars])
    sub.subset(font)

    # 改名避开 OFL 保留字体名（这份的 RFN 是 'Source'）；子集属于 Modified Version。
    # 版权/商标/作者/许可证字段保留原样。
    for rec in list(font["name"].names):
        if rec.nameID == 1:
            rec.string = FAMILY
        elif rec.nameID == 6:
            rec.string = FAMILY.replace(" ", "") + str(WEIGHT)
        elif rec.nameID == 4:
            rec.string = f"{FAMILY} {WEIGHT}"
        elif rec.nameID == 16:
            rec.string = FAMILY
        elif rec.nameID == 17:
            rec.string = str(WEIGHT)
        elif rec.nameID == 3:
            rec.string = f"{FAMILY}:{WEIGHT}"

    font.flavor = "woff2"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    font.save(str(OUT))
    print(
        f"{OUT.relative_to(SITE)}: {len(set(chars))} CJK glyphs, "
        f"wght={WEIGHT}, family={FAMILY!r} -> {OUT.stat().st_size / 1024:.1f} KB"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
