import re
import os

with open('index.html', 'r') as f:
    html = f.read()

# Find all cards
cards = re.findall(r'<a class="card" style="--i:\d+" data-detail="([^"]+)" href="([^"]+)">', html)

# Find all detail sections
details = re.findall(r'<section class="detail" data-detail="([^"]+)"[^>]*>.*?<div class="detail-panel ([^"]+)"></div>.*?<div class="cm">(.*?)</div>.*?<h2 class="dt">(.*?)</h2>.*?<p class="db">(.*?)</p>.*?<a class="visit"[^>]*href="([^"]+)"', html, re.DOTALL)

detail_dict = {}
for d in details:
    id_, panel_class, cm, dt, db, href = d
    detail_dict[id_] = {
        'panel': panel_class,
        'cm': cm.strip(),
        'dt': dt.strip(),
        'db': db.strip().replace('\n', ' '),
        'href': href.strip()
    }

template = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{dt} - Japjot Singh</title>
<meta name="description" content="{db}">
<script>document.documentElement.setAttribute('data-theme', localStorage.getItem('theme')==='dark' ? 'dark' : 'light');</script>
<link rel="stylesheet" href="style.css">
</head>
<body class="project-page">

<header class="project-header">
<div class="bar">
<a href="index.html" class="back-link">
  <svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg>
  All projects
</a>
<nav>
<a href="index.html">Work</a>
<a href="writing.html">Writing</a>
<a href="sidequests.html">Sidequests</a>
<a href="cv.html">CV</a>
<a href="about.html">About</a>
<button class="theme-toggle" id="themeToggle" aria-label="Toggle dark mode" aria-pressed="false">
<svg class="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
<svg class="i-moon" viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
</button>
</nav>
</div>
</header>

<main class="page">
<div class="project-hero">
  <div class="project-meta">{cm}</div>
  <h1 class="project-title">{dt}</h1>
</div>

<div class="project-hero-image {panel}"></div>

<section class="project-content">
  <div class="project-body">
    <div class="project-tldr">
      <span class="tldr-label">tl;dr:</span> {db}
    </div>
    <div class="project-actions">
      <a class="visit" target="_blank" rel="noopener noreferrer" href="{href}">
        Visit Project <svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>
      </a>
    </div>
  </div>
</section>

</main>

<script src="site.js" defer></script>
</body>
</html>"""

for id_, data in detail_dict.items():
    page_html = template.format(**data)
    with open(f"{id_}.html", "w") as f:
        f.write(page_html)

# Update index.html
# Replace <a class="card" style="--i:0" data-detail="cdv" href="..."> with <a class="card" style="--i:0" href="cdv.html">
for id_, data in detail_dict.items():
    old_card_start = f'data-detail="{id_}" href="{data["href"]}"'
    new_card_start = f'href="{id_}.html"'
    html = html.replace(old_card_start, new_card_start)

# Remove all <section class="detail"> ... </section>
# This regex removes everything from <section class="detail" ...> up to </section> for each project.
html = re.sub(r'<section class="detail"[^>]*>.*?</section>', '', html, flags=re.DOTALL)

with open('index.html', 'w') as f:
    f.write(html)

print("Created pages:", list(detail_dict.keys()))
