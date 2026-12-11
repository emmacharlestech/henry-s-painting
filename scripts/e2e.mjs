// Browser end-to-end test against a running site (default http://localhost:3000) and the
// Supabase project in .env.local. Drives headless Chrome over the DevTools protocol,
// submits real forms, checks the database, then deletes everything it created.
// Usage: node scripts/e2e.mjs [baseUrl]
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const BASE = process.argv[2] ?? "http://localhost:3000";
const CHROME = process.env.CHROME_PATH ?? "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8").split(/\r?\n/).map((l) => l.match(/^([A-Z0-9_]+)=(.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()]),
);
const admin = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const stamp = Date.now();
const tag = `E2E ${stamp}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let pass = 0, fail = 0;
const check = (name, ok, detail = "") => {
  if (ok) pass++;
  else fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

/* ----------------------------- Chrome driver ----------------------------- */
const profile = mkdtempSync(join(tmpdir(), "ha-e2e-"));
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=9333", `--user-data-dir=${profile}`, "--window-size=1280,1000", "about:blank"], { stdio: "ignore" });
let ws, seq = 0;
const pending = new Map();
const listeners = [];

async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch("http://127.0.0.1:9333/json/list")).json();
      const page = list.find((t) => t.type === "page");
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        await new Promise((res, rej) => ((ws.onopen = res), (ws.onerror = rej)));
        ws.onmessage = (e) => {
          const msg = JSON.parse(e.data);
          if (msg.id && pending.has(msg.id)) {
            pending.get(msg.id)(msg);
            pending.delete(msg.id);
          } else if (msg.method) listeners.forEach((l) => l(msg));
        };
        await send("Page.enable");
        await send("Runtime.enable");
        return;
      }
    } catch {}
    await sleep(200);
  }
  throw new Error("Chrome did not start");
}
function send(method, params = {}) {
  const id = ++seq;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((res, rej) => pending.set(id, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result))));
}
async function evaluate(expr) {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "evaluate failed");
  return r.result.value;
}
async function goto(path) {
  const loaded = new Promise((res) => listeners.push(function l(m) { if (m.method === "Page.loadEventFired") { listeners.splice(listeners.indexOf(l), 1); res(); } }));
  await send("Page.navigate", { url: BASE + path });
  await loaded;
  await sleep(600); // hydration
}
async function waitFor(expr, label, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await evaluate(`(()=>{try{return !!(${expr})}catch{return false}})()`)) return true;
    await sleep(250);
  }
  throw new Error(`timed out waiting for ${label}`);
}
const hasText = (t) => `document.body.innerText.includes(${JSON.stringify(t)})`;
const byLabel = (label) =>
  `(()=>{const l=[...document.querySelectorAll("label")].find(x=>x.textContent.replace(/\\s*\\*$|\\s*\\(optional\\)$/,"").trim().startsWith(${JSON.stringify(label)})&&x.htmlFor);return l&&document.getElementById(l.htmlFor)})()`;
async function type(label, text) {
  await waitFor(byLabel(label), `field "${label}"`);
  await evaluate(`${byLabel(label)}.focus()`);
  await evaluate(`(()=>{const el=${byLabel(label)};el.select&&el.select()})()`);
  await send("Input.insertText", { text });
}
async function choose(label, value) {
  await waitFor(byLabel(label), `select "${label}"`);
  await evaluate(`(()=>{const el=${byLabel(label)};const set=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,"value").set;set.call(el,${JSON.stringify(value)});el.dispatchEvent(new Event("change",{bubbles:true}))})()`);
}
async function click(text, selector = "button") {
  await waitFor(`[...document.querySelectorAll(${JSON.stringify(selector)})].find(b=>b.textContent.trim().includes(${JSON.stringify(text)})&&!b.disabled)`, `"${text}"`);
  await evaluate(`[...document.querySelectorAll(${JSON.stringify(selector)})].find(b=>b.textContent.trim().includes(${JSON.stringify(text)})&&!b.disabled).click()`);
}
async function setFile(selector, path) {
  const { root } = await send("DOM.getDocument");
  const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector });
  await send("DOM.setFileInputFiles", { nodeId, files: [path] });
}

/* --------------------------------- Tests --------------------------------- */
const cleanup = { users: [], email: `e2e-${stamp}@example.com` };
const png = join(profile, "reference.png");
writeFileSync(png, Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64"));

async function step(name, fn) {
  try {
    await fn();
  } catch (e) {
    check(name, false, e.message);
  }
}

try {
  await connect();

  await step("proxy guards /account", async () => {
    const r = await fetch(`${BASE}/account`, { redirect: "manual" });
    check("signed-out /account redirects to sign in", r.status >= 300 && r.status < 400 && (r.headers.get("location") ?? "").includes("/login?next=%2Faccount"), `${r.status} ${r.headers.get("location")}`);
  });

  await step("home renders", async () => {
    await goto("/");
    // Expectation follows the live catalogue: featured works when any are published, else the empty-state message.
    const { data: featured } = await admin.from("artworks").select("title").eq("is_published", true).eq("is_featured", true).limit(1);
    if (featured?.length) check("homepage shows a featured artwork", await evaluate(hasText(featured[0].title)), featured[0].title);
    else check("homepage loads with empty catalogue message", await evaluate(hasText("New work is being added")));
  });

  await step("contact form", async () => {
    await goto("/contact");
    await type("Name", `${tag} Contact`);
    await type("Phone / WhatsApp", "08031234567");
    await type("Message", "Hello, this is an automated test of the contact form.");
    await click("Send message");
    await waitFor(hasText("Message sent"), "contact confirmation");
    const { data } = await admin.from("enquiries").select("id, topic").eq("full_name", `${tag} Contact`);
    check("contact form saves an enquiry", data?.length === 1);
  });

  await step("lesson form", async () => {
    await goto("/lessons");
    await type("Student's full name", `${tag} Student`);
    await choose("Age group", "child");
    await type("Parent or guardian's name", "Test Guardian");
    await type("Phone / WhatsApp", "08031234567");
    await choose("What would you like to learn?", "Drawing");
    await click("Register");
    await waitFor(hasText("You're registered"), "lesson confirmation");
    const { data } = await admin.from("lesson_registrations").select("age_group, guardian_name").eq("student_name", `${tag} Student`);
    check("lesson form saves a registration with guardian", data?.length === 1 && data[0].guardian_name === "Test Guardian");
  });

  await step("commission form", async () => {
    await goto("/commission?type=painting");
    await click("Continue");
    await type("Describe your idea", "A large portrait of my grandmother for her 80th birthday celebration.");
    await setFile('input[type="file"]', png);
    await waitFor(`document.querySelector('img[alt="Reference 1"]')`, "photo preview");
    await click("Continue");
    await choose("Budget", "Not sure yet");
    await click("Continue");
    await type("Full name", `${tag} Commission`);
    await type("Phone / WhatsApp", "08031234567");
    await click("Continue");
    await click("Send request");
    await waitFor(hasText("Request received"), "commission confirmation", 40000);
    const ref = await evaluate(`(document.body.innerText.match(/CM-\\d{6}/)||[])[0]`);
    const { data } = await admin.from("commissions").select("id, reference, commission_images(storage_path)").eq("full_name", `${tag} Commission`).single();
    check("commission saved with reference shown to customer", !!data && data.reference === ref, ref);
    check("reference photo uploaded and linked", data?.commission_images?.length === 1);
    if (data?.commission_images?.[0]) {
      const dl = await admin.storage.from("commission-references").download(data.commission_images[0].storage_path);
      check("photo is in private storage", !dl.error && dl.data.size > 0);
    }
  });

  await step("sign in and account", async () => {
    const password = `E2e-${stamp}-pw!`;
    const { data, error } = await admin.auth.admin.createUser({ email: cleanup.email, password, email_confirm: true, user_metadata: { full_name: "Ada Tester" } });
    if (error) throw error;
    cleanup.users.push(data.user.id);
    await goto("/login");
    await type("Email", cleanup.email);
    await type("Password", password);
    await click("Sign in");
    await waitFor(`location.pathname === "/account" && ${hasText("Welcome, Ada")}`, "account overview");
    check("sign in lands on account overview", true);
    await type("Phone / WhatsApp", "08055555555");
    await click("Save details");
    await waitFor(hasText("Your details have been saved."), "profile saved");
    const { data: p } = await admin.from("profiles").select("phone").eq("id", data.user.id).single();
    check("profile update saved", p?.phone === "08055555555");
    await goto("/account/orders");
    await waitFor(hasText("No orders yet"), "orders empty state");
    check("orders page shows empty state", true);
    await goto("/account/settings");
    await click("Sign out", "form button");
    await waitFor(`location.pathname === "/"`, "redirect home after sign out");
    await goto("/account");
    check("after sign out, /account sends you to sign in", await evaluate(`location.pathname === "/login"`));
  });

  await step("newsletter", async () => {
    await goto("/");
    await waitFor(`document.querySelector('input[placeholder="Your email address"]')`, "newsletter field");
    await evaluate(`document.querySelector('input[placeholder="Your email address"]').focus()`);
    await send("Input.insertText", { text: `news-${stamp}@example.com` });
    await click("Subscribe");
    try {
      await waitFor(hasText("You're on the list"), "newsletter confirmation");
    } catch (e) {
      const shown = await evaluate(`[...document.querySelectorAll('[role=alert]')].map(a=>a.textContent).join(" | ") + " / button: " + [...document.querySelectorAll("button")].find(b=>/Subscribe|Joining/.test(b.textContent))?.textContent`);
      throw new Error(`${e.message}; page shows: ${shown}`);
    }
    const { data } = await admin.from("newsletter_subscribers").select("id").eq("email", `news-${stamp}@example.com`);
    check("newsletter saves the subscriber", data?.length === 1);
  });
} catch (e) {
  check("unexpected error", false, e.message);
} finally {
  const { data: coms } = await admin.from("commissions").select("id").like("full_name", `${tag}%`);
  for (const c of coms ?? []) {
    const { data: objs } = await admin.storage.from("commission-references").list(c.id);
    if (objs?.length) await admin.storage.from("commission-references").remove(objs.map((o) => `${c.id}/${o.name}`));
  }
  await admin.from("commissions").delete().like("full_name", `${tag}%`);
  await admin.from("enquiries").delete().like("full_name", `${tag}%`);
  await admin.from("lesson_registrations").delete().like("student_name", `${tag}%`);
  await admin.from("newsletter_subscribers").delete().eq("email", `news-${stamp}@example.com`);
  await admin.from("rate_limit_hits").delete().gte("hit_at", new Date(stamp - 60000).toISOString());
  for (const id of cleanup.users) await admin.auth.admin.deleteUser(id);
  try { ws?.close(); } catch {}
  chrome.kill();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
  console.log(`\n${pass} passed, ${fail} failed. Test data removed.`);
  process.exit(fail ? 1 : 0);
}
