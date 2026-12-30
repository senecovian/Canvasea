from urllib.parse import quote

BASE = "*{box-sizing:border-box}body{margin:0;font:22px/1.55 'Segoe UI',sans-serif;background:#fbfaf7;color:#17262b}h1,h2,h3{margin:0;line-height:1.1;letter-spacing:-.02em}p{margin:0;color:#56686e}"


def url(title, color, css, body):
    icon = f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'><circle cx='8' cy='8' r='8' fill='{color}'/></svg>"
    html = f"<!doctype html><meta charset=utf-8><title>{title}</title><link rel=icon href=\"data:image/svg+xml,{quote(icon)}\"><style>{BASE}{css}</style>{body}"
    return "data:text/html;charset=utf-8," + quote(html)


def waves(top, colors, height):
    paths = "".join(
        f"<path fill='{c}' d='M0 {top + i * 70} C 250 {top - 80 + i * 70} 500 {top + 110 + i * 70} 800 {top + i * 70} S 1300 {top - 60 + i * 70} 1600 {top + 20 + i * 70} V {height} H 0Z'/>"
        for i, c in enumerate(colors)
    )
    return f"<svg width='100%' height='{height}' viewBox='0 0 1600 {height}' preserveAspectRatio='none' style='display:block'>{paths}</svg>"


def guide():
    return url(
        "Field guide: tide pools", "#0f8b8d",
        "header{background:linear-gradient(160deg,#ffd9a0,#ff9e7a);position:relative}h1{position:absolute;left:90px;top:80px;font-size:104px;color:#3a1f16}main{display:flex;gap:56px;padding:44px 90px;background:#0b4f6c}main div{flex:1}main h3{color:#fff;font-size:34px;margin-bottom:12px}main p{color:#bfe3ea}",
        f"<header>{waves(260, ['#4fb3bf', '#1b8a9e', '#0b4f6c'], 520)}<h1>Life between<br>the tides</h1></header>"
        "<main><div><h3>Splash zone</h3><p>Barnacles and periwinkles hold on where only spray reaches them.</p></div>"
        "<div><h3>Middle zone</h3><p>Mussels and anemones live half their day under water, half in open air.</p></div>"
        "<div><h3>Low zone</h3><p>Sea stars and urchins appear only when the water drops furthest.</p></div></main>",
    )


def tides():
    bars = "".join(
        f"<div><b>{t}</b><span>{k}</span><i>{h}</i></div>"
        for t, k, h in [("06:12", "Low", "-0.4 m"), ("12:30", "High", "2.9 m"), ("18:41", "Low", "0.3 m")]
    )
    return url(
        "Tide table, Saturday", "#3a6df0",
        "body{background:#eef3ff}section{padding:70px 90px}h1{font-size:84px;color:#14286b}.row{display:flex;gap:36px;margin-top:40px}.row div{flex:1;background:#fff;border-radius:28px;padding:30px 40px}b{display:block;font-size:64px;color:#3a6df0}span{display:block;color:#6b7aa8}i{font-style:normal;font-size:30px}",
        f"<section><h1>Saturday tides</h1><div class=row>{bars}</div></section>"
        "<svg width='100%' height='380' viewBox='0 0 1600 380' preserveAspectRatio='none'><path d='M0 300 C 200 380 260 370 400 250 S 650 20 820 60 S 1100 360 1250 300 S 1500 120 1600 100 V380 H0Z' fill='#9bb8ff'/>"
        "<path d='M0 300 C 200 380 260 370 400 250 S 650 20 820 60 S 1100 360 1250 300 S 1500 120 1600 100' fill='none' stroke='#3a6df0' stroke-width='10'/><circle cx='190' cy='350' r='22' fill='#14286b'/></svg>",
    )


