// Tests background.js against a fake Chrome API and a fake Gemini (global fetch).
import { assert, eq, geminiAnswer, jsonResponse } from "./harness.js";

const listeners = {};
const log = { sent: [], badge: [], titles: [], optionsOpened: 0, scripts: [] };
const env = {
  storage: {},
  frames: [],           // results returned for the selection-reading script
  failSelection: 0,     // how many executeScript(func) calls should throw
  failInject: false,    // executeScript(files) throws
  answer: () => geminiAnswer("A short and simple summary.")
};

const on = (name) => ({ addListener: (fn) => { listeners[name] = fn; } });

globalThis.chrome = {
  runtime: {
    id: "test-extension",
    onInstalled: on("installed"),
    onMessage: on("message"),
    openOptionsPage: () => { log.optionsOpened++; }
  },
  commands: {
    onCommand: on("command"),
    getAll: async () => [{ name: "summarize-selection", shortcut: "Alt+S" }]
  },
  action: {
    onClicked: on("action"),
    setBadgeText: async (d) => { log.badge.push(d.text); },
    setBadgeBackgroundColor: async () => {},
    setTitle: async (d) => { log.titles.push(d.title); }
  },
  scripting: {
    executeScript: async (opts) => {
      log.scripts.push(opts);
      if (opts.files) {
        if (env.failInject) throw new Error("Cannot access contents of the page");
        return [{ frameId: 0, result: null }];
      }
      if (env.failSelection > 0) { env.failSelection--; throw new Error("Cannot access a chrome:// URL"); }
      return env.frames;
    }
  },
  tabs: {
    query: async () => [{ id: 1 }],
    sendMessage: async (tabId, msg, opts) => { log.sent.push({ tabId, msg, opts }); }
  },
  storage: {
    local: { get: async (defaults) => ({ ...defaults, ...env.storage }) }
  }
};

globalThis.fetch = async (url, init) => {
  globalThis.fetch.calls.push({ url, body: JSON.parse(init.body) });
  return env.answer();
};
globalThis.fetch.calls = [];

// Import after the fakes exist: background.js registers its listeners on load.
await import("../background.js");

function reset({ storage = { apiKey: "AIzaTestKey" }, frames = [] } = {}) {
  log.sent = []; log.badge = []; log.titles = []; log.optionsOpened = 0; log.scripts = [];
  globalThis.fetch.calls = [];
  Object.assign(env, { storage, frames, failSelection: 0, failInject: false, answer: () => geminiAnswer("A short and simple summary.") });
}

const frame = (frameId, text, focused = false) => ({ frameId, result: { text, focused } });

async function waitFor(check, what) {
  for (let i = 0; i < 200; i++) {
    if (check()) return;
    await new Promise((r) => setTimeout(r, 5));
  }
  throw new Error(`timed out waiting for ${what}`);
}

const states = () => log.sent.map((s) => s.msg.state);

