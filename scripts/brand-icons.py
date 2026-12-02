#!/usr/bin/env python3
# scripts/brand-icons.py —— 闭源条目的头像品牌核对与官方图标抓取（只处理 lic:"Proprietary" 的条目）
#
# 为什么要这一步：闭源条目的 repo 只是「头像线索」，站点不发它的链接。
# 原先管线按 repo 的 owner 抓 github.com/<owner>.png，遇到 owner 账号不是品牌方就把陌生人的头像放上去了
# （实测：Slack 抓到个人账号 Jason Hansen、Lucidchart 抓到 Lucid Desktop、Shortcut 抓到挪威 shortcut.no、
#  Height 抓到个人账号 Linkjun、Affinity 三个条目抓到个人账号 serif）。
# 规则（2026-12-02 定）：头像确实来自该品牌才留——GitHub 账号的主页/推特域名与条目官网同域才算数；
#  否则改抓官网自己的图标（apple-touch-icon / og:image / favicon，短边 ≥128px 才收）；都拿不到就删图标，走首字母。
#
# 结果写在 scripts/icon-brand.json（缓存，避免每次重跑都打 GitHub API 与官网）：
#   { "slack": {"status":"gh","name":"Slack","domain":"slack.com","official":"https://slack.com/"} , ... }
#   status: gh = 用 GitHub 账号头像；site = 用官网图标（文件已落盘）；none = 没有可信图标，走首字母
# 用法：python scripts/brand-icons.py [--refresh] [--no-fetch]
import json, os, re, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICON_DIR = os.path.join(ROOT, "assets", "icons")
MAP = os.path.join(ROOT, "scripts", "icon-brand.json")
SIZE = 168
MIN_SRC = 128  # 官网图标短边下限，低于这个缩到 168 会糊
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36"
REFRESH = "--refresh" in sys.argv
NO_FETCH = "--no-fetch" in sys.argv
# 一个品牌用多个可注册域时要显式写在这里，别靠「域名主名相同」猜：
# shortcut.no（挪威公司 Shortcut AS）与本项目收录的 shortcut.com（Shortcut 看板）就是同名不同家。
DOMAIN_ALIAS = {"google.dev": "google.com"}

from PIL import Image


def grab(url, timeout=20):
    err = "未知错误"
    for _ in range(2):
        try:
            req = urllib.request.Request(
                url, headers={"User-Agent": UA, "Accept": "*/*"}
            )
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read(), r.headers.get("content-type", "")
        except Exception as e:
            err = e
            time.sleep(1)
    print(f"  取不到 {url}: {err}")
    return None, ""


def domain(u):
    if not u:
        return ""
    u = u.strip().lower()
    u = re.sub(r"^[a-z]+://", "", u)
    u = u.split("/")[0].split(":")[0]
    parts = [p for p in u.split(".") if p]
    if len(parts) >= 2:
        # 粗略 eTLD+1：两段制后缀（co.uk/com.au 等）取三段，其余取两段
        if len(parts) >= 3 and parts[-2] in (
            "co",
            "com",
            "net",
            "org",
            "ac",
            "gov",
            "edu",
        ):
            return ".".join(parts[-3:])
        return ".".join(parts[-2:])
    return u


data = open(os.path.join(ROOT, "data", "tools-data.js"), encoding="utf-8").read()
objs = [m.group(0) for m in re.finditer(r"\{[^{}]*\}", data)]
closed = {}
for o in objs:
    if 'lic:"Proprietary"' not in o:
        continue
    rm = re.search(r'repo:"([^/"]+)(?:/([^"]*))?"', o)
    om = re.search(r'official:"([^"]*)"', o)
    nm = re.search(r'name:"([^"]*)"', o)
    if not rm:
        continue
    owner = rm.group(1).strip()
    # repo 只写一个词（没有 owner/）的闭源条目：那个词就是前端的图标键，不去 GitHub 认账号，只认官网图标
    if not re.fullmatch(r"[A-Za-z0-9](|-?[A-Za-z0-9-]{0,38}[A-Za-z0-9])", owner or ""):
        continue
    if not rm.group(2):
        closed.setdefault(
            owner.lower(),
            {
                "official": om.group(1) if om else "",
                "name": nm.group(1) if nm else "",
                "owner": owner,
                "nolink": True,
            },
        )
        continue
    closed.setdefault(
        owner.lower(),
        {
            "official": om.group(1) if om else "",
            "name": nm.group(1) if nm else "",
            "owner": owner,
        },
    )
