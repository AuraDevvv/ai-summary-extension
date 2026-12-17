// Settings page: API key, model, summary length, shortcut, Save and Test key.
import { DEFAULT_MODEL, testKey } from "./gemini.js";

const DEFAULTS = { apiKey: "", model: DEFAULT_MODEL, length: "short" };
const COMMAND = "summarize-selection";

const $ = (sel) => document.querySelector(sel);
const form = $("#form");
const keyInput = $("#api-key");
const modelInput = $("#model");
const statusArea = $("#status");
const testBtn = $("#btn-test");
const lengthButtons = [...document.querySelectorAll(".seg [data-len]")];

let length = "short";
let saved = { ...DEFAULTS };

init();

async function init() {
  saved = normalize(await chrome.storage.local.get(DEFAULTS));
  keyInput.value = saved.apiKey;
  modelInput.value = saved.model;
  setLength(saved.length);
  await showShortcut();
  if (!saved.apiKey) keyInput.focus();
}

function normalize(values) {
  return {
    apiKey: String(values.apiKey || "").trim(),
    model: String(values.model || "").trim().replace(/^models\//, "") || DEFAULT_MODEL,
    length: values.length === "detailed" ? "detailed" : "short"
  };
}

const current = () => normalize({ apiKey: keyInput.value, model: modelInput.value, length });
const isUnsaved = () => JSON.stringify(current()) !== JSON.stringify(saved);

function setLength(value) {
  length = value === "detailed" ? "detailed" : "short";
  for (const b of lengthButtons) b.setAttribute("aria-checked", String(b.dataset.len === length));
}

function setStatus(kind, text) {
  const pill = document.createElement("div");
  pill.className = `status ${kind}`;
  pill.textContent = text;
  statusArea.replaceChildren(pill);
}

// ---------- shortcut ----------
async function showShortcut() {
  const box = $("#shortcut-keys");
  let shortcut = "";
  try {
    const commands = await chrome.commands.getAll();
    shortcut = commands.find((c) => c.name === COMMAND)?.shortcut || "";
  } catch {
    // leave empty
  }
  if (!shortcut) {
    const none = document.createElement("span");
    none.className = "not-set";
    none.textContent = "Not set";
    box.replaceChildren(none);
    return;
  }
  const parts = [];
  shortcut.split("+").forEach((key, i) => {
    if (i) parts.push(document.createTextNode("+"));
    const cap = document.createElement("span");
    cap.className = "kbd";
    cap.textContent = key.trim();
    parts.push(cap);
  });
  box.replaceChildren(...parts);
}

$("#btn-shortcuts").addEventListener("click", () => {
  chrome.tabs.create({ url: "chrome://extensions/shortcuts" });
});
// Coming back from chrome://extensions/shortcuts: show the new shortcut.
window.addEventListener("focus", showShortcut);
document.addEventListener("visibilitychange", () => { if (!document.hidden) showShortcut(); });

// ---------- inputs ----------
$("#btn-eye").addEventListener("click", (e) => {
  const show = keyInput.type === "password";
  keyInput.type = show ? "text" : "password";
  $("#eye-open").toggleAttribute("hidden", show);
  $("#eye-off").toggleAttribute("hidden", !show);
  e.currentTarget.setAttribute("aria-label", show ? "Hide key" : "Show key");
  e.currentTarget.setAttribute("aria-pressed", String(show));
});

for (const b of lengthButtons) b.addEventListener("click", () => setLength(b.dataset.len));

// Arrow keys move between the two length options, like a normal radio group.
$(".seg").addEventListener("keydown", (e) => {
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
  e.preventDefault();
  setLength(length === "short" ? "detailed" : "short");
  lengthButtons.find((b) => b.dataset.len === length).focus();
});

// ---------- save ----------
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const values = current();
  await chrome.storage.local.set(values);
  saved = values;
  modelInput.value = values.model;
  setStatus("ok", values.apiKey ? "Settings saved ✓" : "Saved. Add an API key to start summarizing.");
});

// ---------- test key ----------
testBtn.addEventListener("click", async () => {
  const { apiKey, model } = current();
  if (!apiKey) {
    setStatus("bad", "Enter an API key first.");
    keyInput.focus();
    return;
  }
  const spinner = document.createElement("span");
  spinner.className = "spin";
  const label = document.createElement("span");
  label.textContent = "Testing…";
  testBtn.disabled = true;
  testBtn.replaceChildren(spinner, label);
  try {
    await testKey(apiKey, model);
    setStatus("ok", `Key works ✓ ${model} answered.${isUnsaved() ? " Click Save settings to keep it." : ""}`);
  } catch (err) {
    setStatus("bad", err?.message || "Something went wrong. Try again.");
  } finally {
    const text = document.createElement("span");
    text.textContent = "Test key";
    testBtn.replaceChildren(text);
    testBtn.disabled = false;
  }
});