def cove():
    trail = "M180 700 C 380 620 300 420 560 390 S 860 520 1010 330 S 1180 220 1270 250"
    return url(
        "Map: North Cove", "#2f9e62",
        "body{background:#bfe4f2}h1{position:fixed;left:60px;top:44px;font-size:64px;background:#fff;padding:22px 40px;border-radius:24px}",
        "<svg width='100%' height='100%' viewBox='0 0 1600 860' preserveAspectRatio='xMidYMid slice' style='position:fixed;inset:0'>"
        "<path fill='#f3e3bd' d='M0 420 C 260 300 420 520 700 430 S 1050 150 1600 210 V860 H0Z'/><path fill='#8fce8a' d='M0 560 C 300 440 520 660 820 560 S 1200 300 1600 360 V860 H0Z'/>"
        f"<path d='{trail}' fill='none' stroke='#d9480f' stroke-width='12' stroke-dasharray='4 26' stroke-linecap='round'/>"
        "<g fill='#d9480f' stroke='#fff' stroke-width='8'><circle cx='180' cy='700' r='28'/><circle cx='1270' cy='250' r='36'/></g></svg><h1>North Cove trail</h1>",
    )


def stars():
    shape = "M0-90 L24-28 L88-28 L36 12 L56 76 L0 38 L-56 76 L-36 12 L-88-28 L-24-28Z"
    cards = "".join(
        f"<div><svg viewBox='-110 -110 220 220' width='100%' height='300'><path d='{shape}' fill='{c}' stroke='{c}' stroke-width='22' stroke-linejoin='round' transform='rotate({r})'/></svg><h3>{n}</h3><p>{d}</p></div>"
        for n, d, c, r in [("Ochre star", "Loves mussel beds", "#e8590c", 8), ("Bat star", "Short, webbed arms", "#c2255c", -14), ("Blood star", "Slender and bright", "#f08c00", 24)]
    )
    return url(
        "Sea stars of the coast", "#e8590c",
        "body{background:#fff4ec}section{padding:60px 80px}h1{font-size:76px;color:#5f2408}.row{display:flex;gap:40px;margin-top:40px}.row div{flex:1;background:#fff;border-radius:30px;padding:24px 34px 40px;text-align:center}h3{font-size:36px}",
        f"<section><h1>Who you might meet</h1><div class=row>{cards}</div></section>",
    )


def packing():
    items = "".join(
        f"<li class='{c}'><s></s>{t}</li>"
        for t, c in [("Rubber boots", "on"), ("Rain shell", "on"), ("Thermos", "on"), ("Hand lens", ""), ("Field notebook", ""), ("Dry socks", "")]
    )
    return url(
        "Packing list", "#7048e8",
        "body{background:#f3f0ff}h1{font-size:88px;color:#2b1a6b;padding:70px 90px 30px}ul{list-style:none;margin:0;padding:0 90px;display:grid;grid-template-columns:1fr 1fr;gap:26px}li{display:flex;gap:26px;align-items:center;background:#fff;border-radius:24px;padding:30px 36px;font-size:38px}s{width:44px;height:44px;border-radius:50%;border:5px solid #b197fc}.on s{background:#7048e8;border-color:#7048e8}",
        f"<h1>Don't forget</h1><ul>{items}</ul>",
    )


def cabin():
    return url(
        "Cabin by the water", "#a8501e",
        "body{background:#fdf6ee}footer{display:flex;justify-content:space-between;align-items:center;padding:40px 90px}h1{font-size:68px}b{background:#17262b;color:#fff;border-radius:99px;padding:22px 54px;font-size:30px}",
        "<svg width='100%' height='560' viewBox='0 0 1600 560' preserveAspectRatio='xMidYMid slice' style='display:block'><rect width='1600' height='560' fill='#27364f'/><circle cx='1260' cy='130' r='70' fill='#ffe8a3'/>"
        "<path fill='#17233a' d='M0 420 L320 180 L620 420 L920 220 L1600 470 V560 H0Z'/><path fill='#a8501e' d='M620 330 L800 200 L980 330 V480 H620Z'/><path fill='#6d3211' d='M590 340 L800 180 L1010 340 L980 362 L800 226 L620 362Z'/>"
        "<g fill='#ffd36b'><rect x='680' y='360' width='80' height='70'/><rect x='840' y='360' width='80' height='70'/></g><path fill='#0e1a2e' d='M0 470 H1600 V560 H0Z'/></svg>"
        "<footer><div><h1>Driftwood cabin</h1><p>Two nights, five minutes from the pools</p></div><b>Reserved</b></footer>",
    )
