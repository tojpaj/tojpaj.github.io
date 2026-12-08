/* Theme toggle (site-wide, default light -- see inline head script for first paint) */
(function () {
var btn = document.getElementById('themeToggle');
if (!btn) return;
var root = document.documentElement;
btn.setAttribute('aria-pressed', root.getAttribute('data-theme') === 'dark' ? 'true' : 'false');
btn.addEventListener('click', function () {
var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
root.setAttribute('data-theme', next);
localStorage.setItem('theme', next);
btn.setAttribute('aria-pressed', next === 'dark' ? 'true' : 'false');
});
})();

/* Custom cursor (site-wide) */
(function () {
if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
if (!matchMedia('(pointer: fine)').matches) return;

document.documentElement.classList.add('custom-cursor');
var dot = document.createElement('div');
dot.className = 'cursor';
dot.setAttribute('aria-hidden', 'true');
document.body.appendChild(dot);

var tx = -100, ty = -100, cx = -100, cy = -100, shown = false;

addEventListener('mousemove', function (e) {
tx = e.clientX; ty = e.clientY;
if (!shown) { cx = tx; cy = ty; shown = true; dot.style.opacity = '1'; }
var hot = e.target && e.target.closest && e.target.closest('a, button, .name, .name-popover-media, .roll-item, .ws-sub, .ws-item, .preview-panel, .project-hero-media, .project-figure, .project-hero-image');
var card = e.target && e.target.closest && e.target.closest('.card');

if (card) {
  if (!dot.classList.contains('cursor-text')) {
    dot.classList.add('cursor-text');
    dot.innerHTML = 'More details <svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>';
  }
} else {
  if (dot.classList.contains('cursor-text')) {
    dot.classList.remove('cursor-text');
    dot.innerHTML = '';
  }
  dot.classList.toggle('big', !!hot);
}
}, { passive: true });

document.addEventListener('mouseleave', function () { dot.style.opacity = '0'; });
document.addEventListener('mouseenter', function () { if (shown) dot.style.opacity = '1'; });

(function loop() {
cx += (tx - cx) * 0.35;
cy += (ty - cy) * 0.35;
dot.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
requestAnimationFrame(loop);
})();
})();

/* Carousel: arrow-scroll (no-op if this page has no #rail). */
(function () {
var rail = document.getElementById('rail'), prev = document.getElementById('prev'), next = document.getElementById('next');
if (!rail || !prev || !next) return;
function step() {
var c = rail.querySelector('.card');
if (!c) return rail.clientWidth * 0.8;
var g = parseFloat(getComputedStyle(rail.querySelector('.track')).columnGap) || 60;
return c.getBoundingClientRect().width + g;
}
function sync() {
var max = rail.scrollWidth - rail.clientWidth;
prev.hidden = rail.scrollLeft < 8;
next.hidden = rail.scrollLeft > max - 8;
}
prev.addEventListener('click', function () { rail.scrollBy({ left: -step(), behavior: 'smooth' }); });
next.addEventListener('click', function () { rail.scrollBy({ left: step(), behavior: 'smooth' }); });
rail.addEventListener('scroll', sync, { passive: true });
addEventListener('resize', sync);
rail.addEventListener('keydown', function (e) {
if (e.key === 'ArrowRight') { e.preventDefault(); rail.scrollBy({ left: step(), behavior: 'smooth' }); }
if (e.key === 'ArrowLeft') { e.preventDefault(); rail.scrollBy({ left: -step(), behavior: 'smooth' }); }
});
window.addEventListener('wheel', function (e) {
if (document.querySelector('.detail.open')) return;
if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
e.preventDefault();
rail.scrollBy({ left: e.deltaY, behavior: 'auto' });
}
}, { passive: false });
sync();
})();