print(f"闭源带 repo 线索的条目：{len(closed)} 个 owner")

brand = {}
if os.path.exists(MAP) and not REFRESH:
    brand = json.load(open(MAP, encoding="utf-8"))

todo = [o for o in closed if o not in brand]
print(f"要核对的 owner：{len(todo)}（缓存里已有 {len(brand)}）")
for key in todo:
    info = closed[key]
    if info.get("nolink"):
        # repo 只是一个词、不是 owner/repo 形状：GitHub 上没有对应仓库，直接走官网图标
        brand[key] = {
            "status": "?",
            "name": info["name"],
            "domain": domain(info["official"]),
            "official": info["official"],
            "acc": [],
            "why": "repo 只有一个词，只认官网图标",
        }
        continue
    b, _ = grab(f"https://api.github.com/users/{info['owner']}")
    if not b:
        # 取不到账号信息（多半是匿名限额）就别下结论：不写缓存，下次再核，
        # 也不去动它的图标，免得把限额失败当成「这个账号不是品牌方」
        print(f"  {key:<18} 未核对（GitHub 账号信息取不到，保留现状，下次重跑再核）")
        continue
    j = json.loads(b.decode())
    off = domain(info["official"])
    acc = set()
    for f in ("blog", "twitter_username"):
        raw = (j.get(f) or "").strip()
        if f == "twitter_username" and "." not in raw:
            continue  # 推特用户名不是域名，别当成官网线索
        d = domain(raw)
        if d:
            acc.add(d)
    nm = (j.get("name") or "").strip()
    typ = (j.get("type") or "").strip().lower()
    root = off.split(".")[0] if off else ""
    acc_alias = {DOMAIN_ALIAS.get(a, a) for a in acc}
    # 一个品牌用多个可注册域的情况只按显式别名认（例如 Google 的开发者主页在 ai.google.dev）。
    # 不按「域名主名相同」认：shortcut.no（挪威 Shortcut AS）与本项目收录的 shortcut.com 就是撞在这个坑上。
    off_alias = DOMAIN_ALIAS.get(off, off)
    if acc and (off in acc or off_alias in acc_alias):
        status, why = "gh", "同可注册域"
    elif not acc and typ == "organization" and root and root in nm.lower():
        status, why = "gh", "组织名含品牌词且账号未填官网"
    else:
        status, why = (
            "?",
            (
                f"账号域名 {','.join(sorted(acc)) or '-'} 与官网 {off or '-'} 不同"
                if acc
                else f"账号 {typ or '?'}「{nm or '-'}」无官网线索"
            ),
        )
    if status == "gh":
        brand[key] = {
            "status": "gh",
            "name": nm,
            "domain": off,
            "official": info["official"],
            "acc": sorted(acc),
            "why": why,
        }
    else:
        brand[key] = {
            "status": "?",
            "name": nm,
            "domain": off,
            "official": info["official"],
            "acc": sorted(acc),
            "why": why,
        }
    print(
        f"  {key:<18} {status:<4} {why:<26} 账号={nm or '-':<26} 账号域名={','.join(sorted(acc)) or '-':<26} 官网={off}"
    )
    time.sleep(0.8)


def fit_save(im, path):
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
    im.save(path, "WEBP", quality=85)


