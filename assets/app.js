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

    // Warm the fonts used by the downloadable card.
    if (document.fonts && document.fonts.load) {
      document.fonts.load("600 54px 'Noto Serif Telugu'", item.lines.join(" ")).catch(() => {});
      document.fonts.load("700 56px 'Baloo Tammudu 2'", "పద్యం").catch(() => {});
      document.fonts.load("400 28px 'Noto Sans Telugu'", "సుమతీ శతకం బద్దెన").catch(() => {});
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
      document.fonts.load("600 54px 'Noto Serif Telugu'", sample),
      document.fonts.load("700 56px 'Baloo Tammudu 2'", "పద్యం"),
      document.fonts.load("400 28px 'Noto Sans Telugu'", "సుమతీ శతకం బద్దెన"),
      document.fonts.load("600 22px 'Plus Jakarta Sans'", "PADYAM"),
    ]).catch(() => {});
    if (document.fonts.ready) await document.fonts.ready;
  }

  async function drawCard(item) {
    await ensureFonts(item);
    const W = 1080, H = 1350;
    const canvas = els.canvas;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const paper = "#FAF6EE";
    const ink = "#211B12";
    const soft = "#72634D";
    const accent = "#B3471F";
    const line = "#DCCFB8";

    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, W, H);

    // Double hairline frame
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, W - 96, H - 96);
    ctx.strokeStyle = "rgba(179,71,31,0.25)";
    ctx.lineWidth = 1;
    ctx.strokeRect(60, 60, W - 120, H - 120);

    // Header
    ctx.fillStyle = accent;
    ctx.font = "700 58px 'Baloo Tammudu 2', 'Noto Sans Telugu', sans-serif";
    ctx.textBaseline = "alphabetic";
    ctx.textAlign = "left";
    ctx.fillText("పద్యం", 104, 158);

    ctx.fillStyle = soft;
    ctx.font = "400 26px 'Noto Sans Telugu', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("సుమతీ శతకం", W - 104, 152);

    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(104, 198);
    ctx.lineTo(W - 104, 198);
    ctx.stroke();

    // Verse, wrapped and optically centred in the body area
    ctx.fillStyle = ink;
    ctx.font = "600 56px 'Noto Serif Telugu', serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    const maxWidth = W - 208;
    const lineHeight = 96;
    const lines = [];
    for (const verseLine of item.lines) {
      for (const wrapped of wrapCanvasLines(ctx, verseLine, maxWidth)) {
        lines.push(wrapped);
      }
    }
    const bodyTop = 216;
    const bodyBottom = 1100;
    const totalHeight = lines.length * lineHeight;
    let y = bodyTop + Math.max(40, (bodyBottom - bodyTop - totalHeight) / 2) + 60;
    for (const lineText of lines) {
      ctx.fillText(lineText, 104, y);
      y += lineHeight;
    }

    // Footer
    ctx.strokeStyle = line;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(104, 1142);
    ctx.lineTo(W - 104, 1142);
    ctx.stroke();

    ctx.fillStyle = soft;
    ctx.font = "400 28px 'Noto Sans Telugu', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("సుమతీ శతకం · బద్దెన", 104, 1198);

    ctx.fillStyle = accent;
    ctx.font = "600 22px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("పద్యం  ·  " + String(item.n).padStart(2, "0"), W - 104, 1196);

    ctx.fillStyle = soft;
    ctx.font = "400 22px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("ప్రతిరోజూ ఒక తెలుగు పద్యం", 104, 1240);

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