/* Drag-to-scroll for camera roll strip */
(function () {
  document.querySelectorAll('.roll').forEach(function (roll) {
    // Prevent default HTML5 dragging of images inside .roll
    roll.querySelectorAll('img').forEach(function (img) {
      img.draggable = false;
    });
    roll.addEventListener('dragstart', function (e) {
      e.preventDefault();
    });

    var startX = 0, startY = 0, scrollStart = 0;
    var isDown = false, dragged = false, suppressClick = false;
    var lastX = 0, lastTime = 0, vx = 0;
    var activePointerId = null;

    function getSnapPoints() {
      var padLeft = parseFloat(getComputedStyle(roll).paddingLeft) || 0;
      var rollLeft = roll.getBoundingClientRect().left;
      var groups = roll.querySelectorAll('.roll-group');
      var pts = [];
      groups.forEach(function (g) {
        pts.push(Math.max(0, Math.round(g.getBoundingClientRect().left - rollLeft + roll.scrollLeft - padLeft)));
      });
      return pts;
    }

    roll.addEventListener('pointerdown', function (e) {
      // Touch devices use native momentum and CSS scroll snap
      if (e.pointerType === 'touch') return;
      if (e.button !== 0) return; // left-click only
      if (e.target && e.target.closest('a, button, figcaption')) return;

      isDown = true;
      dragged = false;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastTime = Date.now();
      vx = 0;
      scrollStart = roll.scrollLeft;
    });

    window.addEventListener('pointermove', function (e) {
      if (!isDown) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;

      if (!dragged) {
        // Disambiguate click jitter from intentional drag
        if (Math.hypot(dx, dy) > 8) {
          if (Math.abs(dx) > Math.abs(dy)) {
            dragged = true;
            roll.classList.add('dragging');
            roll.style.scrollSnapType = 'none';
            try { roll.setPointerCapture(activePointerId); } catch (err) {}
          } else {
            isDown = false; // vertical page scroll, cancel horizontal strip drag
            return;
          }
        }
      }

      if (dragged) {
        roll.scrollLeft = scrollStart - dx;
        var now = Date.now();
        var dt = now - lastTime;
        if (dt > 10) {
          vx = (e.clientX - lastX) / dt;
          lastX = e.clientX;
          lastTime = now;
        }
      }
    });

    function endDrag() {
      if (!isDown) return;
      isDown = false;

      if (dragged) {
        suppressClick = true;
        roll.classList.remove('dragging');
        if (activePointerId !== null) {
          try { roll.releasePointerCapture(activePointerId); } catch (err) {}
        }

        var pts = getSnapPoints();
        var dx = lastX - startX;
        var projected = roll.scrollLeft - (vx * 200);

        var closest = pts[0];
        var minDiff = Math.abs(projected - closest);
        var closestIdx = 0;
        for (var i = 1; i < pts.length; i++) {
          var diff = Math.abs(projected - pts[i]);
          if (diff < minDiff) {
            minDiff = diff;
            closest = pts[i];
            closestIdx = i;
          }
        }

        var startIdx = 0;
        var minStartDiff = Math.abs(scrollStart - pts[0]);
        for (var j = 1; j < pts.length; j++) {
          var d = Math.abs(scrollStart - pts[j]);
          if (d < minStartDiff) {
            minStartDiff = d;
            startIdx = j;
          }
        }

        // Directional assist: ensure intentional drag of >40px advances at least 1 card
        if (dx < -40 && closestIdx <= startIdx && startIdx < pts.length - 1) {
          closest = pts[startIdx + 1];
        } else if (dx > 40 && closestIdx >= startIdx && startIdx > 0) {
          closest = pts[startIdx - 1];
        }

        roll.scrollTo({ left: closest, behavior: 'smooth' });

        setTimeout(function () {
          roll.style.scrollSnapType = '';
        }, 350);

        setTimeout(function () {
          suppressClick = false;
          dragged = false;
        }, 120);
      }
      activePointerId = null;
    }

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    // Suppress click on child items / lightbox triggers after a genuine drag
    roll.addEventListener('click', function (e) {
      if (suppressClick) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);

    // Mouse wheel horizontal scroll on .roll
    roll.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        roll.scrollBy({ left: e.deltaY * 1.3, behavior: 'auto' });
      }
    }, { passive: false });
  });
})();