export default function register(test) {
  test("background: Alt+S sends loading then result to the main frame", async () => {
    reset({ frames: [frame(0, "one two three four five", true)] });
    listeners.command("summarize-selection", { id: 7 });
    await waitFor(() => log.sent.length >= 2, "two messages");
    eq(states(), ["loading", "result"]);
    const [loading, result] = log.sent;
    eq(loading.tabId, 7, "right tab");
    eq(loading.opts, { frameId: 0 }, "main frame only");
    eq(loading.msg.type, "ais:state");
    eq(loading.msg.input, "one two three four five");
    eq(loading.msg.inputWords, 5);
    eq(result.msg.id, loading.msg.id, "result matches the loading id");
    eq(result.msg.paragraphs, ["A short and simple summary."]);
    eq(result.msg.outputWords, 5);
    assert(/^\d+\.\d$/.test(result.msg.seconds), `seconds: ${result.msg.seconds}`);
    assert(log.scripts.some((s) => s.files?.[0] === "content.js"), "card injected");
    assert(log.scripts[0].target.allFrames === true, "reads all frames");
  });

  test("background: toolbar button does the same as Alt+S", async () => {
    reset({ frames: [frame(0, "hello there", true)] });
    listeners.action({ id: 3 });
    await waitFor(() => log.sent.length >= 2, "two messages");
    eq(states(), ["loading", "result"]);
  });

  test("background: other commands are ignored", async () => {
    reset({ frames: [frame(0, "text", true)] });
    listeners.command("something-else", { id: 1 });
    await new Promise((r) => setTimeout(r, 30));
    eq(log.sent.length, 0);
  });

  test("background: nothing selected -> empty state with the shortcut", async () => {
    reset({ frames: [frame(0, "   ", true)] });
    listeners.command("summarize-selection", { id: 1 });
    await waitFor(() => log.sent.length >= 1, "one message");
    eq(states(), ["empty"]);
    eq(log.sent[0].msg.shortcut, "Alt+S");
    eq(globalThis.fetch.calls.length, 0, "Gemini not called");
  });

  test("background: no API key -> NO_KEY error", async () => {
    reset({ storage: {}, frames: [frame(0, "some text", true)] });
    listeners.command("summarize-selection", { id: 1 });
    await waitFor(() => log.sent.length >= 2, "two messages");
    eq(states(), ["loading", "error"]);
    eq(log.sent[1].msg.code, "NO_KEY");
    assert(log.sent[1].msg.message.includes("Settings"), "points to Settings");
  });

  test("background: Gemini errors reach the card", async () => {
    reset({ frames: [frame(0, "some text", true)] });
    env.answer = () => jsonResponse(429, { error: { message: "quota" } });
    listeners.command("summarize-selection", { id: 1 });
    await waitFor(() => log.sent.length >= 2, "two messages");
    eq(log.sent[1].msg.code, "RATE_LIMIT");
  });

  test("background: saved model and length are used", async () => {
    reset({ storage: { apiKey: "k", model: "gemini-3.5-flash", length: "detailed" }, frames: [frame(0, "text here", true)] });
    listeners.command("summarize-selection", { id: 1 });
    await waitFor(() => log.sent.length >= 2, "two messages");
    const call = globalThis.fetch.calls[0];
    assert(call.url.includes("/gemini-3.5-flash:generateContent"), call.url);
    assert(call.body.system_instruction.parts[0].text.includes("2 to 3 short paragraphs"), "detailed prompt");
    eq(log.sent[0].msg.length, "detailed");
  });

  test("background: blocked page -> '!' badge and no card", async () => {
    reset();
    env.failSelection = 2;
    listeners.command("summarize-selection", { id: 1 });
    await waitFor(() => log.badge.includes("!"), "badge");
    eq(log.sent.length, 0, "nothing sent");
    assert(log.titles[0].includes("can't run on this page"), "explains why");
  });

  test("background: card can't be injected -> '!' badge", async () => {
    reset({ frames: [frame(0, "text", true)] });
    env.failInject = true;
    listeners.command("summarize-selection", { id: 1 });
    await waitFor(() => log.badge.includes("!"), "badge");
    eq(log.sent.length, 0);
  });

  test("background: falls back to the main frame if all-frames fails", async () => {
    reset({ frames: [frame(0, "main frame text", true)] });
    env.failSelection = 1;
    listeners.command("summarize-selection", { id: 1 });
    await waitFor(() => log.sent.length >= 2, "two messages");
    eq(log.sent[0].msg.input, "main frame text");
    assert(!log.scripts[1].target.allFrames, "second try is main frame only");
  });

  test("background: focused iframe beats a stale main-page selection", async () => {
    reset({ frames: [frame(0, "old selection in the page", false), frame(12, "fresh text in the iframe", true)] });
    listeners.command("summarize-selection", { id: 1 });
    await waitFor(() => log.sent.length >= 1, "loading");
    eq(log.sent[0].msg.input, "fresh text in the iframe");
  });

  test("background: no focused frame -> main frame, then longest", async () => {
    reset({ frames: [frame(4, "short", false), frame(9, "the longest selection", false)] });
    listeners.command("summarize-selection", { id: 1 });
    await waitFor(() => log.sent.length >= 1, "loading");
    eq(log.sent[0].msg.input, "the longest selection");
  });

  test("background: whitespace is tidied", async () => {
    reset({ frames: [frame(0, "  a  b \r\n\r\n\r\n\r\n c  ", true)] });
    listeners.command("summarize-selection", { id: 1 });
    await waitFor(() => log.sent.length >= 1, "loading");
    eq(log.sent[0].msg.input, "a b\n\nc");
  });

  test("background: regenerate from the card runs a new summary", async () => {
    reset();
    let response;
    listeners.message({ type: "ais:regenerate", text: "please summarize again" }, { id: "test-extension", tab: { id: 5 } }, (r) => { response = r; });
    eq(response, { ok: true }, "card gets an answer");
    await waitFor(() => log.sent.length >= 2, "two messages");
    eq(states(), ["loading", "result"]);
    eq(log.sent[0].tabId, 5);
    eq(log.sent[0].msg.input, "please summarize again");
  });

  test("background: two runs get different ids", async () => {
    reset();
    const sender = { id: "test-extension", tab: { id: 5 } };
    listeners.message({ type: "ais:regenerate", text: "x" }, sender, () => {});
    listeners.message({ type: "ais:regenerate", text: "y" }, sender, () => {});
    await waitFor(() => log.sent.length >= 4, "four messages");
    const ids = new Set(log.sent.map((s) => s.msg.id));
    eq(ids.size, 2, "one id per run");
  });

  test("background: openOptions, install, and messages from others", async () => {
    reset();
    listeners.message({ type: "ais:openOptions" }, { id: "test-extension", tab: { id: 1 } }, () => {});
    eq(log.optionsOpened, 1, "Settings opened");
    listeners.message({ type: "ais:openOptions" }, { id: "some-other-extension", tab: { id: 1 } }, () => {});
    eq(log.optionsOpened, 1, "other extensions are ignored");
    listeners.installed({ reason: "install" });
    eq(log.optionsOpened, 2, "Settings open on first install");
    listeners.installed({ reason: "update" });
    eq(log.optionsOpened, 2, "not on updates");
  });

  test("background: page script reads a textarea selection", async () => {
    reset({ frames: [] });
    // Grab the real function background.js runs in the page, and run it here.
    listeners.command("summarize-selection", { id: 1 });
    await waitFor(() => log.scripts.length >= 1, "script call");
    const pageFn = log.scripts[0].func;
    const ta = document.createElement("textarea");
    ta.value = "hello brave new world";
    document.body.append(ta);
    ta.focus();
    ta.setSelectionRange(6, 15);
    eq(pageFn().text, "brave new");
    ta.remove();
  });
}
