// no copying outside the form
const inForm = e => e.target.closest && e.target.closest("input, textarea");
["copy", "cut", "contextmenu", "selectstart", "dragstart"].forEach(k => document.addEventListener(k, e => { if (!inForm(e)) e.preventDefault(); }));

// phones: move the app phone into the heading so text flows around it
(() => {
  const ph = document.querySelector("#app .phone-wrap"), hd = document.querySelector("#app .sec-hd");
  if (!ph || !hd) return;
  const home = ph.parentNode;
  const mq = matchMedia("(max-width: 900px)");
  const place = () => mq.matches ? hd.insertBefore(ph, hd.querySelector("h2")) : home.append(ph);
  mq.addEventListener("change", place); place();
})();

// opening ends: start the hero animations
if (document.documentElement.classList.contains("intro-show")) {
  setTimeout(() => document.documentElement.classList.remove("intro-on"), 1800);
  setTimeout(() => { document.documentElement.classList.remove("intro-show"); document.querySelector(".intro")?.remove(); }, 2400);
}

// motion
document.querySelectorAll(".sec-hd .en").forEach(el => {
  const w = el.textContent;
  el.setAttribute("aria-label", w);
  el.innerHTML = [...w].map((c, i) => '<span class="c" aria-hidden="true" style="--i:' + i + '">' + (c === " " ? " " : c) + "</span>").join("");
});
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, hover = matchMedia("(hover: hover)").matches;
const tilt = document.querySelector(".logo-tilt"), hero = document.querySelector(".hero");
if (still) document.querySelectorAll(".logo-tilt svg").forEach(s => s.pauseAnimations());
else {
  // the mark and the word drift apart toward the mouse
  if (hover && tilt && hero) {
    const set = (k, v) => tilt.style.setProperty(k, v.toFixed(1) + "px");
    hero.addEventListener("mousemove", e => {
      const r = tilt.getBoundingClientRect(), dx = (e.clientX - r.left - r.width / 2) / innerWidth, dy = (e.clientY - r.top - r.height / 2) / innerHeight;
      set("--mx", dx * 50); set("--my", dy * 36); set("--wx", -dx * 22); set("--wy", -dy * 14);
    });
    hero.addEventListener("mouseleave", () => ["--mx", "--my", "--wx", "--wy"].forEach(k => tilt.style.setProperty(k, "0px")));
  }

  const bar = document.createElement("div"); bar.className = "progress"; document.body.append(bar);
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? scrollY / max : 0) + ")";
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  if (hover) {
    const spot = document.createElement("div"); spot.className = "spot"; document.body.append(spot);
    addEventListener("mousemove", e => { spot.style.opacity = 1; spot.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px)"; });
    document.addEventListener("mouseleave", () => spot.style.opacity = 0);

    document.querySelectorAll(".card, .feat, .cycle li, .ladder li").forEach(c => {
      c.classList.add("tilt-card");
      c.addEventListener("mousemove", e => {
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        c.style.transform = "perspective(700px) rotateX(" + (-y * 8).toFixed(2) + "deg) rotateY(" + (x * 10).toFixed(2) + "deg) translateY(-4px)";
      });
      c.addEventListener("mouseleave", () => c.style.transform = "");
    });
  }
}

const API = "https://script.google.com/macros/s/AKfycbzQevDDT9kEQz9kNPEQ4fDfVZ0t_ASLRhpAZE0Jm5j2QO-z5j93_i_thEJrbqaAFvh3/exec";

// mobile menu
const btn = document.querySelector(".menu-btn"), nav = document.getElementById("nav");
btn.addEventListener("click", () => { const o = nav.classList.toggle("open"); btn.setAttribute("aria-expanded", o); });
nav.addEventListener("click", e => { if (e.target.tagName === "A") { nav.classList.remove("open"); btn.setAttribute("aria-expanded", false); } });

// links to contact.html?k=work / ?k=biz choose the form's 用件
(() => {
  const k = { work: "働きたい", biz: "案件・協業", other: "その他" }[new URLSearchParams(location.search).get("k")];
  const r = k && document.querySelector(`input[name=kind][value="${k}"]`);
  if (r) r.checked = true;
})();

// fade in on scroll
const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { rootMargin: "0px 0px -8% 0px" }) : null;
document.querySelectorAll(".rv").forEach(el => io ? io.observe(el) : el.classList.add("in"));

// form
const form = document.getElementById("form"), msg = document.getElementById("msg");
if (form) {
const show = (ok, text) => { msg.className = "msg " + (ok ? "ok" : "ng"); msg.textContent = text; };
form.addEventListener("submit", async e => {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(form).entries());
  if (!f.kind) { show(false, "ご用件を選んでください。"); form.querySelector("input[name=kind]").focus(); return; }
  if (!f.name.trim()) { show(false, "お名前を入れてください。"); form.name.focus(); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.mail.trim()) && !/^[\d\-+() ]{9,}$/.test(f.tel.trim())) {
    show(false, "メールアドレスか電話番号を入れてください。"); form.mail.focus(); return;
  }
  const b = form.querySelector("button[type=submit]");
  b.disabled = true; b.textContent = "送信しています…";
  try {
    const r = await fetch(API, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ fn: "api_siteContact", args: [f] }) });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error);
    form.reset();
    show(true, "送信しました。ありがとうございます。担当者から、あらためてご連絡します。");
  } catch (err) {
    show(false, (err && err.message && !/fetch|network|JSON/i.test(err.message) ? err.message : "送信できませんでした。") + " うまくいかないときは info@the-mis.co.jp までメールでお送りください。");
  } finally {
    b.disabled = false; b.textContent = "送信する";
  }
});
}