/* Lightbox overlay with FLIP animation for zooming into images */
(function() {
  var overlay = document.createElement('div');
  overlay.className = 'lightbox-overlay';
  document.body.appendChild(overlay);

  var clone = document.createElement('div');
  clone.className = 'lightbox-clone';
  overlay.appendChild(clone);

  var btnPrev = document.createElement('button');
  btnPrev.className = 'lightbox-btn prev';
  btnPrev.innerHTML = '<svg viewBox="0 0 24 24"><polyline points="15 18 9 12 15 6"/></svg>';
  
  var btnNext = document.createElement('button');
  btnNext.className = 'lightbox-btn next';
  btnNext.innerHTML = '<svg viewBox="0 0 24 24"><polyline points="9 18 15 12 9 6"/></svg>';
  
  var cap = document.createElement('div');
  cap.className = 'lightbox-caption';
  
  var btnClose = document.createElement('button');
  btnClose.className = 'lightbox-close';
  btnClose.setAttribute('aria-label', 'Close');
  btnClose.innerHTML = '<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
  
  overlay.appendChild(btnPrev);
  overlay.appendChild(btnNext);
  overlay.appendChild(btnClose);
  overlay.appendChild(cap);

  var items = Array.from(document.querySelectorAll('.roll-item, .ws-sub, .ws-item, .preview-panel, .project-hero-media, .project-figure, .project-hero-image'));
  // Filter only items that have gradient classes or contain real images to zoom into
  items = items.filter(function(i) {
    return i.className.match(/\bg\d+\b/) || (i.querySelector('[class*="g"]') && i.querySelector('[class*="g"]').className.match(/\bg\d+\b/)) || i.querySelector('img') || i.tagName === 'IMG';
  });

  var activeIndex = -1;

  function updateNavButtons() {
    var single = items.length <= 1;
    btnPrev.style.display = single ? 'none' : 'flex';
    btnNext.style.display = single ? 'none' : 'flex';
    btnPrev.style.opacity = activeIndex <= 0 ? '0.3' : '1';
    btnPrev.style.pointerEvents = activeIndex <= 0 ? 'none' : 'auto';
    btnNext.style.opacity = activeIndex >= items.length - 1 ? '0.3' : '1';
    btnNext.style.pointerEvents = activeIndex >= items.length - 1 ? 'none' : 'auto';
  }

  function openLightbox(index, isNav) {
    activeIndex = index;
    updateNavButtons();
    var el = items[index];
    var img = el.tagName === 'IMG' ? el : el.querySelector('img');
    var originEl = img || el;
    var rect = originEl.getBoundingClientRect();
    
    var match = el.className.match(/\bg\d+\b/);
    if (!match && el.querySelector('[class*="g"]')) match = el.querySelector('[class*="g"]').className.match(/\bg\d+\b/);
    clone.className = 'lightbox-clone ' + (match ? match[0] : '');

    if (img) {
      var fit = (img.naturalWidth && img.naturalHeight) ? 'contain' : (img.style.objectFit || 'cover');
      var bg = img.style.background || '';
      var pad = img.style.padding || '';
      clone.innerHTML = '<img src="' + img.src + '" style="width:100%; height:100%; object-fit:' + fit + '; background:' + bg + '; padding:' + pad + '; border-radius:inherit; display:block;">';
    } else {
      clone.innerHTML = '';
    }

    var isMobile = window.innerWidth <= 640;
    var maxW = isMobile ? window.innerWidth * 0.94 : window.innerWidth * 0.86;
    var maxH = isMobile ? (window.innerHeight - 130) * 0.9 : (window.innerHeight - 110) * 0.86;
    var targetW = maxW;
    var targetH = maxH;
    var aspect = (img && img.naturalWidth && img.naturalHeight) 
      ? (img.naturalWidth / img.naturalHeight) 
      : (rect.width / (rect.height || 1));
    if (targetW / targetH > aspect) targetW = targetH * aspect;
    else targetH = targetW / aspect;

    var capHtml = '';
    var group = el.closest('.roll-group');
    if (group) {
      var rollCap = group.querySelector('.roll-cap');
      if (rollCap) capHtml = rollCap.textContent;
    } else if (el.closest('.project-figure') || el.classList.contains('project-figure')) {
      var fig = el.closest('.project-figure') || el;
      var fc = fig.querySelector('figcaption');
      if (fc) capHtml = fc.innerHTML;
      else if (img && img.alt) capHtml = img.alt;
    } else if (el.closest('.project-hero-media') || el.classList.contains('project-hero-media') || el.classList.contains('project-hero-image')) {
      if (img && img.alt) capHtml = img.alt;
    } else if (el.closest('.ws-item') || el.classList.contains('ws-item')) {
      var wsImg = el.querySelector('img');
      if (wsImg && wsImg.alt) capHtml = wsImg.alt;
    } else {
      var previewCap = el.closest('.preview-panel');
      if (previewCap) {
        var t = previewCap.querySelector('.ct-t');
        var s = previewCap.querySelector('.ct-s');
        if (t && t.textContent) capHtml = t.textContent + (s && s.textContent ? ' · ' + s.textContent : '');
      }
    }
    
    if (capHtml && capHtml.trim()) {
      cap.innerHTML = capHtml;
      cap.style.display = 'block';
    } else {
      cap.innerHTML = '';
      cap.style.display = 'none';
    }

    if (!isNav) {
      clone.style.transition = 'none';
      clone.style.top = rect.top + 'px';
      clone.style.left = rect.left + 'px';
      clone.style.width = rect.width + 'px';
      clone.style.height = rect.height + 'px';
      clone.style.borderRadius = getComputedStyle(originEl).borderRadius || '12px';
      overlay.classList.add('show');
      clone.getBoundingClientRect(); // reflow
    }
    
    clone.style.transition = 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)';
    clone.style.width = targetW + 'px';
    clone.style.height = targetH + 'px';
    clone.style.top = ((window.innerHeight - (capHtml ? 36 : 0) - targetH) / 2) + 'px';
    clone.style.left = ((window.innerWidth - targetW) / 2) + 'px';
    clone.style.borderRadius = '16px';
  }

  function closeLightbox() {
    if (activeIndex === -1) return;
    var el = items[activeIndex];
    var img = el.tagName === 'IMG' ? el : el.querySelector('img');
    var originEl = img || el;
    var rect = originEl.getBoundingClientRect();
    
    overlay.classList.remove('show');
    clone.style.width = rect.width + 'px';
    clone.style.height = rect.height + 'px';
    clone.style.top = rect.top + 'px';
    clone.style.left = rect.left + 'px';
    clone.style.borderRadius = getComputedStyle(originEl).borderRadius || '12px';
    
    setTimeout(function() {
      if (!overlay.classList.contains('show')) {
        clone.className = 'lightbox-clone';
        clone.innerHTML = '';
        activeIndex = -1;
      }
    }, 400);
  }

  items.forEach(function(item, idx) {
    item.style.cursor = 'zoom-in';
    item.addEventListener('click', function(e) {
      if (e.target && e.target.closest('figcaption, a, button')) return;
      e.stopPropagation();
      openLightbox(idx, false);
    });
  });

  // Global delegation fallback for zoomable items
  document.addEventListener('click', function(e) {
    if (overlay.classList.contains('show')) return;
    if (e.target && e.target.closest('figcaption, a, button')) return;
    var targetItem = e.target && e.target.closest && e.target.closest('.roll-item, .ws-sub, .ws-item, .preview-panel, .project-hero-media, .project-figure, .project-hero-image');
    if (!targetItem) return;
    var idx = items.indexOf(targetItem);
    if (idx !== -1) {
      openLightbox(idx, false);
    }
  });

  var overlayStartX = 0, overlayStartY = 0, overlayIsDown = false, overlayDragged = false;
  overlay.addEventListener('pointerdown', function(e) {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.target && e.target.closest('button, .lightbox-caption, a')) return;
    overlayIsDown = true;
    overlayDragged = false;
    overlayStartX = e.clientX;
    overlayStartY = e.clientY;
  });

  overlay.addEventListener('pointerup', function(e) {
    if (!overlayIsDown) return;
    overlayIsDown = false;
    var dx = e.clientX - overlayStartX;
    var dy = e.clientY - overlayStartY;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      overlayDragged = true;
      if (dx < 0 && activeIndex < items.length - 1) openLightbox(activeIndex + 1, true);
      else if (dx > 0 && activeIndex > 0) openLightbox(activeIndex - 1, true);
    } else if (dy > 75 && Math.abs(dy) > Math.abs(dx)) {
      overlayDragged = true;
      closeLightbox();
    }
  });

  overlay.addEventListener('pointercancel', function() {
    overlayIsDown = false;
  });

  overlay.addEventListener('click', function(e) {
    if (overlayDragged) {
      overlayDragged = false;
      return;
    }
    closeLightbox();
  });
  btnClose.addEventListener('click', function(e) { e.stopPropagation(); closeLightbox(); });
  btnPrev.addEventListener('click', function(e) { e.stopPropagation(); if (activeIndex > 0) openLightbox(activeIndex - 1, true); });
  btnNext.addEventListener('click', function(e) { e.stopPropagation(); if (activeIndex < items.length - 1) openLightbox(activeIndex + 1, true); });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeLightbox();
    if (overlay.classList.contains('show')) {
      if (e.key === 'ArrowRight' && activeIndex < items.length - 1) openLightbox(activeIndex + 1, true);
      if (e.key === 'ArrowLeft' && activeIndex > 0) openLightbox(activeIndex - 1, true);
    }
  });
})();

