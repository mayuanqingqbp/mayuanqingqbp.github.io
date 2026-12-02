#!/usr/bin/env python3
# scripts/icon-brand-reset.py —— 把 status:"site" 的条目清回待判定（并删掉已落盘的官网图标），
# 用来在判定规则收紧后重跑 brand-icons.py（例如加了「只收方形图」这一条）。
# 用法：python scripts/icon-brand-reset.py [site|none|all]
import json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAP = os.path.join(ROOT, "scripts", "icon-brand.json")
ICON_DIR = os.path.join(ROOT, "assets", "icons")
which = sys.argv[1] if len(sys.argv) > 1 else "site"
m = json.load(open(MAP, encoding="utf-8"))
hit = 0
for k, v in list(m.items()):
    st = v.get("status")
    if which == "all" or st == which:
        webp = os.path.join(ICON_DIR, f"{k}.webp")
        if os.path.exists(webp):
            os.remove(webp)
        v["status"] = "?"
        v.pop("src", None)
        v.pop("px", None)
        v["why"] = (v.get("why") or "") + "（已按新规则重判）"
        hit += 1
json.dump(
    dict(sorted(m.items())),
    open(MAP, "w", encoding="utf-8"),
    ensure_ascii=False,
    indent=1,
)
print(f"已把 {hit} 条 {which} 重置为待判定")
