#!/usr/bin/env python3
"""루나 가디언 v1.2.0 — Android 앱 아이콘 / 스플래시 이미지 생성 스크립트.

입력:
  assets-src/avatar-1024.png   (여우귀 루나 고해상도 얼굴, 1024x1024)
  assets-src/blackhan.woff     (스플래시 타이틀용 폰트)

출력:
  android-overlay/app/src/main/res/mipmap-*/ic_launcher.png, ic_launcher_round.png, ic_launcher_foreground.png
  android-overlay/app/src/main/res/drawable*/splash.png
  android-overlay/app/src/main/res/values/ic_launcher_background.xml
  downloads/luna-app-icon.png (1024 마스터 프리뷰)

실행:  python3 tools/gen-assets.py   (Pillow + numpy 필요)
"""
from pathlib import Path
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SRC_AVATAR = ROOT / "assets-src" / "avatar-1024.png"
SRC_FONT = ROOT / "assets-src" / "blackhan.woff"
OVERLAY = ROOT / "android-overlay" / "app" / "src" / "main" / "res"
PREVIEW = ROOT.parent.parent.parent / "downloads"  # /workspace/downloads

NAVY = (11, 16, 36)        # #0b1024
NAVY_DEEP = (5, 7, 15)
NAVY_LIGHT = (30, 44, 104)
GOLD_LIGHT = (255, 244, 208)
GOLD = (233, 196, 106)
GOLD_DEEP = (168, 115, 31)


def radial_bg(size, center, inner, mid, outer, r_mid=0.55, r_outer=1.05):
    """부드러운 남색 미드나이트 라디얼 그라데이션."""
    w, h = size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt((xx - center[0]) ** 2 + (yy - center[1]) ** 2) / (max(w, h) * 0.5)
    t = np.clip(d / r_outer, 0, 1)
    c0 = np.array(inner, dtype=np.float32)
    c1 = np.array(mid, dtype=np.float32)
    c2 = np.array(outer, dtype=np.float32)
    a = np.clip(t / r_mid, 0, 1)[..., None]
    b = np.clip((t - r_mid) / (1 - r_mid), 0, 1)[..., None]
    arr = c0 * (1 - a) + c1 * a
    arr = arr * (1 - b) + c2 * b
    return Image.fromarray(arr.astype(np.uint8), "RGB")


def add_stars(img, count=110, seed=11, area=None, max_r=2.2, alpha_max=170):
    """작은 별가루 (홈 화면 아이콘에 반짝임)."""
    rnd = random.Random(seed)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    w, h = img.size
    x0, y0, x1, y1 = area if area else (0, 0, w, h)
    for _ in range(count):
        x = rnd.uniform(x0, x1)
        y = rnd.uniform(y0, y1)
        r = rnd.uniform(0.5, max_r)
        a = int(rnd.uniform(40, alpha_max))
        col = rnd.choice([(255, 244, 208), (200, 220, 255), (255, 255, 255)])
        d.ellipse([x - r, y - r, x + r, y + r], fill=col + (a,))
        if r > max_r * 0.82:  # 십자 반짝임
            L = r * 3.2
            d.line([x - L, y, x + L, y], fill=col + (int(a * 0.55),), width=1)
            d.line([x, y - L, x, y + L], fill=col + (int(a * 0.55),), width=1)
    return Image.alpha_composite(img.convert("RGBA"), layer)


