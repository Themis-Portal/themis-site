// no copying outside the form
const inForm = e => e.target.closest && e.target.closest("input, textarea");
["copy", "cut", "contextmenu", "selectstart", "dragstart"].forEach(k => document.addEventListener(k, e => { if (!inForm(e)) e.preventDefault(); }));

// opening ends: start the hero animations
if (document.documentElement.classList.contains("intro-show")) {
  setTimeout(() => document.documentElement.classList.remove("intro-on"), 1600);
  setTimeout(() => { document.documentElement.classList.remove("intro-show"); document.querySelector(".intro")?.remove(); }, 2250);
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

// Japanese text breaks only between phrases (文節): 「平日は／仕事や学校、／週末は／携帯販売。」
// Each phrase becomes an inline-block, so a word like 週末 or スタッフ is never cut, and the last line never has only 1-2 characters.
(() => {
  const SEL = "main p, main .rows p, main .dots li, main .steps span, main .loop li > span, main .stairs span, main .news span, main td, main dd > span, main h3, main summary, main .after span";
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