/* Row-list hover preview: shows a docked image + title/artist card when hovering
a .row inside a .rows-preview container (no-op if this page has none). */
(function () {
document.querySelectorAll('.rows-preview').forEach(function (wrap) {
var panel = wrap.querySelector('.preview-panel');
var art = wrap.querySelector('.preview-art');
var title = wrap.querySelector('.ct-t');
var sub = wrap.querySelector('.ct-s');
if (!panel || !art) return;

function updatePreview(row) {
  if (row.dataset.previewImage) {
    art.innerHTML = '<img src="' + row.dataset.previewImage + '" alt="' + (row.dataset.previewTitle || '') + '" class="preview-img">';
    art.className = 'preview-art has-img' + (row.dataset.previewArt ? ' ' + row.dataset.previewArt : '');
  } else if (row.dataset.previewArt) {
    art.innerHTML = '';
    art.className = 'preview-art ' + row.dataset.previewArt;
  }
  if (title) title.textContent = row.dataset.previewTitle || '';
  if (sub) sub.innerHTML = row.dataset.previewSub || '';
  
  var y = row.getBoundingClientRect().top - wrap.getBoundingClientRect().top + row.offsetHeight / 2;
  var panelHalf = (panel.offsetHeight || 380) / 2;
  var maxY = wrap.offsetHeight - panelHalf;
  var minY = panelHalf;
  if (maxY > minY) {
    y = Math.max(minY, Math.min(y, maxY));
  }
  panel.style.setProperty('--y', y);
  panel.classList.add('show');
}

var rows = wrap.querySelectorAll('.row[data-preview-image], .row[data-preview-art]');
rows.forEach(function (row) {
  row.addEventListener('mouseenter', function () {
    updatePreview(row);
  });
});

if (rows.length > 0) {
  updatePreview(rows[0]);
}

wrap.addEventListener('mouseleave', function () {
  // Keep active preview rather than flickering to empty whitespace
});
});
})();