def site_icon(url, out_path):
    """按 apple-touch-icon → icon → og:image → /apple-touch-icon.png → /favicon.ico 的顺序试，取第一个短边 ≥MIN_SRC 的图。"""
    html, _ = grab(url)
    cands = []
    if html:
        t = html.decode("utf-8", "ignore")
        base = re.match(r"^(https?://[^/]+)", url)
        origin = base.group(1) if base else ""
        pats = [
            r'<link[^>]+rel="apple-touch-icon"[^>]+href="([^"]+)"',
            r'<link[^>]+href="([^"]+)"[^>]+rel="apple-touch-icon"',
            r'<link[^>]+rel="icon"[^>]+href="([^"]+)"',
            r'property="og:image"[^>]+content="([^"]+)"',
            r'content="([^"]+)"[^>]+property="og:image"',
        ]
        for p in pats:
            for m in re.finditer(p, t, re.I):
                href = m.group(1).strip()
                if href.startswith("//"):
                    href = "https:" + href
                elif href.startswith("/"):
                    href = origin + href
                elif not href.startswith("http"):
                    continue
                if href not in cands:
                    cands.append(href)
        for p in (
            "/apple-touch-icon.png",
            "/apple-touch-icon-precomposed.png",
            "/favicon.ico",
        ):
            if origin and origin + p not in cands:
                cands.append(origin + p)
    for href in cands[:8]:
        b, ctype = grab(href)
        if not b:
            continue
        try:
            im = Image.open(__import__("io").BytesIO(b))
            im.load()
        except Exception:
            continue
        if min(im.width, im.height) < MIN_SRC:
            print(f"    跳过 {href}（{im.width}x{im.height} 小于 {MIN_SRC}px）")
            continue
        # 只收接近正方形的图：og:image 常是 1200x630 的宣传图，居中裁出来是一张广告画面，不是品牌标识
        if abs(im.width - im.height) > max(2, int(0.02 * max(im.width, im.height))):
            print(
                f"    跳过 {href}（{im.width}x{im.height} 不是方形图，看着像宣传图不像 logo）"
            )
            continue
        fit_save(im, out_path)
        return href, im.size
    return None, None


fixed = removed = kept = 0
for key, info in closed.items():
    rec = brand.get(key) or {}
    webp = os.path.join(ICON_DIR, f"{key}.webp")
    if rec.get("status") == "gh" and not os.path.exists(webp):
        # 判成 gh 但文件不在（账号用的是字母占位图或抓失败）：退回抓官网图标，别直接吃首字母
        print(f"  {key}：GitHub 账号头像不在盘上，改试官网图标")
        rec["status"] = "?"
    if rec.get("status") == "gh":
        kept += 1
        continue
    if rec.get("status") == "site" and os.path.exists(webp):
        continue
    if NO_FETCH:
        continue
    src, size = site_icon(info["official"], webp) if info["official"] else (None, None)
    if src:
        brand[key] = {
            **rec,
            "status": "site",
            "src": src,
            "px": list(size) if size else [],
        }
        print(f"  ✓ {key} 用官网图标 {src} {size}")
        fixed += 1
    else:
        brand[key] = {**rec, "status": "none"}
        if os.path.exists(webp):
            os.remove(webp)
            print(f"  ✗ {key} 拿不到可信图标，删掉 {key}.webp（走首字母）")
        else:
            print(f"  ✗ {key} 没有可信图标（走首字母）")
        removed += 1

json.dump(
    dict(sorted(brand.items())),
    open(MAP, "w", encoding="utf-8"),
    ensure_ascii=False,
    indent=1,
)
print(
    f"完成：GitHub 账号可信 {kept} / 换成官网图标 {fixed} / 无图标走首字母 {removed}（含之前已定性的）"
)
print(
    f"已写 {os.path.relpath(MAP, ROOT)}，下一步跑 python scripts/fetch-icons-hd.py 重建 icons.js"
)