// hero background: gold points drifting and linking up, like a network of people and signals
(() => {
  const cv = document.querySelector("canvas.net");
  if (!cv || !cv.getContext) return;
  const ctx = cv.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let w, h, pts = [], on = true, raf = 0;
  const size = () => {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.5);
    w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(48, Math.round(w * h / 22000));
    pts = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, r: Math.random() * 1.6 + .6 }));
  };
  // about 30 frames a second is smooth enough for a slow drift and halves the work
  let last = 0;
  const draw = (t = 0) => {
    if (!still && on && t - last < 32) { raf = requestAnimationFrame(draw); return; }
    last = t;
    ctx.clearRect(0, 0, w, h);
    const far = Math.min(150, w / 6);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!still) { p.x += p.vx * 2; p.y += p.vy * 2; if (p.x < 0 || p.x > w) p.vx *= -1; if (p.y < 0 || p.y > h) p.vy *= -1; }
      for (let j = i + 1; j < pts.length; j++) {
        const q = pts[j], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < far) { ctx.strokeStyle = `rgba(155,107,255,${(1 - d / far) * .4})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
      }
      ctx.fillStyle = "rgba(255,150,210,.9)"; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
    if (!still && on) raf = requestAnimationFrame(draw);
  };
  size(); draw();
  addEventListener("resize", () => { cancelAnimationFrame(raf); size(); draw(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(es => {
    on = es[0].isIntersecting; cancelAnimationFrame(raf); if (on) draw();
  }).observe(cv);
})();

// numbers count up when they come into view
document.querySelectorAll(".count").forEach(el => {
  const to = +el.dataset.to, run = () => {
    const t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 900); el.textContent = Math.round(to * k); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  el.textContent = "0";
  const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { run(); o.disconnect(); } });
  o.observe(el);
});

// Japanese text breaks only between phrases (文節): 「平日は／仕事や学校、／週末は／携帯販売。」
// Each phrase becomes an inline-block, so a word like 週末 or スタッフ is never cut, and the last line never has only 1-2 characters.
(() => {
  const SEL = "main p, main li, main td, main dd, main h2, main h3, main summary, main .note, main .fact span, .after span, .cycle span, .ladder span, .feat span, .feat b, .flow span, .flow b, .pay-ex li > span";
  const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter("ja", { granularity: "word" }) : null;
  const END = /[、。・，．！？」』）〕】：]$/;          // a phrase ends after these
  const OPEN = /[「『（〔【]$/;                       // these stay with the next word
  const GLUE = /^[、。・，．！？」』）〕】：ー〜ぁぃぅぇぉっゃゅょ]/; // these never start a line
  const HIRA = /^[ぁ-ゖ]/, HIRA_END = /[ぁ-ゖ]$/;
  const split = text => {
    const words = seg ? [...seg.segment(text)].map(s => s.segment) : [...text];
    for (let i = words.length - 2; i >= 0; i--) if (/^[ごお]$/.test(words[i])) words.splice(i, 2, words[i] + words[i + 1]); // ご提案: ご stays with the next word
    const out = [];
    for (const w of words) {
      if (!out.length) { out.push(w); continue; }
      const p = out[out.length - 1];
      let join;
      if (/^\s+$/.test(w) || /\s$/.test(p)) join = true;
      else if (OPEN.test(p) || GLUE.test(w) || /[」』）]$/.test(p) && /^[ぁ-ゖ]{1,2}$/.test(w)) join = true;
      else if (/^[ごお][一-龠]/.test(w)) join = !END.test(p) && !HIRA_END.test(p);
      else if (END.test(p)) join = false;
      else if (HIRA.test(w)) join = w.length <= 3 || !/^[ぁ-ゖ]+$/.test(w); // short particles and endings stay with the word before; ありがとう starts a new phrase
      else join = !HIRA_END.test(p);               // a new word after a particle starts a new phrase; 携帯+販売 stay together
      if (join) out[out.length - 1] += w; else out.push(w);
    }
    return out;
  };
  const len = s => [...s.replace(/\s/g, "")].length;
  document.querySelectorAll(SEL).forEach(el => {
    if (el.closest("svg, .hp, .ws") || el.querySelector(".ws")) return;
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
    for (let n; n = tw.nextNode();) if (n.data.trim() && !n.parentElement.closest(".nw, .ph, .ws, svg")) nodes.push(n);
    nodes.forEach(n => {
      const parts = split(n.data), frag = document.createDocumentFragment();
      const spans = parts.map(t => {
        if (!t.trim()) { frag.appendChild(document.createTextNode(t)); return null; }
        const s = document.createElement("span"); s.className = "ws"; s.textContent = t; frag.appendChild(s); return s;
      }).filter(Boolean);
      // 「の研修で」 right after <span>1対1</span>: keep it with that element
      const prev = n.previousSibling;
      if (spans.length && prev && prev.nodeType === 1 && prev.tagName !== "BR" && !prev.classList.contains("ws") && (GLUE.test(n.data) || HIRA.test(n.data)))
        spans[0].insertBefore(prev, spans[0].firstChild);
      n.parentNode.replaceChild(frag, n);
    });
    // the last phrase is short (「す。」「OK。」): join it to the one before
    const all = el.querySelectorAll(".ws");
    const last = all[all.length - 1], before = all[all.length - 2];
    if (last && before && len(last.textContent) < 4 && last.previousSibling === before && len(el.textContent) > 8) {
      while (last.firstChild) before.appendChild(last.firstChild);
      last.remove();
    }
  });
})();
