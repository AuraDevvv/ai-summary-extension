// Tests content.js (the card) in this page with a fake chrome.runtime.
// Test-only trick: attachShadow is patched to "open" so the card can be inspected.
import { assert, eq } from "./harness.js";

let root = null;          // the card's shadow root
let send = null;          // the card's onMessage listener
const sentByCard = [];    // what the card sent to the "background"
let sendMessageImpl = (msg) => { sentByCard.push(msg); return Promise.resolve({ ok: true }); };

async function loadCard() {
  if (root) return;
  const original = Element.prototype.attachShadow;
  Element.prototype.attachShadow = function (opts) {
    const shadow = original.call(this, { ...opts, mode: "open" });
    if (this.tagName === "AI-SUMMARY-CARD") root = shadow;
    return shadow;
  };
  globalThis.chrome.runtime.getURL = (path) => `../${path}`;
  globalThis.chrome.runtime.onMessage = { addListener: (fn) => { send = fn; } };
  globalThis.chrome.runtime.sendMessage = (msg) => sendMessageImpl(msg);
  await injectScript();
  Element.prototype.attachShadow = original;
  await until(() => root && root.host.style.getPropertyValue("display") !== "none", "styles to load");
}

function injectScript() {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "../content.js";
    s.onload = resolve;
    s.onerror = reject;
    document.head.append(s);
  });
}

async function until(check, what) {
  for (let i = 0; i < 300; i++) {
    if (check()) return;
    await new Promise((r) => setTimeout(r, 5));
  }
  throw new Error(`timed out waiting for ${what}`);
}

const $ = (sel) => root.querySelector(sel);
const $$ = (sel) => [...root.querySelectorAll(sel)];
const card = () => $(".card");
const buttons = () => $$(".actions button").map((b) => b.textContent.trim());
const clickButton = (label) => $$(".actions button").find((b) => b.textContent.trim() === label).click();
const state = (msg) => send({ type: "ais:state", model: "gemini-test", ...msg });
const waitOpen = () => until(() => card().classList.contains("open"), "card to open");

