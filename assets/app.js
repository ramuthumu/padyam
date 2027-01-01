/* పద్యం — daily Sumati Satakam verse. No dependencies. */
(() => {
  "use strict";

  const DATA = window.PADYALU || [];
  const IST = "Asia/Kolkata";
  const ANCHOR_UTC = Date.UTC(2027, 0, 1); // 1 Jan 2027 (IST) = padyam index 0
  const MONTHS_TE = [
    "జనవరి", "ఫిబ్రవరి", "మార్చి", "ఏప్రిల్", "మే", "జూన్",
    "జూలై", "ఆగస్టు", "సెప్టెంబర్", "అక్టోబర్", "నవంబర్", "డిసెంబర్",
  ];
  const SOURCE_URL =
    "https://te.wikisource.org/wiki/%E0%B0%B8%E0%B1%81%E0%B0%AE%E0%B0%A4%E0%B1%80_%E0%B0%B6%E0%B0%A4%E0%B0%95%E0%B0%AE%E0%B1%81";

  const $ = (id) => document.getElementById(id);
  const els = {
    dateLabel: $("date-label"),
    badge: $("mode-badge"),
    indexLabel: $("index-label"),
    poem: $("poem"),
    poemHeading: $("poem-heading"),
    meaning: $("meaning"),
    share: $("share"),
    download: $("download"),
    prev: $("prev"),
    next: $("next"),
    today: $("today"),
    sourceLink: $("source-link"),
    toast: $("toast"),
    canvas: $("card-canvas"),
  };

  if (!DATA.length) {
    els.poem.textContent = "పద్యాలు లోడ్ కాలేదు.";
    return;
  }

  let toastTimer = 0;
  function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => els.toast.classList.remove("show"), 2200);
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  /** Today's date in the IST calendar as YYYY-MM-DD. */
  function istDateString(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit",
    }).formatToParts(date);
    const get = (t) => parts.find((p) => p.type === t).value;
    return `${get("year")}-${get("month")}-${get("day")}`;
  }

  function formatDateTe(isoDate) {
    const [y, m, d] = isoDate.split("-").map(Number);
    return `${d} ${MONTHS_TE[m - 1]} ${y}`;
  }

  function dailyIndex(date = new Date()) {
    const [y, m, d] = istDateString(date).split("-").map(Number);
    const dayUTC = Date.UTC(y, m - 1, d);
    const diff = Math.round((dayUTC - ANCHOR_UTC) / 86400000);
    return ((diff % DATA.length) + DATA.length) % DATA.length;
  }

  function indexFromURL() {
    const raw = new URLSearchParams(window.location.search).get("n");
    if (raw) {
      const n = Number(raw);
      const idx = DATA.findIndex((item) => item.n === n);
      if (idx >= 0) return idx;
    }
    return dailyIndex();
  }

  let currentIndex = 0;
  const todayIndex = dailyIndex(new Date());

  function render(index) {
    currentIndex = index;
    const item = DATA[index];
    const isToday = index === todayIndex;

    els.dateLabel.textContent = formatDateTe(istDateString());
    els.badge.textContent = isToday ? "నేటి పద్యం" : `పద్యం ${item.n}`;
    els.indexLabel.textContent = `${index + 1} / ${DATA.length}`;
    els.indexLabel.setAttribute("aria-label", `${DATA.length} పద్యాలలో ${index + 1}`);

    els.poem.innerHTML = item.lines
      .map((line) => `<span class="poem-line">${escapeHtml(line)}</span>`)
      .join("");

    const paragraphs = item.meaning.split(/\n{2,}/).filter(Boolean);
    els.meaning.innerHTML = paragraphs
      .map((p) => `<p>${escapeHtml(p.trim())}</p>`)
      .join("");

    if (item.source && els.sourceLink) {
      els.sourceLink.href = item.source;
      els.sourceLink.textContent = item.part === 2 ? "మూలం · 2వ భాగం" : "మూలం";
    }

    els.today.hidden = isToday;
    els.poemHeading.textContent = isToday ? "నేటి పద్యం" : `పద్యం ${item.n}`;
    document.title = isToday
      ? "పద్యం — ప్రతిరోజూ ఒక సుమతీ పద్యం"
      : `పద్యం ${item.n} — సుమతీ శతకం`;

    // Warm the font used by the downloadable card.
    if (document.fonts && document.fonts.load) {
      document.fonts.load("500 54px 'Noto Sans Telugu'", item.lines.join(" ")).catch(() => {});
      document.fonts.load("700 42px 'Noto Sans Telugu'", "పద్యం").catch(() => {});
    }
  }

  function goTo(index, { push = true } = {}) {
    const wrapped = ((index % DATA.length) + DATA.length) % DATA.length;
    render(wrapped);
    const item = DATA[wrapped];
    const url = wrapped === todayIndex ? window.location.pathname : `?n=${item.n}`;
    if (push) {
      window.history.pushState({ n: item.n }, "", url);
    } else {
      window.history.replaceState({ n: item.n }, "", url);
    }
  }

  function verseText(item) {
    return `${item.lines.join("\n")}\n\n— సుమతీ శతకం · బద్దెన`;
  }

  async function shareCurrent() {
    const item = DATA[currentIndex];
    const text = verseText(item);
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: `పద్యం ${item.n} — సుమతీ శతకం`, text, url });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    await copyText(`${text}\n${url}`);
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        toast("పద్యం కాపీ అయింది");
        return;
      }
    } catch (_) { /* fall through to legacy path */ }
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch (_) { ok = false; }
    document.body.removeChild(area);
    toast(ok ? "పద్యం కాపీ అయింది" : "కాపీ కాలేదు; పద్యాన్ని ఎంచుకోండి");
  }

  /* ---------- Shareable card (1080 × 1350 PNG) ---------- */

  function wrapCanvasLines(ctx, text, maxWidth) {
    const words = text.split(/\s+/).filter(Boolean);
    const out = [];
    let line = "";
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && line) {
        out.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) out.push(line);
    return out;
  }

  async function ensureFonts(item) {
    if (!document.fonts || !document.fonts.load) return;
    const sample = item.lines.join(" ");
    await Promise.all([
      document.fonts.load("500 54px 'Noto Sans Telugu'", sample),
      document.fonts.load("700 42px 'Noto Sans Telugu'", "పద్యం"),
      document.fonts.load("400 26px 'Noto Sans Telugu'", "సుమతీ శతకం బద్దెన"),
    ]).catch(() => {});
    if (document.fonts.ready) await document.fonts.ready;
  }

  function drawRule(ctx, x1, x2, y, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
  }

  async function drawCard(item) {
    await ensureFonts(item);
    const W = 1080, H = 1350;
    const canvas = els.canvas;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const paper = "#FAF9F6";
    const ink = "#171614";
    const soft = "#5E5A53";
    const accent = "#8F3A22";
    const line = "#E6E2DA";

    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);

    // Single hairline frame
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(56, 56, W - 112, H - 112);

    const left = 112;
    const right = W - 112;
    const contentWidth = right - left;

    // Header: wordmark + measured accent dot, section name right-aligned
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillStyle = ink;
    ctx.font = "700 42px 'Noto Sans Telugu', sans-serif";
    ctx.fillText("పద్యం", left, 158);
    const brandWidth = ctx.measureText("పద్యం").width;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(left + brandWidth + 14, 150, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = soft;
    ctx.font = "400 24px 'Noto Sans Telugu', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("సుమతీ శతకం", right, 156);

    const headerRuleY = 196;
    drawRule(ctx, left, right, headerRuleY, line);

    // Verse: prefer one visual line per pada; shrink slightly for long verses,
    // then centre the verse + attribution block in the body area.
    let fontSize = 54;
    let verseLines = [];
    const maxVisualLines = Math.max(4, item.lines.length);
    for (; fontSize >= 42; fontSize -= 2) {
      ctx.font = `500 ${fontSize}px 'Noto Sans Telugu', sans-serif`;
      verseLines = [];
      for (const verseLine of item.lines) {
        for (const wrapped of wrapCanvasLines(ctx, verseLine, contentWidth)) {
          verseLines.push(wrapped);
        }
      }
      if (verseLines.length <= maxVisualLines) break;
    }
    const verseFont = `500 ${fontSize}px 'Noto Sans Telugu', sans-serif`;
    ctx.font = verseFont;
    const lineHeight = Math.round(fontSize * 1.85);
    const attrGap = 66;
    const attrBlock = 66;
    const blockHeight = verseLines.length * lineHeight + attrGap + attrBlock;

    const footerRuleY = 1122;
    const blockTop = headerRuleY + Math.max(24, (footerRuleY - headerRuleY - blockHeight) / 2);
    let y = blockTop + fontSize;
    ctx.fillStyle = ink;
    ctx.font = verseFont;
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    for (const lineText of verseLines) {
      ctx.fillText(lineText, left, y);
      y += lineHeight;
    }

    // Attribution block
    const attrY = y - lineHeight + attrGap;
    ctx.fillStyle = accent;
    ctx.fillRect(left, attrY, 42, 3);
    ctx.fillStyle = soft;
    ctx.font = "400 26px 'Noto Sans Telugu', sans-serif";
    ctx.fillText("సుమతీ శతకం  ·  బద్దెన", left, attrY + 46);

    ctx.textAlign = "right";
    ctx.fillStyle = accent;
    ctx.font = "600 22px 'Noto Sans Telugu', sans-serif";
    ctx.fillText("పద్యం " + String(item.n).padStart(2, "0"), right, attrY + 46);

    // Footer
    drawRule(ctx, left, right, footerRuleY, line);
    ctx.fillStyle = soft;
    ctx.font = "400 22px 'Noto Sans Telugu', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("ప్రతిరోజూ ఒక తెలుగు పద్యం", left, 1178);
    ctx.textAlign = "right";
    ctx.font = "500 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText("padyam.telugumeme.com", right, 1176);

    return canvas;
  }

  async function downloadCard() {
    const item = DATA[currentIndex];
    try {
      const canvas = await drawCard(item);
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("no blob");
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `padyam-${String(item.n).padStart(3, "0")}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast("పద్యం కార్డు సిద్ధమైంది");
    } catch (err) {
      console.error(err);
      toast("కార్డు తయారు కాలేదు");
    }
  }

  /* ---------- Events ---------- */

  els.prev.addEventListener("click", () => goTo(currentIndex - 1));
  els.next.addEventListener("click", () => goTo(currentIndex + 1));
  els.today.addEventListener("click", () => goTo(todayIndex));
  els.share.addEventListener("click", shareCurrent);
  els.download.addEventListener("click", downloadCard);

  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = (event.target && event.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(currentIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(currentIndex + 1);
    }
  });

  window.addEventListener("popstate", () => render(indexFromURL()));

  render(indexFromURL());
})();
