// Minimal headless-Chrome driver over the DevTools protocol (no extra dependencies).
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch(base, port = 9334) {
  const chromePath = process.env.CHROME_PATH ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
  const profile = mkdtempSync(join(tmpdir(), "ha-cdp-"));
  const proc = spawn(chromePath, ["--headless=new", "--disable-gpu", "--no-first-run", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--window-size=1366,1000", "about:blank"], { stdio: "ignore" });
  let ws, seq = 0;
  const pending = new Map(), listeners = [];
  // Up to 30 s: cold Chrome starts can be slow on busy Windows machines.
  for (let i = 0; i < 150 && !ws; i++) {
    try {
      const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page");
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((res, rej) => ((ws.onopen = res), (ws.onerror = rej)));
      }
    } catch {}
    if (!ws) await sleep(200);
  }
  if (!ws) throw new Error("Chrome did not start");
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
    else if (m.method) listeners.forEach((l) => l(m));
  };
  const send = (method, params = {}) => {
    const id = ++seq;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res, rej) => pending.set(id, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result))));
  };
  await send("Page.enable");
  await send("Runtime.enable");

  const evaluate = async (expr) => {
    const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "evaluate failed");
    return r.result.value;
  };
  const goto = async (path) => {
    const loaded = new Promise((res) => listeners.push(function l(m) { if (m.method === "Page.loadEventFired") { listeners.splice(listeners.indexOf(l), 1); res(); } }));
    await send("Page.navigate", { url: base + path });
    await loaded;
    await waitFor(`document.readyState === "complete"`, "load");
    await sleep(900); // hydration
  };
  const waitFor = async (expr, label, ms = 25000) => {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      if (await evaluate(`(()=>{try{return !!(${expr})}catch{return false}})()`)) return true;
      await sleep(250);
    }
    throw new Error(`timed out waiting for ${label}`);
  };
  const hasText = (t) => `document.body.innerText.includes(${JSON.stringify(t)})`;
  // Finds an input by its <label> text: either label[for] or an input nested inside the label.
  const field = (label) =>
    `(()=>{const ls=[...document.querySelectorAll("label")].filter(x=>x.textContent.trim().startsWith(${JSON.stringify(label)}));for(const l of ls){const el=l.htmlFor?document.getElementById(l.htmlFor):l.querySelector("input,textarea,select");if(el)return el}return null})()`;
  const type = async (label, text) => {
    await waitFor(field(label), `field "${label}"`);
    await evaluate(`(()=>{const el=${field(label)};el.focus();el.select&&el.select()})()`);
    await send("Input.insertText", { text });
  };
  const click = async (text, selector = "button") => {
    const find = `[...document.querySelectorAll(${JSON.stringify(selector)})].find(b=>b.textContent.trim().includes(${JSON.stringify(text)})&&!b.disabled)`;
    await waitFor(find, `"${text}"`);
    await evaluate(`${find}.click()`);
  };
  const setFile = async (selector, path) => {
    const { root } = await send("DOM.getDocument");
    const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector });
    await send("DOM.setFileInputFiles", { nodeId, files: [path] });
  };
  const close = async () => {
    try { ws.close(); } catch {}
    proc.kill();
    await sleep(500);
    try { rmSync(profile, { recursive: true, force: true }); } catch {}
  };
  return { send, evaluate, goto, waitFor, hasText, field, type, click, setFile, close };
}