export default function register(test) {
  test("card: loading shows the skeleton and disabled buttons", async () => {
    await loadCard();
    state({ id: "a", state: "loading", input: "one two three", inputWords: 3, length: "short" });
    await waitOpen();
    eq($$(".skel span").length, 4, "4 skeleton lines for short");
    assert($(".pill").textContent.includes("Summarizing"), "Summarizing pill");
    assert($$(".actions button").every((b) => b.disabled), "buttons disabled");
    eq(card().getAttribute("aria-hidden"), "false");
    eq($(".foot b").textContent, "gemini-test", "model in footer");
  });

  test("card: result shows paragraphs and the word-count pill", async () => {
    state({ id: "b", state: "loading", input: "x", inputWords: 9, length: "detailed" });
    eq($$(".skel span").length, 7, "7 skeleton lines for detailed");
    state({ id: "b", state: "result", paragraphs: ["First.", "Second."], inputWords: 9, outputWords: 2, seconds: "1.4", model: "gemini-test" });
    eq($$(".text p").map((p) => p.textContent), ["First.", "Second."]);
    eq($(".pill").textContent, "9 words→2 words · 1.4s");
    eq(buttons(), ["Copy", "Regenerate"]);
  });

  test("card: an answer to an older request is ignored", async () => {
    state({ id: "old", state: "loading", input: "old text", inputWords: 2 });
    state({ id: "new", state: "loading", input: "new text", inputWords: 2 });
    state({ id: "old", state: "result", paragraphs: ["OLD"], inputWords: 2, outputWords: 1, seconds: "1.0" });
    assert($(".skel"), "still loading the new one");
    state({ id: "new", state: "result", paragraphs: ["NEW"], inputWords: 2, outputWords: 1, seconds: "1.0" });
    eq($$(".text p").map((p) => p.textContent), ["NEW"]);
  });

  test("card: Regenerate sends the original text back", async () => {
    sentByCard.length = 0;
    clickButton("Regenerate");
    eq(sentByCard, [{ type: "ais:regenerate", text: "new text" }]);
  });

  test("card: Copy changes its label", async () => {
    clickButton("Copy");
    await until(() => buttons()[0] !== "Copy", "copy label");
    assert(["Copied ✓", "Copy failed"].includes(buttons()[0]), buttons()[0]);
  });

  test("card: text is never parsed as HTML", async () => {
    const evil = '<img src=x onerror="window.__hacked=1"><b>bold</b>';
    state({ id: "x", state: "loading", input: evil, inputWords: 1 });
    state({ id: "x", state: "result", paragraphs: [evil], inputWords: 1, outputWords: 1, seconds: "1.0" });
    eq($(".text p").textContent, evil, "shown as plain text");
    eq($$(".text img, .text b").length, 0, "no elements created from the text");
    await new Promise((r) => setTimeout(r, 30));
    assert(!window.__hacked, "no script ran");
  });

  test("card: key problems offer Open Settings", async () => {
    sentByCard.length = 0;
    state({ id: "e", state: "loading", input: "t", inputWords: 1 });
    state({ id: "e", state: "error", code: "NO_KEY", message: "No Gemini API key found." });
    eq($(".msg h3").textContent, "Couldn't summarize");
    eq($(".msg p").textContent, "No Gemini API key found.");
    eq(buttons(), ["Open Settings", "Try again"]);
    clickButton("Open Settings");
    eq(sentByCard, [{ type: "ais:openOptions" }]);
  });

  test("card: other errors offer Try again only", async () => {
    sentByCard.length = 0;
    state({ id: "r", state: "loading", input: "again please", inputWords: 2 });
    state({ id: "r", state: "error", code: "RATE_LIMIT", message: "Usage limit." });
    eq(buttons(), ["Try again"]);
    clickButton("Try again");
    eq(sentByCard, [{ type: "ais:regenerate", text: "again please" }]);
  });

  test("card: nothing selected shows the real shortcut", async () => {
    state({ id: "n1", state: "empty", shortcut: "Ctrl+Shift+Y" });
    eq($$(".kbd").map((k) => k.textContent), ["Ctrl", "Shift", "Y"]);
    eq(buttons(), ["Got it"]);
    state({ id: "n2", state: "empty", shortcut: "" });
    assert($(".msg p").textContent.includes("toolbar"), "no shortcut: points to the toolbar button");
  });

  test("card: Got it, ✕ and Esc close the card", async () => {
    await waitOpen();
    clickButton("Got it");
    assert(!card().classList.contains("open"), "Got it closes");
    eq(card().getAttribute("aria-hidden"), "true");

    state({ id: "c1", state: "empty", shortcut: "Alt+S" });
    await waitOpen();
    $(".close").click();
    assert(!card().classList.contains("open"), "✕ closes");

    state({ id: "c2", state: "empty", shortcut: "Alt+S" });
    await waitOpen();
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    assert(!card().classList.contains("open"), "Esc closes");
  });

  test("card: reloaded extension -> asks to refresh the page", async () => {
    state({ id: "d", state: "loading", input: "t", inputWords: 1 });
    state({ id: "d", state: "result", paragraphs: ["Done."], inputWords: 1, outputWords: 1, seconds: "1.0" });
    sendMessageImpl = () => { throw new Error("Extension context invalidated."); };
    clickButton("Regenerate");
    assert($(".msg p").textContent.includes("Refresh this page"), $(".msg p").textContent);
    eq(buttons(), ["Close"]);
    sendMessageImpl = (msg) => { sentByCard.push(msg); return Promise.resolve({ ok: true }); };
  });

  test("card: injecting the script again keeps one card", async () => {
    await injectScript();
    eq(document.querySelectorAll("ai-summary-card").length, 1);
  });
}
