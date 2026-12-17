// Tiny test runner for the browser: no installs needed.
// Each test file exports a function that registers tests with test(name, fn).

export function assert(condition, message = "assertion failed") {
  if (!condition) throw new Error(message);
}

export function eq(actual, expected, message = "values differ") {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${message}\n  expected: ${e}\n  actual:   ${a}`);
}

export async function rejectsWith(promise, code) {
  try {
    await promise;
  } catch (err) {
    eq(err?.code, code, "error code");
    return err;
  }
  throw new Error(`expected a ${code} error, but it succeeded`);
}

// Fake fetch that records every call and answers with handler(url, init).
export function fakeFetch(handler) {
  const fn = async (url, init) => {
    fn.calls.push({ url, init, body: init?.body ? JSON.parse(init.body) : null });
    return handler(url, init);
  };
  fn.calls = [];
  return fn;
}

export const jsonResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body
});

export const geminiAnswer = (text, extra = {}) =>
  jsonResponse(200, { candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP", ...extra }] });

export async function run(registerFns) {
  const tests = [];
  const test = (name, fn) => tests.push({ name, fn });
  for (const register of registerFns) register(test);

  const list = document.getElementById("results");
  let passed = 0;
  for (const { name, fn } of tests) {
    const li = document.createElement("li");
    try {
      await fn();
      passed++;
      li.className = "pass";
      li.textContent = `PASS  ${name}`;
    } catch (err) {
      li.className = "fail";
      li.textContent = `FAIL  ${name}`;
      const pre = document.createElement("pre");
      pre.textContent = err?.stack || String(err);
      li.append(pre);
    }
    list.append(li);
  }
  const verdict = passed === tests.length ? "PASS" : "FAIL";
  const summary = `${verdict} ${passed}/${tests.length}`;
  document.getElementById("summary").textContent = summary;
  document.getElementById("summary").className = verdict === "PASS" ? "pass" : "fail";
  document.title = summary;
}
