// Simple Summary card: the panel on the left of the page.
// background.js injects this file when you press Alt+S and then sends it
// "ais:state" messages (loading / result / empty / error).
// The card lives in a closed Shadow DOM so page CSS can't change it, and it never
// uses innerHTML: all text goes in with textContent and icons use createElementNS.
(() => {
  if (globalThis.__aiSummaryCard) return; // already on this page
  const ext = globalThis.chrome;

  // ---------- DOM helpers ----------
  function h(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value == null || value === false) continue;
      if (key === "class") node.className = value;
      else if (key === "text") node.textContent = value;
      else if (key === "onclick") node.addEventListener("click", value);
      else node.setAttribute(key, value === true ? "" : String(value));
    }
    for (const child of [].concat(children)) if (child != null) node.append(child);
    return node;
  }

  const SVG_NS = "http://www.w3.org/2000/svg";
  const ICONS = {
    logo: { size: 34, fill: "#fff", shapes: [["rect", { x: 7, y: 5, width: 10, height: 14, rx: 2.2 }], ["path", { d: "M9.6 9h4.8M9.6 12h4.8M9.6 15h2.6", fill: "none", stroke: "#2A17B5", "stroke-width": 1.6, "stroke-linecap": "round" }]] },
    close: { size: 18, stroke: 1.6, shapes: [["path", { d: "M5 5l14 14M19 5L5 19" }]] },
    copy: { size: 16, stroke: 2, shapes: [["rect", { x: 9, y: 9, width: 12, height: 12, rx: 3 }], ["path", { d: "M5 15V6a3 3 0 0 1 3-3h9" }]] },
    regen: { size: 16, stroke: 2, shapes: [["path", { d: "M21 12a9 9 0 1 1-2.6-6.4" }], ["path", { d: "M21 3v6h-6" }]] },
    select: { size: 20, stroke: 1.8, shapes: [["path", { d: "M4 7h10M4 12h16M4 17h7" }], ["path", { d: "M17 4v16", "stroke-dasharray": "2 3" }]] },
    alert: { size: 20, stroke: 1.9, shapes: [["circle", { cx: 12, cy: 12, r: 9 }], ["path", { d: "M12 7.5v5.5M12 16.5v.01" }]] }
  };

  function icon(name) {
    const def = ICONS[name];
    const svg = document.createElementNS(SVG_NS, "svg");
    const attrs = { width: def.size, height: def.size, viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" };
    if (def.fill) attrs.fill = def.fill;
    else Object.assign(attrs, { fill: "none", stroke: "currentColor", "stroke-width": def.stroke, "stroke-linecap": "round", "stroke-linejoin": "round" });
    for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, String(v));
    for (const [tag, shapeAttrs] of def.shapes) {
      const shape = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(shapeAttrs)) shape.setAttribute(k, String(v));
      svg.append(shape);
    }
    return svg;
  }

  function button(label, kind, iconName, onClick, { disabled = false } = {}) {
    return h("button", { class: `btn btn-${kind}`, type: "button", disabled, onclick: onClick }, [
      iconName ? icon(iconName) : null,
      h("span", { class: "label", text: label })
    ]);
  }

  function message(kind, iconName, title, content) {
    return h("div", { class: kind ? `msg ${kind}` : "msg" }, [
      h("div", { class: "msg-icon" }, icon(iconName)),
      h("div", {}, [h("h3", { text: title }), h("p", {}, content)])
    ]);
  }

  const words = (n) => `${n} word${Number(n) === 1 ? "" : "s"}`;

  // ---------- build the card ----------
  const host = document.createElement("ai-summary-card");
  // Set through the CSSOM (not a style attribute) so strict page CSP can't block it.
  host.style.setProperty("all", "initial", "important");
  host.style.setProperty("display", "none", "important"); // hidden until styles load
  const root = host.attachShadow({ mode: "closed" });

  const body = h("div", { class: "body", "aria-live": "polite" });
  const meta = h("div", { class: "meta" });
  const actions = h("div", { class: "actions" });
  const footModel = h("b");
  const card = h("aside", { class: "card", role: "dialog", "aria-label": "Simple Summary", "aria-hidden": "true" }, [
    h("header", { class: "head" }, [
      h("div", { class: "logo" }, icon("logo")),
      h("h2", { class: "title", text: "Simple Summary" }),
      h("button", { class: "close", type: "button", "aria-label": "Close summary (Esc)", onclick: close }, icon("close"))
    ]),
    h("div", { class: "divider" }),
    body,
    meta,
    actions,
    h("footer", { class: "foot" }, [h("span", {}, ["Gemini · ", footModel]), h("span", { text: "Esc to close" })])
  ]);
  root.append(card);
  document.documentElement.append(host);

  // A constructed stylesheet isn't affected by the page's CSP. If fetching the
  // CSS fails (for example on a file:// page), fall back to a <link>.
  const stylesReady = (async () => {
    const url = ext.runtime.getURL("card.css");
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`card.css: HTTP ${res.status}`);
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(await res.text());
      root.adoptedStyleSheets = [sheet];
    } catch {
      await new Promise((resolve) => {
        const link = h("link", { rel: "stylesheet", href: url });
        link.addEventListener("load", resolve);
        link.addEventListener("error", resolve);
        root.prepend(link);
      });
    }
  })().finally(() => host.style.removeProperty("display"));

  // ---------- state ----------
  const state = { id: null, input: "", model: "", length: "short" };
  let copyTimer = 0;

  function update(msg) {
    if (!msg || msg.type !== "ais:state") return;
    if (msg.state === "loading" || msg.state === "empty") {
      state.id = msg.id;
      if (msg.state === "loading") {
        state.input = String(msg.input || "");
        state.length = msg.length === "detailed" ? "detailed" : "short";
      }
    } else if (msg.id !== state.id) {
      return; // the answer to an older request: ignore it
    }
    if (msg.model) state.model = String(msg.model);
    render(msg);
    open();
  }

  function render(msg) {
    clearTimeout(copyTimer);
    body.replaceChildren();
    meta.replaceChildren();
    actions.replaceChildren();
    body.scrollTop = 0;
    footModel.textContent = state.model || "gemini";
    if (msg.state === "loading") renderLoading();
    else if (msg.state === "result") renderResult(msg);
    else if (msg.state === "empty") renderEmpty(msg.shortcut);
    else if (msg.state === "error") renderError(msg);
    updateFade();
  }

  function renderLoading() {
    const widths = state.length === "detailed" ? [100, 96, 98, 90, 100, 94, 58] : [100, 94, 97, 62];
    const lines = widths.map((w) => {
      const line = h("span");
      line.style.width = `${w}%`;
      return line;
    });
    body.append(h("div", { class: "skel", role: "status", "aria-label": "Summarizing" }, lines));
    meta.append(h("div", { class: "pill" }, h("span", { class: "dots", text: "Summarizing" })));
    actions.append(
      button("Copy", "primary", "copy", null, { disabled: true }),
      button("Regenerate", "outline", "regen", null, { disabled: true })
    );
  }

  function renderResult(msg) {
    const paragraphs = (Array.isArray(msg.paragraphs) ? msg.paragraphs : []).map(String);
    body.append(h("div", { class: "text fade-in" }, paragraphs.map((p) => h("p", { text: p }))));
    if (msg.truncated) {
      body.append(h("p", { class: "note", text: "Your selection was very long, so only the first part was summarized." }));
    }
    meta.append(h("div", { class: "pill" }, [
      h("span", { text: words(msg.inputWords) }),
      h("span", { class: "arrow", text: "→" }),
      h("span", { text: `${words(msg.outputWords)} · ${msg.seconds}s` })
    ]));
    const copyBtn = button("Copy", "primary", "copy", () => copy(paragraphs.join("\n\n"), copyBtn));
    actions.append(copyBtn, button("Regenerate", "outline", "regen", regenerate));
  }

  function renderEmpty(shortcut) {
    const keys = String(shortcut || "").split("+").map((k) => k.trim()).filter(Boolean);
    let content;
    if (keys.length) {
      const caps = h("span", { class: "keys" });
      keys.forEach((key, i) => {
        if (i) caps.append(" + ");
        caps.append(h("span", { class: "kbd", text: key }));
      });
      content = ["Highlight some text first, then press ", caps, "."];
    } else {
      content = "Highlight some text first, then click the Simple Summary button in the toolbar.";
    }
    body.append(message("", "select", "Nothing selected", content));
    actions.append(button("Got it", "outline", null, close));
  }

  function renderError(msg) {
    body.append(message("err", "alert", "Couldn't summarize", String(msg.message || "Something went wrong. Try again.")));
    if (msg.code === "DISCONNECTED") {
      actions.append(button("Close", "outline", null, close));
    } else if (["NO_KEY", "BAD_KEY", "MODEL_NOT_FOUND"].includes(msg.code)) {
      actions.append(button("Open Settings", "primary", null, openSettings), button("Try again", "outline", null, regenerate));
    } else {
      actions.append(button("Try again", "primary", "regen", regenerate));
    }
  }

  // ---------- actions ----------
  async function copy(text, btn) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      // No async clipboard (e.g. a plain http:// page): use a hidden textarea.
      const buffer = h("textarea", { class: "copy-buffer", readonly: true, "aria-hidden": "true" });
      buffer.value = text;
      root.append(buffer);
      buffer.select();
      try { ok = document.execCommand("copy"); } catch { ok = false; }
      buffer.remove();
    }
    const label = btn.querySelector(".label");
    label.textContent = ok ? "Copied ✓" : "Copy failed";
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { label.textContent = "Copy"; }, 1500);
  }

  function regenerate() {
    if (!state.input) { close(); return; }
    send({ type: "ais:regenerate", text: state.input });
  }

  function openSettings() {
    send({ type: "ais:openOptions" });
  }

  function send(msg) {
    try {
      const pending = ext.runtime.sendMessage(msg);
      if (pending && typeof pending.catch === "function") pending.catch(disconnected);
    } catch {
      disconnected();
    }
  }

  // The extension was reloaded or updated, so this old card can't reach it any more.
  function disconnected() {
    state.id = null;
    render({ state: "error", code: "DISCONNECTED", message: "Simple Summary was updated or reloaded. Refresh this page, then try again." });
    open();
  }

  // ---------- open / close ----------
  function open() {
    if (!host.isConnected) document.documentElement.append(host);
    stylesReady.then(() => {
      card.setAttribute("aria-hidden", "false");
      // Force a layout with the closed position first, so the slide-in transition
      // also runs the very first time (without depending on animation frames).
      void card.offsetWidth;
      card.classList.add("open");
      updateFade();
    });
  }

  function close() {
    clearTimeout(copyTimer);
    card.classList.remove("open");
    card.setAttribute("aria-hidden", "true");
  }

  // Fade the bottom of the text only while there is more to scroll.
  function updateFade() {
    const overflow = body.scrollHeight - body.clientHeight > 2;
    const atEnd = body.scrollTop + body.clientHeight >= body.scrollHeight - 2;
    body.classList.toggle("fade-bottom", overflow && !atEnd);
  }
  body.addEventListener("scroll", updateFade, { passive: true });
  window.addEventListener("resize", updateFade, { passive: true });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && card.classList.contains("open")) close();
  }, true);

  ext.runtime.onMessage.addListener((msg) => { update(msg); });
  globalThis.__aiSummaryCard = { update };
})();
