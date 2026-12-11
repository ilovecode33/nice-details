#!/usr/bin/env bun
/**
 * Local upload page + server for the static cat gallery.
 *
 * Why local: the browser must never hold the R2 credentials, and HEIC
 * decoding / EXIF stripping need the same sharp pipeline as
 * upload-to-r2.mjs. So this tiny Bun server (bound to 127.0.0.1) serves a
 * drag-and-drop page, saves the dropped files into a staging folder, and
 * then runs upload-to-r2.mjs on that folder — one job at a time, with the
 * script's log streamed back to the page. Files accumulate in staging, so
 * every run republishes the whole gallery and content-hash keys make
 * re-runs cheap (already-uploaded variants are skipped).
 *
 * Usage (from apps/cat-gallery, with .env filled in):
 *   bun scripts/upload-server.mjs            # http://127.0.0.1:8788
 * Env: HOST (default 127.0.0.1), PORT (default 8788),
 *      CAT_UPLOAD_DIR (staging folder, default ./.uploads).
 */
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const host = process.env.HOST ?? "127.0.0.1";
const port = Number(process.env.PORT ?? "8788");
const stagingDir = resolve(appDir, process.env.CAT_UPLOAD_DIR ?? join(".uploads"));

const ALLOWED_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".avif",
  ".gif",
  ".heic",
  ".heif",
  ".mov",
  ".mp4",
]);

/** Reject absolute paths and `..` segments so a crafted name cannot escape staging. */
function safeRelative(path) {
  const parts = path.split(/[\\/]+/).filter((p) => p !== "" && p !== ".");
  if (parts.length === 0 || parts.some((p) => p === "..")) return null;
  return parts.join(sep);
}

let currentJob = null;
let lastJob = null;
let jobCounter = 0;

function startJob(title) {
  const job = {
    id: String(++jobCounter),
    state: "running",
    exitCode: null,
    log: [],
    fileCount: 0,
    startedAt: new Date().toISOString(),
  };
  currentJob = job;
  lastJob = job;
  const append = (chunk) => {
    for (const line of chunk.toString().split("\n")) {
      if (line !== "") job.log.push(line);
    }
    if (job.log.length > 500) job.log.splice(0, job.log.length - 500);
  };
  const child = spawn("bun", ["scripts/upload-to-r2.mjs", stagingDir, "--title", title ?? ""], {
    cwd: appDir,
    env: process.env,
  });
  child.stdout.on("data", append);
  child.stderr.on("data", append);
  child.on("close", (code) => {
    job.state = "done";
    job.exitCode = code;
    job.finishedAt = new Date().toISOString();
    append(`upload-to-r2.mjs exited with code ${code}`);
    currentJob = null;
  });
  child.on("error", (error) => {
    job.state = "done";
    job.exitCode = 1;
    append(`failed to start upload script: ${error.message}`);
    currentJob = null;
  });
  return job;
}

async function handleUpload(request) {
  if (currentJob) return Response.json({ error: "job already running" }, { status: 409 });
  const form = await request.formData();
  const files = form.getAll("files").filter((f) => f instanceof File);
  const paths = form.getAll("paths").map(String);
  const title = String(form.get("title") ?? "");
  let saved = 0;
  const rejected = [];
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const rel = safeRelative(paths[i] || file.name);
    if (!rel || !ALLOWED_EXTENSIONS.has(extname(rel).toLowerCase())) {
      rejected.push(paths[i] || file.name);
      continue;
    }
    const target = join(stagingDir, rel);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, Buffer.from(await file.arrayBuffer()));
    saved++;
  }
  const job = startJob(title);
  job.fileCount = saved;
  return Response.json({ jobId: job.id, saved, rejected });
}