/* Detail overlay: open/close/focus (no-op if this page has no cards to open) */
(function () {
var cards = document.querySelectorAll('.card[data-detail]');
if (!cards.length) return;

var panels = {};
document.querySelectorAll('.detail[data-detail]').forEach(function (p) { panels[p.dataset.detail] = p; });

var current = null, lastTrigger = null;

function open(id, trigger) {
var panel = panels[id];
if (!panel || panel === current) return;
current = panel;
lastTrigger = trigger || null;
document.body.classList.add('detail-open');
panel.classList.add('open');
panel.setAttribute('aria-hidden', 'false');
var closeBtn = panel.querySelector('[data-close]');
if (closeBtn) closeBtn.focus();
}
function close() {
if (!current) return;
current.classList.remove('open');
current.setAttribute('aria-hidden', 'true');
document.body.classList.remove('detail-open');
if (lastTrigger) lastTrigger.focus();
current = null;
lastTrigger = null;
}

cards.forEach(function (card) {
card.addEventListener('click', function (e) {
e.preventDefault();
open(card.dataset.detail, card);
});
});

document.querySelectorAll('.detail').forEach(function (panel) {
panel.addEventListener('click', function (e) {
if (e.target === panel) close();
});
var closeBtn = panel.querySelector('[data-close]');
if (closeBtn) closeBtn.addEventListener('click', close);
});

document.addEventListener('keydown', function (e) {
if (e.key === 'Escape' && current) close();
});
})();