def rounded_mask(size, radius, ss=4):
    """안티앨리어싱된 라운드 사각형 마스크."""
    w, h = size
    m = Image.new("L", (w * ss, h * ss), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle([0, 0, w * ss - 1, h * ss - 1], radius=radius * ss, fill=255)
    return m.resize((w, h), Image.LANCZOS)


def circle_mask(size, ss=4):
    w, h = size
    m = Image.new("L", (w * ss, h * ss), 0)
    d = ImageDraw.Draw(m)
    d.ellipse([0, 0, w * ss - 1, h * ss - 1], fill=255)
    return m.resize((w, h), Image.LANCZOS)


def gold_gradient(size, angle="diag"):
    """금색 그라데이션 이미지 (테두리/텍스트용)."""
    w, h = size
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    if angle == "diag":
        t = (xx / max(w - 1, 1) * 0.55 + yy / max(h - 1, 1) * 0.45)
    elif angle == "vertical":
        t = yy / max(h - 1, 1)
    else:
        t = xx / max(w - 1, 1)
    t = np.clip(t, 0, 1)
    stops = [np.array(c, dtype=np.float32) for c in (GOLD_LIGHT, GOLD, GOLD_DEEP, GOLD_LIGHT)]
    pos = [0.0, 0.38, 0.68, 1.0]
    out = np.zeros((h, w, 3), dtype=np.float32)
    for i in range(len(stops) - 1):
        a, b = pos[i], pos[i + 1]
        seg = np.clip((t - a) / (b - a), 0, 1)[..., None]
        mask = ((t >= a) & (t <= b))[..., None]
        out = np.where(mask, stops[i] * (1 - seg) + stops[i + 1] * seg, out)
    return Image.fromarray(out.astype(np.uint8), "RGB")


def framed_portrait(master, size, radius, border, glow=None):
    """마스터 아이콘 안에 들어갈 '금테 두른 라운드 초상화' RGBA 이미지."""
    ss = 2
    big = size * ss
    # 1) 초상화
    pic = master.resize((big, big), Image.LANCZOS).convert("RGBA")
    pic.putalpha(rounded_mask((big, big), radius * ss))
    canvas = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    if glow:
        # 테두리 바깥 금빛 글로우
        gm = Image.new("L", (big, big), 0)
        gd = ImageDraw.Draw(gm)
        gd.rounded_rectangle([0, 0, big - 1, big - 1], radius=radius * ss, outline=255, width=border * ss * 3)
        gm = gm.filter(ImageFilter.GaussianBlur(glow * ss))
        gl = Image.new("RGBA", (big, big), GOLD + (0,))
        gl.putalpha(gm.point(lambda v: int(v * 0.55)))
        canvas = Image.alpha_composite(canvas, gl)
    canvas = Image.alpha_composite(canvas, pic)
    # 2) 금테두리
    ring = Image.new("L", (big, big), 0)
    rd = ImageDraw.Draw(ring)
    rd.rounded_rectangle([0, 0, big - 1, big - 1], radius=radius * ss, outline=255, width=border * ss)
    gold = gold_gradient((big, big), "diag").convert("RGBA")
    gold.putalpha(ring)
    canvas = Image.alpha_composite(canvas, gold)
    # 3) 안쪽 얇은 하이라이트
    hl = Image.new("L", (big, big), 0)
    hd = ImageDraw.Draw(hl)
    inset = border * ss + max(1, int(1.2 * ss))
    hd.rounded_rectangle([inset, inset, big - 1 - inset, big - 1 - inset],
                         radius=max(1, (radius - border) * ss), outline=255, width=max(1, int(1.1 * ss)))
    hi = Image.new("RGBA", (big, big), (255, 250, 235, 0))
    hi.putalpha(hl.point(lambda v: int(v * 0.45)))
    canvas = Image.alpha_composite(canvas, hi)
    return canvas.resize((size, size), Image.LANCZOS)


def make_master(avatar):
    """1024x1024 런처 아이콘 마스터."""
    S = 1024
    bg = radial_bg((S, S), (S * 0.5, S * 0.42), NAVY_LIGHT, NAVY, NAVY_DEEP)
    img = bg.convert("RGBA")
    img = add_stars(img, count=120, seed=7, area=(0, 0, S, S), max_r=2.4)
    # 중앙 금빛 은은한 후광
    halo = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    hd.ellipse([S * 0.10, S * 0.12, S * 0.90, S * 0.88], fill=(240, 200, 110, 70))
    halo = halo.filter(ImageFilter.GaussianBlur(70))
    img = Image.alpha_composite(img, halo)
    # 초상화 프레임 (약 86% 크기)
    size = 880
    radius = 206
    border = 13
    fp = framed_portrait(avatar, size, radius, border, glow=16)
    x = (S - size) // 2
    y = (S - size) // 2
    img.alpha_composite(fp, (x, y))
    return img.convert("RGB")


def make_foreground(avatar, size):
    """적응형 아이콘 전경 (투명 배경 + 중앙 66% 안전영역에 프레임 초상화)."""
    ss = 2
    big = size * ss
    canvas = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    # 108dp 중 66dp 안전지름 ≈ 61% → 프레임은 64% 크기(살짝 여유)
    fsize = int(round(big * 0.62))
    fp = framed_portrait(avatar, fsize, int(fsize * 0.235), max(2, int(round(fsize * 0.0145))), glow=max(4, fsize // 26))
    canvas.alpha_composite(fp, ((big - fsize) // 2, (big - fsize) // 2))
    return canvas.resize((size, size), Image.LANCZOS)


def make_round(master):
    """원형 레거시 런처 아이콘."""
    S = master.size[0]
    out = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    out.paste(master.convert("RGBA"), (0, 0), circle_mask((S, S)))
    return out


def gradient_text(text, font, fg_grad, stroke=0, stroke_fill=(40, 25, 8)):
    """금색 그라데이션 텍스트 RGBA 반환."""
    tmp = Image.new("RGBA", (1, 1))
    d = ImageDraw.Draw(tmp)
    l, t, r, b = d.textbbox((0, 0), text, font=font, stroke_width=stroke)
    w, h = r - l + 4, b - t + 4
    mask = Image.new("L", (w, h), 0)
    md = ImageDraw.Draw(mask)
    md.text((2 - l, 2 - t), text, font=font, fill=255, stroke_width=stroke, stroke_fill=255)
    grad = fg_grad.resize((w, h), Image.LANCZOS).convert("RGBA")
    grad.putalpha(mask)
    if stroke:
        sm = Image.new("L", (w, h), 0)
        sd = ImageDraw.Draw(sm)
        sd.text((2 - l, 2 - t), text, font=font, fill=255, stroke_width=stroke, stroke_fill=255)
        under = Image.new("RGBA", (w, h), stroke_fill + (0,))
        under.putalpha(sm)
        grad = Image.alpha_composite(under, grad)
    return grad


def make_splash(avatar, w, h, scale=1.0):
    """남색 미드나이트 스플래시 (프레임 아이콘 + 타이틀)."""
    bg = radial_bg((w, h), (w * 0.5, h * 0.44), NAVY_LIGHT, NAVY, NAVY_DEEP).convert("RGBA")
    bg = add_stars(bg, count=max(40, int(w * h / 26000)), seed=23, max_r=max(1.0, min(w, h) * 0.0022))
    short = min(w, h)
    # 후광
    halo = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    hd = ImageDraw.Draw(halo)
    cxp, cyp = w * 0.5, h * 0.43
    rr = short * 0.26 * scale
    hd.ellipse([cxp - rr, cyp - rr, cxp + rr, cyp + rr], fill=(240, 200, 110, 80))
    halo = halo.filter(ImageFilter.GaussianBlur(short * 0.07))
    bg = Image.alpha_composite(bg, halo)
    # 아이콘
    isz = int(short * 0.32 * scale)
    fp = framed_portrait(avatar, isz, int(isz * 0.235), max(2, int(isz * 0.015)), glow=max(5, isz // 26))
    bg.alpha_composite(fp, (int(cxp - isz / 2), int(cyp - isz / 2)))
    # 타이틀
    try:
        f_main = ImageFont.truetype(str(SRC_FONT), int(short * 0.105 * scale))
        f_sub = ImageFont.truetype(str(SRC_FONT), int(short * 0.026 * scale))
    except Exception:
        f_main = f_sub = ImageFont.load_default()
    title = gradient_text("루나 가디언", f_main, gold_gradient((800, 160), "vertical"), stroke=max(1, int(short * 0.0026)))
    tx = int(w * 0.5 - title.size[0] / 2)
    ty = int(cyp + isz * 0.5 + short * 0.055 * scale)
    shadow = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    sd.bitmap((tx + 4, ty + 6), title.split()[3], fill=(0, 0, 0, 170)) if False else None
    sh = Image.new("RGBA", title.size, (0, 0, 0, 0))
    sh.putalpha(title.split()[3].point(lambda v: int(v * 0.55)))
    sh = sh.filter(ImageFilter.GaussianBlur(max(2, short * 0.006)))
    bg.alpha_composite(sh, (tx + 3, ty + 6))
    bg.alpha_composite(title, (tx, ty))
    # 서브 영문
    sub = "L U N A   G U A R D I A N"
    st = gradient_text(sub, f_sub, gold_gradient((600, 60), "horizontal"))
    bg.alpha_composite(st, (int(w * 0.5 - st.size[0] / 2), int(ty + title.size[1] + short * 0.012 * scale)))
    # 하단 버전
    try:
        f_v = ImageFont.truetype(str(SRC_FONT), int(short * 0.02 * scale))
    except Exception:
        f_v = ImageFont.load_default()
    vt = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    vd = ImageDraw.Draw(vt)
    vtxt = "v1.2.0"
    l, t, r, b = vd.textbbox((0, 0), vtxt, font=f_v)
    vd.text((w * 0.5 - (r - l) / 2, h - short * 0.07 * scale), vtxt, font=f_v, fill=(200, 210, 255, 130))
    bg = Image.alpha_composite(bg, vt)
    return bg.convert("RGB")


def save_png(img, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "PNG", optimize=True)


def main():
    avatar = Image.open(SRC_AVATAR).convert("RGB")
    master = make_master(avatar)

    densities = {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}
    fg_densities = {"mdpi": 108, "hdpi": 162, "xhdpi": 216, "xxhdpi": 324, "xxxhdpi": 432}

    round_master = make_round(master)
    for d, px in densities.items():
        out = OVERLAY / f"mipmap-{d}"
        save_png(master.resize((px, px), Image.LANCZOS), out / "ic_launcher.png")
        save_png(round_master.resize((px, px), Image.LANCZOS), out / "ic_launcher_round.png")
    for d, px in fg_densities.items():
        out = OVERLAY / f"mipmap-{d}"
        save_png(make_foreground(avatar, px), out / "ic_launcher_foreground.png")

    # 적응형 아이콘 XML + 배경색
    anydpi = OVERLAY / "mipmap-anydpi-v26"
    anydpi.mkdir(parents=True, exist_ok=True)
    icon_xml = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
"""
    (anydpi / "ic_launcher.xml").write_text(icon_xml, encoding="utf-8")
    (anydpi / "ic_launcher_round.xml").write_text(icon_xml, encoding="utf-8")
    vals = OVERLAY / "values"
    vals.mkdir(parents=True, exist_ok=True)
    (vals / "ic_launcher_background.xml").write_text(
        """<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0b1024</color>
</resources>
""", encoding="utf-8")

    # 스플래시 (세로/가로, 밀도별)
    portraits = []
    for d, (ww, hh) in {"mdpi": (320, 480), "hdpi": (480, 800), "xhdpi": (720, 1280),
                        "xxhdpi": (960, 1600), "xxxhdpi": (1280, 1920)}.items():
        p = make_splash(avatar, 1080, 1620, scale=1.0).resize((ww, hh), Image.LANCZOS)
        save_png(p, OVERLAY / f"drawable-port-{d}" / "splash.png")
        portraits.append(p)
    for d, (ww, hh) in {"mdpi": (480, 320), "hdpi": (800, 480), "xhdpi": (1280, 720),
                        "xxhdpi": (1600, 960), "xxxhdpi": (1920, 1280)}.items():
        p = make_splash(avatar, 1920, 1080, scale=0.92).resize((ww, hh), Image.LANCZOS)
        save_png(p, OVERLAY / f"drawable-land-{d}" / "splash.png")
    save_png(make_splash(avatar, 960, 640, scale=0.92).resize((480, 320), Image.LANCZOS),
             OVERLAY / "drawable" / "splash.png")

    # 프리뷰 저장
    PREVIEW.mkdir(parents=True, exist_ok=True)
    save_png(master, PREVIEW / "luna-app-icon.png")
    print("master:", master.size)
    print("wrote icons + splash into", OVERLAY)


if __name__ == "__main__":
    main()
