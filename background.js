// Background service worker: the coordinator.
// Alt+S (or the toolbar button) -> read the selection -> show the card ->
// ask Gemini -> send the summary (or a clear error) to the card.
import { summarize, countWords, SummaryError, DEFAULT_MODEL } from "./gemini.js";

const COMMAND = "summarize-selection";
const DEFAULT_TITLE = "Simple Summary: summarize highlighted text (Alt+S)";
const SETTINGS_DEFAULTS = { apiKey: "", model: DEFAULT_MODEL, length: "short" };

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === COMMAND) summarizeTab(tab);
});

chrome.action.onClicked.addListener((tab) => summarizeTab(tab));

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === "install") chrome.runtime.openOptionsPage();
});

// Requests from the card (content.js).
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id || !msg) return;
  const tabId = sender.tab?.id;
  if (msg.type === "ais:regenerate" && tabId != null && typeof msg.text === "string" && msg.text.trim()) {
    runSummary(tabId, msg.text);
  } else if (msg.type === "ais:openOptions") {
    chrome.runtime.openOptionsPage();
  }
  sendResponse({ ok: true });
});

export async function summarizeTab(tab) {
  if (tab?.id == null) [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id == null) return;

  const text = await readSelection(tab.id);
  if (text === null || !(await injectCard(tab.id))) {
    await flagUnsupported(tab.id);
    return;
  }
  if (!text) {
    await sendState(tab.id, { id: newId(), state: "empty", shortcut: await getShortcut() });
    return;
  }
  await runSummary(tab.id, text);
}

export async function runSummary(tabId, text) {
  const id = newId();
  const settings = await getSettings();
  const inputWords = countWords(text);
  await sendState(tabId, { id, state: "loading", input: text, inputWords, model: settings.model, length: settings.length });

  const started = Date.now();
  try {
    const { paragraphs, model, truncated } = await summarize(text, settings);
    await sendState(tabId, {
      id,
      state: "result",
      paragraphs,
      inputWords,
      outputWords: countWords(paragraphs.join(" ")),
      seconds: ((Date.now() - started) / 1000).toFixed(1),
      model,
      truncated
    });
  } catch (err) {
    const known = err instanceof SummaryError;
    if (!known) console.error("Simple Summary: unexpected error", err);
    await sendState(tabId, {
      id,
      state: "error",
      code: known ? err.code : "UNKNOWN",
      message: known ? err.message : "Something went wrong. Try again.",
      model: settings.model
    });
  }
}

// Reads the highlighted text from every frame. Returns null when Chrome doesn't
// let extensions run on this page.
async function readSelection(tabId) {
  let results;
  try {
    results = await chrome.scripting.executeScript({ target: { tabId, allFrames: true }, func: getSelectedText });
  } catch {
    try {
      results = await chrome.scripting.executeScript({ target: { tabId }, func: getSelectedText });
    } catch {
      return null;
    }
  }
  const found = (results || [])
    .map((r) => ({ frameId: r.frameId, text: tidy(r.result?.text), focused: !!r.result?.focused }))
    .filter((r) => r.text);
  const best =
    found.find((r) => r.focused) ||
    found.find((r) => r.frameId === 0) ||
    found.sort((a, b) => b.text.length - a.text.length)[0];
  return best ? best.text : "";
}

// Runs inside each frame of the page, so it must not use anything from this file.
function getSelectedText() {
  let text = "";
  const el = document.activeElement;
  const isTextField = el && (el.tagName === "TEXTAREA" ||
    (el.tagName === "INPUT" && /^(?:text|search|url|tel|email)$/i.test(el.type)));
  if (isTextField) {
    try {
      const { selectionStart: start, selectionEnd: end } = el;
      if (typeof start === "number" && typeof end === "number" && end > start) text = el.value.slice(start, end);
    } catch {
      // some input types don't expose a selection
    }
  }
  if (!text) text = String(window.getSelection?.() || "");
  // A page "has focus" even when the focus is inside one of its iframes, so
  // only count this frame as focused if the focus isn't in a child frame.
  const focusInChildFrame = el && (el.tagName === "IFRAME" || el.tagName === "FRAME");
  return { text, focused: document.hasFocus() && !focusInChildFrame };
}

function tidy(text) {
  return String(text || "")
    .replace(/ /g, " ")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function injectCard(tabId) {
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
    return true;
  } catch {
    return false;
  }
}

async function sendState(tabId, state) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: "ais:state", ...state }, { frameId: 0 });
  } catch {
    // The tab was closed or navigated away; nothing to show.
  }
}

async function getSettings() {
  const stored = await chrome.storage.local.get(SETTINGS_DEFAULTS);
  return {
    apiKey: String(stored.apiKey || "").trim(),
    model: String(stored.model || "").trim() || DEFAULT_MODEL,
    length: stored.length === "detailed" ? "detailed" : "short"
  };
}

async function getShortcut() {
  try {
    const commands = await chrome.commands.getAll();
    return commands.find((c) => c.name === COMMAND)?.shortcut || "";
  } catch {
    return "";
  }
}

// Pages like chrome:// and the Chrome Web Store: show a "!" badge for 5 seconds.
async function flagUnsupported(tabId) {
  try {
    await chrome.action.setBadgeBackgroundColor({ tabId, color: "#8A1634" });
    await chrome.action.setBadgeText({ tabId, text: "!" });
    await chrome.action.setTitle({ tabId, title: "Simple Summary can't run on this page. Chrome doesn't allow extensions here." });
    setTimeout(() => {
      chrome.action.setBadgeText({ tabId, text: "" }).catch(() => {});
      chrome.action.setTitle({ tabId, title: DEFAULT_TITLE }).catch(() => {});
    }, 5000);
  } catch {
    // The tab is gone.
  }
}

function newId() {
  return crypto.randomUUID();
}