/* Name hover easter egg: Fouga Magister inverted flight */
(function () {
  var nameEls = document.querySelectorAll('.name');
  if (!nameEls.length) return;

  nameEls.forEach(function (nameEl) {
    var popover = document.createElement('div');
    popover.className = 'name-popover';
    popover.setAttribute('role', 'tooltip');
    popover.innerHTML =
      '<div class="name-popover-media" title="Click to roll">' +
        '<img src="images/fouga-magister.jpg" alt="Japjot Singh in Fouga CM.170 Magister (inverted flight)" class="fouga-img">' +
        '<div class="name-popover-badge">' +
          '<svg viewBox="0 0 24 24"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>' +
          '<span class="badge-txt">180° Inverted</span>' +
        '</div>' +
      '</div>' +
      '<div class="name-popover-cap">' +
        '<div class="name-popover-title">Fouga CM.170 Magister</div>' +
        '<div class="name-popover-sub">Aerobatics &middot; Inverted flight (vol dos)</div>' +
      '</div>';

    nameEl.appendChild(popover);

    var media = popover.querySelector('.name-popover-media');
    var badgeTxt = popover.querySelector('.badge-txt');
    var hideTimeout = null;

    function show() {
      if (hideTimeout) {
        clearTimeout(hideTimeout);
        hideTimeout = null;
      }
      popover.classList.add('show');
    }

    function scheduleHide() {
      if (hideTimeout) clearTimeout(hideTimeout);
      hideTimeout = setTimeout(function () {
        popover.classList.remove('show');
      }, 220);
    }

    nameEl.addEventListener('mouseenter', show);
    nameEl.addEventListener('mouseleave', scheduleHide);

    // Aerobatic barrel roll toggle on click
    if (media) {
      media.addEventListener('click', function (e) {
        e.stopPropagation();
        var isUpright = media.classList.toggle('upright');
        if (badgeTxt) {
          badgeTxt.textContent = isUpright ? 'Level (0°) &middot; Roll' : '180° Inverted &middot; Roll';
        }
      });
    }

    // Touch device support (tap name to toggle)
    nameEl.addEventListener('click', function (e) {
      if (window.matchMedia('(pointer: coarse)').matches) {
        if (!popover.classList.contains('show')) {
          e.preventDefault();
          show();
        } else if (!e.target.closest('.name-popover')) {
          popover.classList.remove('show');
        }
      }
    });
  });

  // Tap outside to close on mobile
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.name')) {
      document.querySelectorAll('.name-popover.show').forEach(function (p) {
        p.classList.remove('show');
      });
    }
  });
})();

