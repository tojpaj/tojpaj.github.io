#!/usr/bin/env python3
"""Sync user's Spotify short-term top tracks to the 'On Repeat' section in sidequests.html."""

import os
import re
import sys
import urllib.request

SPOTIFY_DIR = '/home/tojpaj/life-automation/spotify'
if SPOTIFY_DIR not in sys.path:
    sys.path.insert(0, SPOTIFY_DIR)

from scan_spotify import get_client

REPO_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML_PATH = os.path.join(REPO_DIR, 'sidequests.html')
IMAGES_DIR = os.path.join(REPO_DIR, 'images')

def sanitize_slug(name):
    return re.sub(r'[^a-z0-9]+', '', name.lower())[:15]

def fetch_top_tracks(limit=6):
    sp = get_client()
    top = sp.current_user_top_tracks(limit=30, time_range='short_term')
    items = top.get('items', [])
    
    seen_artists = set()
    unique_tracks = []
    for t in items:
        primary_artist = t['artists'][0]['name']
        if primary_artist in seen_artists:
            continue
        seen_artists.add(primary_artist)
        unique_tracks.append(t)
        if len(unique_tracks) == limit:
            break
            
    if len(unique_tracks) < limit:
        for t in items:
            if t not in unique_tracks:
                unique_tracks.append(t)
                if len(unique_tracks) == limit:
                    break
                    
    return unique_tracks

def download_art(t):
    slug = sanitize_slug(t['name'])
    filename = f'sidequests-{slug}.jpg'
    local_path = os.path.join(IMAGES_DIR, filename)
    
    images = t['album']['images']
    if not images:
        return None, filename
        
    img_url = images[0]['url']
    if not os.path.exists(local_path) or os.path.getsize(local_path) == 0:
        print(f"Downloading {filename} from {img_url}...")
        req = urllib.request.Request(img_url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req) as resp, open(local_path, 'wb') as f:
            f.write(resp.read())
            
    return local_path, filename

def generate_rows_html(tracks):
    gradient_classes = ['g9', 'g10', 'g11', 'g12', 'g7', 'g8']
    rows = []
    
    for idx, t in enumerate(tracks):
        name = t['name'].replace('&', '&amp;')
        title_clean = re.sub(r'\s*-\s*Live.*', '', name, flags=re.IGNORECASE)
        artists = ', '.join(a['name'] for a in t['artists']).replace('&', '&amp;')
        album_name = t['album']['name'].replace('&', '&amp;')
        year = t['album']['release_date'][:4]
        url = t['external_urls']['spotify']
        _, img_file = download_art(t)
        g_class = gradient_classes[idx % len(gradient_classes)]
        
        preview_sub = f"{artists} &middot; {album_name} ({year})"
        where_text = f"{artists} &middot; {year}"
        
        row = (
            f'<div class="row" data-preview-image="images/{img_file}" data-preview-art="{g_class}" data-preview-title="{title_clean}" data-preview-sub="{preview_sub}">\n'
            f'<div class="row-main">\n'
            f'  <img src="images/{img_file}" alt="{title_clean}" class="row-thumb" loading="lazy">\n'
            f'  <div class="what"><a href="{url}" target="_blank" rel="noopener noreferrer">{title_clean}<span class="hover-arrow">↗</span></a></div>\n'
            f'</div>\n'
            f'<div class="where">{where_text}</div>\n'
            f'</div>'
        )
        rows.append(row)
        
    return '\n\n'.join(rows)

def update_sidequests_html():
    print("Connecting to Spotify API...")
    tracks = fetch_top_tracks(limit=6)
    print(f"Retrieved {len(tracks)} top tracks from Spotify:")
    for idx, t in enumerate(tracks):
        artists = ', '.join(a['name'] for a in t['artists'])
        print(f"  {idx+1}. {t['name']} - {artists} ({t['album']['release_date'][:4]})")
    
    rows_html = generate_rows_html(tracks)
    
    with open(HTML_PATH, 'r', encoding='utf-8') as f:
        content = f.read()
        
    pattern = r'(<div class="eyebrow"[^>]*>On Repeat</div>\s*<div class="rows flush"[^>]*>)(.*?)(</div>\s*<div class="eyebrow">Recent Shows</div>)'
    replacement = r'\g<1>' + '\n' + rows_html + '\n' + r'\g<3>'
    
    new_content, count = re.subn(pattern, replacement, content, flags=re.DOTALL)
    if count == 0:
        print("Error: Could not find On Repeat section in sidequests.html")
        sys.exit(1)
        
    with open(HTML_PATH, 'w', encoding='utf-8') as f:
        f.write(new_content)
        
    print("\nUpdated On Repeat in sidequests.html successfully!")

if __name__ == '__main__':
    update_sidequests_html()
