#!/usr/bin/env python3
# scripts/fetch-icons-hd.py —— 高清图标管线（168px → WebP → icons.js）
# 复刻 fetch-icons.ps1 的全部规则（空白图丢弃、首字母兜底、owner 去重、断点续传），
# 差异只有：抓 size=336 再缩到 168，统一转 WebP，删旧 png/jpg/gif。
# 可重入：已有 ≤168px webp 的直接跳过。
# 尺寸依据：头像最大显示是 84px（site.css 的 .focus-tile .specimen），2 倍屏需要 168px；
# 之前管线名义上写 128px，实际留下了 240 个 460×460 的文件（3.4MB → 1.1MB 都是这种），
# 所以加了 --reencode：不联网，只把现有大图本地缩到 168px，图标一个不少。
# 用法：python scripts/fetch-icons-hd.py [--force] [--reencode]
import json, os, re, sys, time, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICON_DIR = os.path.join(ROOT, "assets", "icons")
os.makedirs(ICON_DIR, exist_ok=True)
FORCE = "--force" in sys.argv
REENCODE = "--reencode" in sys.argv
SIZE = 168  # 落盘尺寸，2 倍屏下覆盖 84px 的最大显示
QUALITY = 85

data = open(os.path.join(ROOT, "data", "tools-data.js"), encoding="utf-8").read()
# 闭源条目的头像先过 scripts/brand-icons.py 的品牌核对：
# status=site 用官网抓来的图标（文件已在 assets/icons 下），status=none 说明 GitHub 上那个账号不是品牌方，
# 一律不抓、并删掉旧图，让卡片退回首字母（原先就是把陌生人头像放上去了）。
brand = {}
bmap = os.path.join(ROOT, "scripts", "icon-brand.json")
if os.path.exists(bmap):
    brand = json.load(open(bmap, encoding="utf-8"))
owners = {}
for m in re.finditer(r'repo:"([^/"]+)/[^"]*"', data):
    o = m.group(1).strip()
    if re.fullmatch(r"[A-Za-z0-9](|-?[A-Za-z0-9-]{0,38}[A-Za-z0-9])", o or ""):
        owners.setdefault(o.lower(), o)
# repo 只有一个词的闭源条目（例如 repo:"replicate"）不在上面的 owner/ 形状里：
# 它们只可能由 brand-icons.py 用官网图标补上，这里登记进来免得图标被当孤儿删掉（不登记就不进 icons.js）。
for k, v in brand.items():
    if v.get("status") == "site":
        owners.setdefault(k, k)
print(f"repo 所有者: {len(owners)}")


def blank(b):
    im = Image.open(__import__("io").BytesIO(b))
    if im.width < 48 or im.height < 48:
        return True
    im = im.convert("RGBA")
    colors = set()
    for y in range(0, im.height, 2):
        for x in range(0, im.width, 2):
            r, g, bl, a = im.getpixel((x, y))
            if a < 24:
                continue
            colors.add((r, g, bl))
            if len(colors) > 2:
                return False
    return True


def fetch(url):
    last = None
    for _ in range(2):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "kaibang-net"})
            with urllib.request.urlopen(req, timeout=20) as r:
                return r.read()
        except Exception as e:
            last = e
            time.sleep(1)
    print(f"  下载失败 {url}: {last}")
    return None


def fit_save(im, path):
    """居中裁方 → 缩到 SIZE → WebP。原先硬编码的 128 统一到这里。"""
    im = im.convert("RGBA") if im.mode in ("RGBA", "P", "LA") else im.convert("RGB")
    w = h = min(im.width, im.height)
    im = im.crop(
        (
            (im.width - w) // 2,
            (im.height - h) // 2,
            (im.width - w) // 2 + w,
            (im.height - h) // 2 + h,
        )
    )
    if im.size != (SIZE, SIZE):
        im = im.resize((SIZE, SIZE), Image.LANCZOS)
    im.save(path, "WEBP", quality=QUALITY)


def reencode_one(webp):
    """--reencode：不联网，把旧管线留下的 460×460 大图本地缩到 SIZE。
    图标一个不少（不抓、不删、不动 icons.js），字节少一大半。"""
    try:
        im = Image.open(webp)
        if im.size[0] <= SIZE:
            return False
        im.load()
        before = os.path.getsize(webp)
        fit_save(im, webp)
        print(
            f"  重编码 {os.path.basename(webp)} {im.size[0]}px  {before}B → {os.path.getsize(webp)}B"
        )
        return True
    except Exception as e:
        print(f"  重编码失败 {webp}: {e}")
        return False


ok = skip = miss = fail = 0
for key, owner in owners.items():
    webp = os.path.join(ICON_DIR, f"{key}.webp")
    st = (brand.get(key) or {}).get("status")
    if st in ("site", "none"):
        if st == "none":
            if os.path.exists(webp):
                os.remove(webp)
                print(f"  删 {key}.webp：GitHub 账号 {owner} 不是品牌方，走首字母")
        elif not os.path.exists(webp):
            print(
                f"  {key}：品牌核对判定应使用官网图标，但文件不在（先跑 scripts/brand-icons.py）"
            )
        skip += 1
        continue
    if REENCODE:
        if os.path.exists(webp) and reencode_one(webp):
            ok += 1
        else:
            skip += 1
        continue
    if not FORCE and os.path.exists(webp):
        try:
            if Image.open(webp).size[0] <= SIZE:
                skip += 1
                continue
        except Exception:
            pass
    b = fetch(f"https://github.com/{owner}.png?size={SIZE * 2}")
    if b:
        try:
            im = Image.open(__import__("io").BytesIO(b))
            if not blank(b):
                fit_save(im, webp)
                ok += 1
            else:
                miss += 1  # 纯色占位图：删旧文件，走首字母兜底
        except Exception as e:
            print(f"  解析失败 {owner}: {e}")
            fail += 1
            continue
    else:
        fail += 1
    # 该 owner 若已有新 webp 或确认空白：清掉旧格式文件
    if os.path.exists(webp) or not b is None:
        for ext in ("png", "jpg", "gif"):
            old = os.path.join(ICON_DIR, f"{key}.{ext}")
            if os.path.exists(old) and os.path.exists(webp):
                os.remove(old)
    time.sleep(0.04)

# 重建 icons.js（仅拥有者有合法 webp 的；顺序与 tools-data 出现顺序一致）
entries = [
    (k, f"/assets/icons/{k}.webp")
    for k in owners
    if os.path.exists(os.path.join(ICON_DIR, f"{k}.webp"))
]
body = ",\n".join(f'  "{k}":"{v}"' for k, v in entries)
out = (
    f"/* 生成物：由 scripts/fetch-icons-hd.py 抓 github.com/<owner>.png?size=128 转 WebP 得到，勿手改。\n"
    f" * 抓不到图标的条目走 app.js 里的首字母兜底。\n * 共 {len(entries)} 个所有者。 */\n"
    f"const ICONS = {{\n{body}\n}};\n"
)
open(os.path.join(ROOT, "data", "icons.js"), "w", encoding="utf-8").write(out)

# 清理孤儿文件（不在 owners 里的图标）
orphans = [f for f in os.listdir(ICON_DIR) if f.rsplit(".", 1)[0].lower() not in owners]
for f in orphans:
    os.remove(os.path.join(ICON_DIR, f))
print(
    f"完成: 新抓 {ok} / 跳过 {skip} / 空白丢弃 {miss} / 失败 {fail} / 孤儿清理 {len(orphans)}"
)
print(f"icons.js 条目: {len(entries)}")