const PAGE = `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8">
<title>小貓畫廊上傳（本地）</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 2rem auto; max-width: 44rem; padding: 0 1rem; }
  #drop { border: 2px dashed #888; border-radius: 12px; padding: 3rem 1rem; text-align: center; }
  #drop.over { border-color: #000; background: #f0f0f0; }
  #log { background: #111; color: #eee; padding: 1rem; border-radius: 8px; height: 18rem; overflow: auto; white-space: pre-wrap; font-size: 0.85rem; }
  button { font-size: 1rem; padding: 0.6rem 1.2rem; margin: 0.4rem 0.2rem; }
  progress { width: 100%; }
</style>
</head>
<body>
<h1>小貓畫廊上傳</h1>
<p>拖入照片或資料夾（相機、手機、Photos 匯出的都可以），送出後由本機腳本壓縮、去 EXIF 並上傳到 R2。畫面關掉不影響處理；金鑰只在本機。</p>
<div id="drop">
  <p>把檔案或資料夾拖到這裡，或</p>
  <button id="pickFiles" type="button">選擇檔案</button>
  <button id="pickDir" type="button">選擇資料夾</button>
  <div><input type="file" id="fileInput" multiple hidden><input type="file" id="dirInput" webkitdirectory multiple hidden></div>
  <p id="count">尚未選擇檔案</p>
</div>
<p>相簿標題 <input id="title" value="桂圓" size="20"></p>
<p>
  <button id="upload" type="button" disabled>上傳並發布</button>
  <button id="reprocess" type="button">不加新檔，重新發布暫存區</button>
</p>
<progress id="bar" value="0" max="100" hidden></progress>
<pre id="log"></pre>
<script>
  var chosen = [];
  var drop = document.getElementById("drop");
  var count = document.getElementById("count");
  var uploadBtn = document.getElementById("upload");
  var logEl = document.getElementById("log");
  function setChosen(files) {
    chosen = Array.prototype.slice.call(files);
    count.textContent = chosen.length ? ("已選擇 " + chosen.length + " 個檔案") : "尚未選擇檔案";
    uploadBtn.disabled = chosen.length === 0;
  }
  function walkEntry(entry, out) {
    return new Promise(function (resolve) {
      if (entry.isFile) {
        entry.file(function (f) { f._rel = entry.fullPath.replace(/^\\//, ""); out.push(f); resolve(); });
      } else if (entry.isDirectory) {
        var reader = entry.createReader(); var parts = [];
        (function read() {
          reader.readEntries(function (es) {
            if (!es.length) Promise.all(parts.map(function (e) { return walkEntry(e, out); })).then(resolve);
            else { parts = parts.concat(es); read(); }
          });
        })();
      } else resolve();
    });
  }
  drop.addEventListener("dragover", function (e) { e.preventDefault(); drop.classList.add("over"); });
  drop.addEventListener("dragleave", function () { drop.classList.remove("over"); });
  drop.addEventListener("drop", function (e) {
    e.preventDefault(); drop.classList.remove("over");
    var items = Array.prototype.slice.call(e.dataTransfer.items || []);
    var entries = items.filter(function (i) { return i.webkitGetAsEntry && i.webkitGetAsEntry(); }).map(function (i) { return i.webkitGetAsEntry(); });
    if (entries.length) {
      var out = [];
      Promise.all(entries.map(function (en) { return walkEntry(en, out); })).then(function () { setChosen(out); });
    } else {
      setChosen(e.dataTransfer.files);
    }
  });
  document.getElementById("pickFiles").onclick = function () { document.getElementById("fileInput").click(); };
  document.getElementById("pickDir").onclick = function () { document.getElementById("dirInput").click(); };
  document.getElementById("fileInput").onchange = function (e) { setChosen(e.target.files); };
  document.getElementById("dirInput").onchange = function (e) {
    var files = Array.prototype.slice.call(e.target.files);
    files.forEach(function (f) { f._rel = f.webkitRelativePath || f.name; });
    setChosen(files);
  };
  function poll(jobId) {
    fetch("/api/jobs/" + jobId).then(function (r) { return r.json(); }).then(function (j) {
      logEl.textContent = j.log.join("\\n");
      logEl.scrollTop = logEl.scrollHeight;
      if (j.state === "running") setTimeout(function () { poll(jobId); }, 1000);
      else logEl.textContent += "\\n[完成 exit=" + j.exitCode + "]";
    });
  }
  uploadBtn.onclick = function () {
    var fd = new FormData();
    chosen.forEach(function (f) { fd.append("files", f); fd.append("paths", f._rel || f.webkitRelativePath || f.name); });
    fd.append("title", document.getElementById("title").value);
    var bar = document.getElementById("bar"); bar.hidden = false; bar.value = 0;
    var xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/upload");
    xhr.upload.onprogress = function (e) { if (e.lengthComputable) bar.value = (e.loaded / e.total) * 100; };
    xhr.onload = function () {
      var res = JSON.parse(xhr.responseText);
      if (res.error) { logEl.textContent = res.error; return; }
      logEl.textContent = "已存入暫存區 " + res.saved + " 個檔案，開始上傳...\\n";
      poll(res.jobId);
    };
    xhr.onerror = function () { logEl.textContent = "連線失敗，請確認 server 還在運行。"; };
    xhr.send(fd);
  };
  document.getElementById("reprocess").onclick = function () {
    fetch("/api/process", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: document.getElementById("title").value }) })
      .then(function (r) { return r.json(); }).then(function (res) {
        if (res.error) { logEl.textContent = res.error; return; }
        logEl.textContent = "開始重新發布...\\n";
        poll(res.jobId);
      });
  };
  fetch("/api/health").then(function (r) { return r.json(); }).then(function (h) {
    count.textContent += " · 暫存區 " + h.stagingDir + (h.envReady ? "" : " · ⚠ .env 尚未設定，上傳會失敗");
  });
</script>
</body>
</html>`;

Bun.serve({
  hostname: host,
  port,
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/" && request.method === "GET") {
      return new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8" } });
    }
    if (url.pathname === "/api/health" && request.method === "GET") {
      return Response.json({
        stagingDir,
        envReady: Boolean(process.env.R2_PUBLIC_BASE_URL),
        running: Boolean(currentJob),
        home: homedir(),
      });
    }
    if (url.pathname === "/api/upload" && request.method === "POST") {
      return handleUpload(request);
    }
    if (url.pathname === "/api/process" && request.method === "POST") {
      if (currentJob) return Response.json({ error: "job already running" }, { status: 409 });
      const body = await request.json().catch(() => ({}));
      return Response.json({ jobId: startJob(String(body.title ?? "")).id });
    }
    const jobMatch = url.pathname.match(/^\/api\/jobs\/(\d+)$/);
    if (jobMatch && request.method === "GET") {
      const job = [currentJob, lastJob].find((j) => j && j.id === jobMatch[1]);
      if (job) return Response.json(job);
      return Response.json({
        state: "done",
        exitCode: null,
        log: ["job finished or server restarted"],
      });
    }
    return Response.json({ error: "not found" }, { status: 404 });
  },
});

console.log(`cat-gallery upload page: http://${host}:${port}/`);
console.log(`staging dir: ${stagingDir}`);
if (!process.env.R2_PUBLIC_BASE_URL) {
  console.log(
    "warning: .env not loaded (R2_PUBLIC_BASE_URL missing); uploads will fail until you fill .env",
  );
}
