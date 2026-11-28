/* Full-length test player. Papers live in full.js. */
function stopFlowMedia(){
  if(S.test && S.test.deck){
    S.test.deck.on = false;
    if(S.test.deck.el){ try{ S.test.deck.el.pause(); }catch(e){} }
  }
  if(window.speechSynthesis) window.speechSynthesis.cancel();
  if(S.hearTimer){ clearTimeout(S.hearTimer); S.hearTimer = null; }
  if(S.recTick){ clearInterval(S.recTick); S.recTick = null; }
  if(S.rec){ try{ S.rec.stop(); }catch(e){} S.rec = null; S.recKey = null; }
}
function flowKey(){ return S.test.pi + ":" + S.test.ii; }
function currentItem(){ return S.test.mock.parts[S.test.pi].items[S.test.ii]; }
function captureFlow(){
  document.querySelectorAll("[data-write]").forEach(el => { S.test.essay[el.dataset.write] = el.value; });
}
function normAns(s){ return String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim(); }
function typeOk(answers, given){
  const g = normAns(given);
  if(!g) return false;
  const tight = g.replace(/\s/g, "");
  return (answers || []).some(a => { const n = normAns(a); return n === g || n.replace(/\s/g, "") === tight; });
}
function looseOk(answers, given){
  if(typeOk(answers, given)) return true;
  const g = normAns(given);
  if(g.length < 3) return false;
  return (answers || []).some(a => {
    const n = normAns(a);
    return n.includes(g) && g.length >= Math.min(8, n.length);
  });
}
function setFrac(want, got){
  const W = new Set(want || []), G = new Set(got || []);
  if(!W.size) return 0;
  let hit = 0, extra = 0;
  W.forEach(i => { if(G.has(i)) hit++; });
  G.forEach(i => { if(!W.has(i)) extra++; });
  return Math.max(0, (hit - extra) / W.size);
}
function sharedPassage(part, ii){
  const item = part.items[ii];
  const asObj = p => !p ? null : (typeof p === "string" ? { title: "", paras: [p] } : p);
  if(item.passage) return asObj(item.passage);
  if(!item.group) return null;
  for(let i = ii; i >= 0; i--){
    if(part.items[i].group !== item.group) break;
    if(part.items[i].passage) return asObj(part.items[i].passage);
  }
  return null;
}
function chartSVG(c){
  const w = 460, h = 250, pad = 36, max = Math.max.apply(null, c.values.concat([1]));
  const label = esc(c.title || "");
  if(c.type === "pie"){
    const sum = c.values.reduce((a, b) => a + b, 0) || 1;
    let angle = -Math.PI / 2;
    const colors = ["#4c1d78", "#c6a15a", "#1a4d3e", "#8d6ab3", "#241244"];
    const slices = c.values.map((v, i) => {
      const next = angle + (v / sum) * Math.PI * 2;
      const large = next - angle > Math.PI ? 1 : 0;
      const x1 = 160 + Math.cos(angle) * 70, y1 = 120 + Math.sin(angle) * 70;
      const x2 = 160 + Math.cos(next) * 70, y2 = 120 + Math.sin(next) * 70;
      const d = `M160 120 L${x1} ${y1} A70 70 0 ${large} 1 ${x2} ${y2} Z`;
      angle = next;
      return `<path d="${d}" fill="${colors[i % colors.length]}"/>`;
    }).join("");
    const legend = c.labels.map((lb, i) => `<text x="270" y="${46 + i * 22}" font-size="12" fill="#241244">${esc(lb)} · ${c.values[i]}</text>`).join("");
    return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}"><text x="20" y="22" font-size="14" font-weight="700" fill="#241244">${label}</text>${slices}${legend}</svg>`;
  }
  const inner = w - pad * 2;
  const gap = inner / c.values.length;
  const marks = c.values.map((v, i) => {
    const bh = (h - 70) * (v / max);
    const x = pad + i * gap + 8;
    const y = h - 36 - bh;
    const bw = Math.max(8, gap - 16);
    if(c.type === "line"){
      return "";
    }
    return `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" rx="4" fill="#4c1d78"/><text x="${x + bw / 2}" y="${y - 4}" text-anchor="middle" font-size="11" fill="#241244">${v}</text><text x="${x + bw / 2}" y="${h - 16}" text-anchor="middle" font-size="11" fill="#241244">${esc(c.labels[i])}</text>`;
  }).join("");
  let line = "";
  if(c.type === "line"){
    const pts = c.values.map((v, i) => {
      const x = pad + i * gap + gap / 2;
      const y = h - 36 - (h - 70) * (v / max);
      return [x, y, v, c.labels[i]];
    });
    line = `<polyline fill="none" stroke="#4c1d78" stroke-width="3" points="${pts.map(p => p[0] + "," + p[1]).join(" ")}"/>` + pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#c6a15a"/><text x="${p[0]}" y="${p[1] - 8}" text-anchor="middle" font-size="11" fill="#241244">${p[2]}</text><text x="${p[0]}" y="${h - 16}" text-anchor="middle" font-size="11" fill="#241244">${esc(p[3])}</text>`).join("");
  }
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}"><text x="${w / 2}" y="20" text-anchor="middle" font-size="14" font-weight="700" fill="#241244">${label}</text>${marks}${line}</svg>`;
}
function waitsForAudio(item){
  return !!(item.audio && (item.kind === "listen-single" || item.kind === "listen-multi" || item.kind === "listen-type" || item.kind === "listen-speak" || item.kind === "listen-write"));
}
function clock(s){
  s = Math.max(0, Math.round(s || 0));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function speechSeconds(text){
  const w = (String(text || "").trim().match(/\S+/g) || []).length;
  return Math.max(8, Math.round(w / 2.2));
}
function mediaUrl(item){
  const u = item && item.audioUrl;
  if(typeof u !== "string" || !u) return "";
  if(u.indexOf("data:audio/") === 0 || /^https?:\/\//i.test(u)) return u;
  return "";
}
function ensureDeck(item){
  const T = S.test, key = flowKey();
  if(!T.deck || T.deck.key !== key){
    const file = mediaUrl(item);
    if(file){
      T.deck = { key, clips: [], total: item.audioSeconds || 30, t: 0, on: false, vol: 1, utt: null, file, el: null };
    } else {
      const clips = (item.sections || []).map(s => ({ audio: s.audio || "", dur: speechSeconds(s.audio) }));
      let at = 0;
      clips.forEach(c => { c.start = at; at += c.dur; });
      T.deck = { key, clips, total: at || 1, t: 0, on: false, vol: 1, utt: null, file: "", el: null };
    }
  }
  return T.deck;
}
function playFile(deck, fromTime){
  if(!deck.el){
    const el = new Audio(deck.file);
    deck.el = el;
    el.preload = "metadata";
    el.addEventListener("loadedmetadata", () => {
      if(!S.test || S.test.deck !== deck || !isFinite(el.duration)) return;
      deck.total = Math.max(1, Math.round(el.duration));
      const seek = document.querySelector("[data-audioseek]");
      if(seek) seek.max = String(deck.total);
      paintDeck();
    });
    el.addEventListener("ended", () => {
      if(!S.test || S.test.deck !== deck) return;
      deck.on = false;
      deck.t = deck.total || deck.t;
      paintDeck();
    });
  }
  const start = () => {
    const at = Math.max(0, fromTime == null ? deck.t : fromTime);
    try{ if(isFinite(deck.el.duration)) deck.el.currentTime = Math.min(at, Math.max(0, deck.el.duration - 0.05)); else deck.el.currentTime = at; }catch(e){}
    deck.el.volume = deck.vol == null ? 1 : deck.vol;
    deck.on = true;
    paintDeck();
    const played = deck.el.play();
    if(played && played.catch) played.catch(() => { if(S.test && S.test.deck === deck){ deck.on = false; paintDeck(); } });
  };
  if(deck.el.readyState >= 1) start();
  else deck.el.addEventListener("loadedmetadata", start, { once: true });
}
function deckSentences(deck){
  const out = [];
  (deck.clips || []).forEach(c => String(c.audio).split(/(?<=[.?!])\s+/).filter(Boolean).forEach(s => out.push(s)));
  return out;
}
function paintDeck(){
  const deck = S.test && S.test.deck;
  if(!deck) return;
  const time = document.getElementById("atime");
  const seek = document.querySelector("[data-audioseek]");
  const btn = document.querySelector("[data-audioplay]");
  const vol = document.querySelector("[data-audiovol]");
  if(time) time.textContent = clock(deck.t) + " / " + clock(deck.total);
  if(seek && document.activeElement !== seek) seek.value = Math.round(Math.min(deck.total, deck.t));
  if(btn){
    btn.textContent = deck.on ? "II" : "▶";
    btn.setAttribute("aria-label", deck.on ? "Pause" : "Play");
  }
  if(vol){
    vol.textContent = deck.vol === 0 ? "Mute" : deck.vol < 1 ? "Low" : "Vol";
    vol.setAttribute("aria-label", deck.vol === 0 ? "Unmute" : "Volume");
  }
}
function playDeck(fromTime){
  const item = currentItem();
  if(!item || item.kind !== "listen-paper" || !S.test) return;
  const deck = ensureDeck(item);
  if(deck.file){ playFile(deck, fromTime); return; }
  deck.on = false;
  if(window.speechSynthesis) window.speechSynthesis.cancel();
  deck.t = Math.max(0, Math.min(deck.total, fromTime == null ? deck.t : fromTime));
  if(deck.t >= deck.total - 0.2) deck.t = 0;
  deck.on = true;
  const sentences = deckSentences(deck);
  const ratio = deck.total ? deck.t / deck.total : 0;
  const si = sentences.length ? Math.min(sentences.length - 1, Math.floor(ratio * sentences.length)) : 0;
  const text = sentences.slice(si).join(" ");
  paintDeck();
  if(!window.speechSynthesis || !text){ deck.on = false; paintDeck(); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.92;
  u.volume = deck.vol;
  deck.utt = u;
  u.onend = () => {
    if(!S.test || S.test.deck !== deck || deck.utt !== u || !deck.on) return;
    deck.t = deck.total;
    deck.on = false;
    paintDeck();
  };
  u.onerror = () => {
    if(!S.test || S.test.deck !== deck || deck.utt !== u || !deck.on) return;
    deck.on = false;
    paintDeck();
  };
  window.speechSynthesis.speak(u);
}
function toggleDeck(){
  const item = currentItem();
  if(!item || item.kind !== "listen-paper") return;
  const deck = ensureDeck(item);
  if(deck.file){
    if(deck.on){ deck.on = false; if(deck.el) deck.el.pause(); paintDeck(); return; }
    playFile(deck, deck.t >= deck.total ? 0 : deck.t);
    return;
  }
  if(deck.on){
    deck.on = false;
    if(window.speechSynthesis && typeof window.speechSynthesis.pause === "function") window.speechSynthesis.pause();
    else if(window.speechSynthesis) window.speechSynthesis.cancel();
    paintDeck();
    return;
  }
  if(window.speechSynthesis && window.speechSynthesis.paused){
    window.speechSynthesis.resume();
    deck.on = true;
    paintDeck();
    return;
  }
  playDeck(deck.t >= deck.total ? 0 : deck.t);
}
function cycleVolume(){
  const item = currentItem();
  if(!item || item.kind !== "listen-paper") return;
  const deck = ensureDeck(item);
  deck.vol = deck.vol === 1 ? 0.45 : deck.vol > 0 ? 0 : 1;
  if(deck.el) deck.el.volume = deck.vol;
  if(deck.on && !deck.file) playDeck(deck.t);
  else paintDeck();
}
function playItemAudio(item, key){
  const T = S.test;
  if(!item.audio || T.played[key]) return;
  T.played[key] = true;
  const finish = () => {
    if(!S.test || S.test.heard[key]) return;
    S.test.heard[key] = true;
    const itemNow = currentItem();
    if(itemNow && itemNow.seconds && S.test.remain && S.test.remain[key] && S.test.remain[key].left == null){
      S.test.remain[key].left = itemNow.seconds;
      S.test.itemLeft = itemNow.seconds;
      render();
    } else {
      const box = document.getElementById("after-audio");
      if(box) box.hidden = false;
    }
    if(itemNow && itemNow.kind === "listen-speak") maybeRecord(key);
  };
  if(S.hearTimer) clearTimeout(S.hearTimer);
  S.hearTimer = setTimeout(finish, Math.min(22000, Math.max(3500, item.audio.length * 60)));
  if(!window.speechSynthesis){ finish(); return; }
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(item.audio);
  u.rate = 0.95;
  u.onend = finish;
  u.onerror = finish;
  window.speechSynthesis.speak(u);
}
function ensureRemain(){
  const T = S.test, item = currentItem(), key = flowKey();
  if(!T.remain) T.remain = {};
  if(T.remain[key] == null){
    if(waitsForAudio(item)) T.remain[key] = { stage: "go", left: null };
    else T.remain[key] = { stage: item.prep ? "prep" : "go", left: item.prep || item.seconds || null };
  }
  T.stage = T.remain[key].stage;
  T.itemLeft = T.remain[key].left;
}
function armItem(){
  const item = currentItem();
  if(!item) return;
  if(item.kind === "listen-paper"){ ensureDeck(item); return; }
  if(S.test.stage !== "go") return;
  playItemAudio(item, flowKey());
  if((item.kind === "speak" || item.kind === "chart-speak") && !item.prep) maybeRecord(flowKey());
}
function startFlowClock(){
  clearInterval(timerInt);
  timerInt = setInterval(flowTick, 1000);
}
function flowTick(){
  const T = S.test;
  if(!T || T.phase !== "taking" || !T.mock || !T.mock.flow) return;
  T.left--;
  if(T.partLeft != null) T.partLeft--;
  const key = flowKey();
  if(T.itemLeft != null){
    T.itemLeft--;
    if(T.remain && T.remain[key]){ T.remain[key].left = T.itemLeft; T.remain[key].stage = T.stage; }
  }
  const el = document.getElementById("timer");
  if(el){ el.textContent = fmt(Math.max(0, T.left)); el.classList.toggle("low", T.left < 300); }
  const pe = document.getElementById("ptimer");
  if(pe) pe.textContent = fmt(Math.max(0, T.partLeft || 0));
  const ie = document.getElementById("itimer");
  if(ie && T.itemLeft != null) ie.textContent = fmt(Math.max(0, T.itemLeft));
  if(T.deck && T.deck.on){
    if(T.deck.el){
      if(!T.deck.el.paused) T.deck.t = T.deck.el.currentTime;
    } else {
      T.deck.t = Math.min(T.deck.total, T.deck.t + 1);
      if(T.deck.t >= T.deck.total){
        T.deck.t = T.deck.total;
        T.deck.on = false;
        if(window.speechSynthesis) window.speechSynthesis.cancel();
      }
    }
    paintDeck();
  }
  if(T.left <= 0){ submitTest(); return; }
  if(T.partLeft <= 0){ nextPart(); return; }
  if(T.itemLeft === 0){
    if(T.stage === "prep"){
      const item = currentItem();
      T.stage = "go";
      T.itemLeft = item.seconds || null;
      T.remain[key] = { stage: "go", left: T.itemLeft };
      render();
      armItem();
      maybeRecord(key);
    } else nextItem();
  }
}
function beginFlow(){
  const T = S.test;
  if(!T || !T.mock || !T.mock.flow) return;
  T.phase = "taking";
  T.pi = 0; T.ii = 0;
  T.partLeft = T.mock.parts[0].minutes * 60;
  T.ans = {}; T.essay = {}; T.multi = {}; T.order = {}; T.spoke = {}; T.heard = {}; T.played = {}; T.remain = {}; T.clips = {}; T.speakAi = {}; T.speakJobs = {}; T.deck = null;
  ensureRemain();
  render();
  armItem();
  startFlowClock();
  window.scrollTo(0, 0);
}
function nextPart(){
  captureFlow();
  stopFlowMedia();
  const T = S.test;
  if(T.pi >= T.mock.parts.length - 1){ submitTest(); return; }
  T.pi++; T.ii = 0;
  T.partLeft = T.mock.parts[T.pi].minutes * 60;
  ensureRemain();
  render();
  armItem();
  window.scrollTo(0, 0);
}
function nextItem(){
  captureFlow();
  stopFlowMedia();
  const T = S.test;
  const part = T.mock.parts[T.pi];
  if(T.ii < part.items.length - 1){
    T.ii++;
    ensureRemain();
    render();
    armItem();
    window.scrollTo(0, 0);
    return;
  }
  nextPart();
}
function prevItem(){
  captureFlow();
  stopFlowMedia();
  const T = S.test;
  if(T.ii <= 0) return;
  T.ii--;
  ensureRemain();
  render();
  armItem();
}
function jumpItem(ii){
  captureFlow();
  stopFlowMedia();
  const T = S.test;
  const part = T.mock.parts[T.pi];
  if(ii < 0 || ii >= part.items.length) return;
  T.ii = ii;
  ensureRemain();
  render();
  armItem();
}
function replayAudio(){
  const item = currentItem(), key = flowKey();
  S.test.played[key] = false;
  playItemAudio(item, key);
}
function revealText(){
  S.test.heard[flowKey()] = true;
  const box = document.getElementById("after-audio");
  if(box) box.hidden = false;
  const tr = document.getElementById("transcript");
  if(tr) tr.hidden = false;
  document.querySelectorAll(".script").forEach(el => { el.hidden = false; });
}
async function toggleMic(key){
  if(S.rec){ stopFlowMedia(); const el = document.getElementById("recstate"); if(el) el.textContent = "Saved · " + (S.test.spoke[key] || 0) + "s"; return; }
  if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ toast("This browser has no microphone."); return; }
  try{
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const chunks = [];
    rec.ondataavailable = e => { if(e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      if(!S.test) return;
      const blob = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
      if(S.test.clips[key]) URL.revokeObjectURL(S.test.clips[key]);
      S.test.clips[key] = URL.createObjectURL(blob);
      scoreRecording(key, blob);
    };
    rec.start(250);
    S.rec = rec; S.recKey = key;
    S.test.spoke[key] = S.test.spoke[key] || 0;
    S.recTick = setInterval(() => {
      if(!S.test) return;
      S.test.spoke[key] = (S.test.spoke[key] || 0) + 1;
      const el = document.getElementById("recstate");
      if(el) el.textContent = "Recording · " + S.test.spoke[key] + "s";
    }, 1000);
    const el = document.getElementById("recstate");
    if(el) el.textContent = "Recording…";
  }catch(e){ toast("Allow the microphone, then start again."); }
}
function maybeRecord(key){
  if(!S.test || S.rec) return;
  if((S.test.spoke[key] || 0) >= 1) return;
  const item = itemByKey(key);
  if(!item || (item.kind !== "speak" && item.kind !== "chart-speak" && item.kind !== "listen-speak")) return;
  toggleMic(key);
}
function itemByKey(key){
  if(!S.test || !S.test.mock) return null;
  const bits = String(key).split(":");
  const part = S.test.mock.parts[Number(bits[0])];
  return part && part.items[Number(bits[1])];
}
function scoreRecording(key, blob){
  const T = S.test;
  if(!T || !blob || blob.size < 800 || blob.size > 1500000) return;
  const item = itemByKey(key);
  if(!item) return;
  const job = blob.arrayBuffer().then(buf => {
    const bytes = new Uint8Array(buf);
    let binary = "";
    for(let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return fetch("/api/mock", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        action: "speak",
        exam: T.exam,
        task: item.task,
        prompt: String(item.text || item.audio || item.prompt || item.q || "").slice(0, 1200),
        expect: (item.answers || []).slice(0, 4).join(" | "),
        mime: blob.type || "audio/webm",
        audio: btoa(binary)
      })
    });
  }).then(r => r.ok ? r.json() : null).then(data => {
    if(!data || !S.test || typeof data.quality !== "number") return;
    S.test.speakAi[key] = data;
    const el = document.getElementById("recstate");
    if(el && flowKey() === key) el.textContent = "Saved · sent for scoring";
  }).catch(() => null);
  T.speakJobs[key] = job;
}
function moveOrder(key, index, dir){
  const arr = S.test.order[key];
  const j = index + dir;
  if(!arr || j < 0 || j >= arr.length) return;
  const tmp = arr[index]; arr[index] = arr[j]; arr[j] = tmp;
  render();
}
function toggleSet(key, index, cap){
  const arr = S.test.multi[key] || (S.test.multi[key] = []);
  const at = arr.indexOf(index);
  if(at >= 0) arr.splice(at, 1);
  else {
    if(cap && arr.length >= cap) arr.shift();
    arr.push(index);
  }
  const item = S.test && S.test.mock && S.test.mock.flow ? currentItem() : null;
  if(item && item.kind === "read-paper"){
    document.querySelectorAll("[data-mkey]").forEach(inp => {
      if(inp.dataset.mkey !== key) return;
      const on = arr.includes(+inp.dataset.multi);
      inp.checked = on;
      const lab = inp.closest(".opt");
      if(lab) lab.classList.toggle("sel", on);
    });
    return;
  }
  render();
}
function recPanel(key){
  const on = S.recKey === key;
  const n = S.test.spoke[key] || 0;
  const ai = S.test.speakAi && S.test.speakAi[key];
  return `<div class="recbox"><b>Record your answer</b><p class="muted">Press Record and speak. The recording is sent for an AI practice score. Pronunciation is not scored the way an examiner scores it.</p><button class="rec" type="button" data-mic="${key}">${on ? "Stop and save" : "Record"}</button><p id="recstate">${on ? "Recording…" : n ? "Saved · " + n + "s" + (ai ? " · scored" : "") : "Not recorded yet"}</p></div>`;
}
function answerField(key, label, area){
  const val = esc(S.test.essay[key] || "");
  const box = area
    ? `<textarea class="essay answerbar" data-write="${key}" placeholder="Write your answer here">${val}</textarea>`
    : `<input class="answerbar" type="text" data-write="${key}" value="${val}" placeholder="Write your answer here" aria-label="${esc(label)}">`;
  return `<label class="f">${esc(label)}${box}</label>`;
}
function sheetQuestion(item, key, q, i){
  const qk = key + ":q:" + i;
  if(q.options){
    const picked = S.test.ans[qk];
    return `<div class="f"><span>${i + 1}. ${esc(q.prompt)}</span><div class="opts">${q.options.map((o, oi) => `<label class="opt ${picked === oi ? "sel" : ""}"><input type="radio" name="sq${qk}" data-fkey="${qk}" data-oi="${oi}" ${picked === oi ? "checked" : ""}><span>${esc(o)}</span></label>`).join("")}</div></div>`;
  }
  const val = esc(S.test.essay[qk] || "");
  return `<label class="f">${i + 1}. ${esc(q.prompt)}<input class="answerbar" type="text" data-write="${qk}" value="${val}" placeholder="Write your answer" aria-label="Answer ${i + 1}"></label>`;
}
function unitCount(items){
  return (items || []).reduce((m, it) => m + ((it.questions && it.questions.length) || 1), 0);
}
function listenBlank(key, i, n){
  const val = esc(S.test.essay[key + ":q:" + i] || "");
  return `<b class="qno">(${n})</b> <input class="lblank" type="text" data-write="${key}:q:${i}" value="${val}" aria-label="Question ${n}">`;
}
function listenPlayerBar(item){
  const deck = ensureDeck(item);
  const vol = deck.vol === 0 ? "Mute" : deck.vol < 1 ? "Low" : "Vol";
  return `<div class="aplayer" role="group" aria-label="Recording">
    <button type="button" class="aplay" data-audioplay aria-label="${deck.on ? "Pause" : "Play"}">${deck.on ? "II" : "▶"}</button>
    <span class="atime" id="atime">${clock(deck.t)} / ${clock(deck.total)}</span>
    <input class="aseek" type="range" min="0" max="${deck.total}" value="${Math.round(deck.t)}" step="1" data-audioseek aria-label="Recording position">
    <button type="button" class="avol" data-audiovol aria-label="${deck.vol === 0 ? "Unmute" : "Volume"}">${vol}</button>
  </div><p class="muted aplayer-note">Press play. The questions stay on this page while the recording runs.</p>`;
}
function listenSection(sec, key, start){
  let i = start;
  let inner = "";
  if(sec.layout === "form"){
    inner = `<h3>${esc(sec.paperTitle || "")}</h3><div class="lform">` + sec.questions.map(q => {
      const box = listenBlank(key, i, q.n);
      i++;
      return `<div class="lrow"><span>${esc(q.label || q.prompt)}</span><span>${q.before ? esc(q.before) + " " : ""}${box}${q.after ? " " + esc(q.after) : ""}</span></div>`;
    }).join("") + `</div>`;
  } else if(sec.layout === "table"){
    const cells = sec.questions.map(q => {
      const box = listenBlank(key, i, q.n);
      i++;
      return `<td>${esc(q.prompt)} ${box}</td>`;
    });
    let rows = `<tr><th colspan="2">${esc(sec.paperTitle || "")}</th></tr>`;
    for(let r = 0; r < cells.length; r += 2) rows += `<tr>${cells[r]}${cells[r + 1] || "<td></td>"}</tr>`;
    inner = `<table class="ltable"><tbody>${rows}</tbody></table>`;
  } else if(sec.layout === "notes"){
    inner = `<h3>${esc(sec.paperTitle || "NOTES")}</h3>` + sec.questions.map(q => {
      const box = listenBlank(key, i, q.n);
      i++;
      return `<p class="lnote">${esc(q.prompt)} ${box}</p>`;
    }).join("");
  } else {
    inner = sec.questions.map(q => {
      const box = listenBlank(key, i, q.n);
      i++;
      return `<p class="lnote">${esc(q.prompt)} ${box}</p>`;
    }).join("");
  }
  const first = sec.questions[0].n, last = sec.questions[sec.questions.length - 1].n;
  return {
    html: `<section class="lpart"><p class="kicker">Part ${sec.part}: Questions ${first}–${last}</p><p class="linstruct">${esc(sec.instruction || "")}</p>${inner}<p class="script" hidden>${esc(sec.audio || "")}</p></section>`,
    next: i
  };
}
function listenPaperBody(item, key){
  let at = 0;
  const sections = (item.sections || []).map(sec => {
    const built = listenSection(sec, key, at);
    at = built.next;
    return built.html;
  }).join("");
  return listenPlayerBar(item) + sections;
}
function readSlot(key, i, n){
  const val = esc(S.test.essay[key + ":q:" + i] || "");
  return `<span class="rslot"><b>${n}</b><input class="rblank" type="text" data-write="${key}:q:${i}" value="${val}" aria-label="Question ${n}" autocomplete="off"></span>`;
}
function readPaperBody(item, key){
  let qi = 0;
  const pass = `<article class="readpass"><h2>${esc(item.title || "Reading")}</h2>${(item.paras || []).map(p => `<p>${p.id ? `<b class="plabel">${esc(p.id)}</b>` : ""}${esc(p.text)}</p>`).join("")}</article>`;
  const blocks = (item.blocks || []).map(block => {
    const qs = block.questions || [];
    if(!qs.length) return "";
    const head = `<p class="kicker">Questions ${qs[0].n}–${qs[qs.length - 1].n}</p><p class="rinstruct">${esc(block.instruction || "")}</p>`;
    if(block.type === "pick"){
      const picked = S.test.multi[key + ":pick:" + block.id] || [];
      qi += qs.length;
      return `<section class="rblock">${head}<p><b>${esc(block.prompt || "")}</b></p><div class="opts">${block.options.map((o, oi) => `<label class="opt ${picked.includes(oi) ? "sel" : ""}"><input type="checkbox" data-mkey="${key}:pick:${block.id}" data-multi="${oi}" data-cap="${block.limit || qs.length}" ${picked.includes(oi) ? "checked" : ""}><span>${esc(o)}</span></label>`).join("")}</div></section>`;
    }
    if(block.type === "gap"){
      const para = qs.map(q => {
        const i = qi++;
        return `${esc(q.before || "")} ${readSlot(key, i, q.n)} ${esc(q.after || "")}`;
      }).join(" ");
      return `<section class="rblock">${head}${block.lead ? `<h3>${esc(block.lead)}</h3>` : ""}<p class="summarybox">${para}</p></section>`;
    }
    if(block.type === "head"){
      const rows = qs.map(q => {
        const i = qi++;
        const cur = S.test.ans[key + ":q:" + i];
        return `<label class="f"><span>Paragraph ${esc(q.para)}</span><select data-hkey="${key}:q:${i}" aria-label="Heading for paragraph ${esc(q.para)}"><option value="" ${cur == null ? "selected" : ""}>Choose a heading</option>${(q.options || []).map((o, oi) => `<option value="${oi}" ${cur === oi ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
      }).join("");
      return `<section class="rblock">${head}${block.example ? `<p class="muted">Example: ${esc(block.example)}</p>` : ""}<div class="hlist">${(block.headings || []).map(h => `<p>${esc(h)}</p>`).join("")}</div>${rows}</section>`;
    }
    const rows = qs.map(q => {
      const i = qi++;
      const qk = key + ":q:" + i;
      const picked = S.test.ans[qk];
      return `<div class="f"><span><b>${q.n}</b> ${esc(q.prompt)}</span><div class="opts">${(q.options || []).map((o, oi) => `<label class="opt ${picked === oi ? "sel" : ""}"><input type="radio" name="rq${qk}" data-fkey="${qk}" data-oi="${oi}" ${picked === oi ? "checked" : ""}><span>${esc(o)}</span></label>`).join("")}</div></div>`;
    }).join("");
    return `<section class="rblock">${head}${rows}</section>`;
  }).join("");
  return `<div class="readpaper">${pass}<div class="readqs">${blocks}</div></div>`;
}
function writeSplit(item, key){
  const min = item.min || 1;
  const posts = item.posts ? `<div class="posts">${item.posts.map((p, i) => `<div class="post ${i === 0 ? "prof" : ""}"><b>${esc(p.who)}</b>${esc(p.text)}</div>`).join("")}</div>` : "";
  return `<div class="readpaper writepaper"><article class="readpass"><p class="kicker">${esc(item.task)}</p>${item.chart ? chartSVG(item.chart) : ""}${posts}<h2>${esc(item.prompt || item.audio || "")}</h2><p class="muted">${esc(item.hint || "The task stays on this side. Write on the right.")}</p></article><div class="readqs"><p class="kicker">Your answer</p><p class="rinstruct">${item.max ? "Write " + min + "–" + item.max + " words." : "Write at least " + min + " words."}</p>${answerField(key, "Write your answer here", true)}<div class="wc"><span data-wc="${key}">${words(S.test.essay[key])} words</span></div></div></div>`;
}
function flowIntro(){
  const T = S.test, m = T.mock, e = EXAMS[T.exam];
  const total = m.parts.reduce((n, p) => n + unitCount(p.items), 0);
  return `<div class="troom"><div class="tbar"><div class="wrap"><div class="logo">${LOGO}<span>${esc(m.title)}</span></div><button class="btn ghost sm" type="button" data-navleave="${T.exam}">Leave</button></div></div>
    <div class="flow"><span class="kicker">${esc(e.official)}</span><h1>${esc(m.title)}</h1>
      <p>${esc(m.note || "")}</p>
      <div class="flowcard"><b>${m.minutes} minutes · ${total} questions</b>
        <div class="seclist" style="margin-top:12px">${m.parts.map(p => `<div><b>${esc(p.label)}</b><span>${unitCount(p.items)} questions · ${p.minutes} min</span></div>`).join("")}</div>
      </div>
      <p class="muted">Listening is spoken by this device. Speaking tasks use your microphone. A result on this desk is a practice estimate, not an official score.</p>
      <button class="btn" type="button" data-beginflow>Begin the full test</button>
    </div></div>`;
}
function optionList(item, key){
  const multi = item.kind === "multi" || item.kind === "listen-multi" || item.kind === "pick2";
  const picked = multi ? (S.test.multi[key] || []) : null;
  return `<div class="opts">${item.options.map((o, oi) => {
    const on = multi ? picked.includes(oi) : S.test.ans[key] === oi;
    const attr = multi ? `data-multi="${oi}" data-mkey="${key}"${item.kind === "pick2" ? " data-cap=\"2\"" : ""}` : `data-fkey="${key}" data-oi="${oi}"`;
    return `<label class="opt ${on ? "sel" : ""}"><input type="${multi ? "checkbox" : "radio"}" name="q${key}" ${attr} ${on ? "checked" : ""}><span>${esc(o)}</span></label>`;
  }).join("")}</div>`;
}
function blankHTML(item, key, typed){
  let n = 0;
  return `<p class="blankline">${item.chunks.map(ch => {
    if(ch != null) return esc(ch);
    const i = n++;
    if(typed){
      const val = esc(S.test.essay[key + ":b:" + i] || "");
      return `<input class="gapbox" type="text" data-write="${key}:b:${i}" value="${val}" aria-label="Blank ${i + 1}" placeholder="Type">`;
    }
    const choices = item.choices[i];
    const cur = S.test.ans[key + ":b:" + i];
    return `<select data-bkey="${key}" data-bi="${i}" aria-label="Blank ${i + 1}"><option value="" ${cur == null ? "selected" : ""}>Choose</option>${choices.map((c, ci) => `<option value="${ci}" ${cur === ci ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>`;
  }).join("")}</p>`;
}
function flowRoom(){
  const T = S.test;
  if(T.phase === "eval") return `<div class="troom"><div class="evaluating"><div class="spin"></div><h2>Marking your ${EXAMS[T.exam].name} mock</h2><p class="muted">Checking the answer boxes, the recordings, and what you wrote…</p></div></div>`;
  if(T.phase === "done") return results();
  if(T.phase === "intro" || !T.mock.parts) return flowIntro();
  const part = T.mock.parts[T.pi], item = part.items[T.ii], key = flowKey();
  const last = T.pi === T.mock.parts.length - 1 && T.ii === part.items.length - 1;
  const passage = sharedPassage(part, T.ii);
  const heard = !waitsForAudio(item) || !!T.heard[key];
  if(!T.order[key] && item.kind === "reorder") T.order[key] = item.paras.map(p => p.id);
  const order = T.order[key] || [];
  let body = "";
  if(T.stage === "prep" && (item.kind === "speak" || item.kind === "chart-speak" || item.kind === "listen-speak")){
    body = `<p class="kicker">Prepare</p><h2>${esc(item.task)}</h2>${item.text ? `<p>${esc(item.text)}</p>` : ""}${item.chart ? chartSVG(item.chart) : ""}<p class="muted">Read the task, then press Record. Recording also starts when this timer ends.</p>${recPanel(key)}`;
  } else if(item.kind === "speak" || item.kind === "chart-speak"){
    body = `<p class="kicker">${esc(item.task)}</p>${item.chart ? chartSVG(item.chart) : ""}${item.text ? `<h2>${esc(item.text)}</h2>` : ""}<p class="muted">${esc(item.hint || "Record your answer.")}</p>${recPanel(key)}`;
  } else if(item.kind === "listen-speak"){
    body = `<p class="kicker">${esc(item.task)}</p><p class="muted">${esc(item.hint || "Listen, then record your answer.")}</p>${recPanel(key)}${item.answers ? answerField(key, "Or type the short answer") : ""}<p id="transcript" hidden>${esc(item.audio || "")}</p>`;
  } else if(item.kind === "write" || item.kind === "listen-write"){
    body = writeSplit(item, key);
  } else if(item.kind === "read-paper"){
    body = readPaperBody(item, key);
  } else if(item.kind === "listen-paper"){
    body = listenPaperBody(item, key);
  } else if(item.kind === "sheet"){
    body = `<p class="kicker">${esc(item.task)}</p><p class="muted">${esc(item.hint || "Type an answer in every box.")}</p><div class="sheetq">${item.questions.map((q, i) => sheetQuestion(item, key, q, i)).join("")}</div><p id="transcript" hidden>${esc(item.audio || "")}</p>`;
  } else if(item.kind === "fib"){
    body = `<p class="kicker">${esc(item.task)}</p>${item.passage ? `<p>${esc(item.passage)}</p>` : ""}${blankHTML(item, key, false)}`;
  } else if(item.kind === "listen-blank"){
    body = `<p class="kicker">${esc(item.task)}</p><p class="muted">Listen, then type the missing words.</p>${blankHTML(item, key, true)}`;
  } else if(item.kind === "reorder"){
    const byId = {};
    item.paras.forEach(p => { byId[p.id] = p.text; });
    body = `<p class="kicker">${esc(item.task)}</p><p class="muted">${item.compact ? "Put the words in order." : "Put the sentences in order."}</p><div class="${item.compact ? "chips" : "posts"}">${order.map((id, idx) => `<div class="${item.compact ? "hlw" : "post"}"><span>${esc(byId[id])}</span> <button type="button" data-move="${key}|${idx}|-1">Up</button> <button type="button" data-move="${key}|${idx}|1">Down</button></div>`).join("")}</div>`;
  } else if(item.kind === "highlight"){
    const on = T.multi[key] || [];
    body = `<p class="kicker">${esc(item.task)}</p><p class="muted">Click the words that do not match what you hear.</p><p>${item.words.map((w, wi) => `<button type="button" class="hlw ${on.includes(wi) ? "on" : ""}" data-hl="${key}|${wi}">${esc(w)}</button>`).join(" ")}</p>`;
  } else if(item.kind === "listen-type" || item.kind === "type"){
    body = `<p class="kicker">${esc(item.task)}</p>${item.audio ? `<p class="muted">${esc(item.hint || "Type what you heard.")}</p>` : `<h2>${esc(item.q || "")}</h2>`}${answerField(key, "Your answer")}<p id="transcript" hidden>${esc(item.audio || "")}</p>`;
  } else {
    body = `<p class="kicker">${esc(item.task)}</p>${item.q ? `<h2>${esc(item.q)}</h2>` : ""}<div id="after-audio" ${item.audio && !heard ? "hidden" : ""}>${optionList(item, key)}${item.kind === "pick2" ? `<p class="muted">Choose two.</p>` : ""}${item.kind === "multi" || item.kind === "listen-multi" ? `<p class="muted">Select every correct option.</p>` : ""}</div>`;
  }
  const side = passage ? `<div class="flowcard"><span class="kicker">Passage</span>${passage.title ? `<h2>${esc(passage.title)}</h2>` : ""}${(passage.paras || []).map(p => `<p>${esc(p)}</p>`).join("")}</div>` : "";
  const paper = item.kind === "listen-paper";
  const reading = item.kind === "read-paper";
  const audioBtns = paper
    ? `<button class="btn ghost sm" type="button" data-showtext>Audio did not play</button>`
    : item.audio ? `<button class="btn ghost sm" type="button" data-replay>Play recording</button>${waitsForAudio(item) || item.kind === "sheet" ? `<button class="btn ghost sm" type="button" data-showtext>Audio did not play</button>` : ""}` : "";
  const crumb = paper ? `${part.label} · Questions 1–${item.questions.length}` : reading ? `${part.label} · Questions ${item.questions[0].n}–${item.questions[item.questions.length - 1].n}` : `${part.label} · ${T.ii + 1}/${part.items.length}`;
  const palette = paper || reading ? "" : `<div class="palette">${part.items.map((it, idx) => `<button type="button" data-jump="${idx}" class="${idx === T.ii ? "on" : ""}" style="width:auto;padding:0 8px;border-radius:8px;border:1px solid var(--line);background:${idx === T.ii ? "var(--ink)" : "#fff"};color:${idx === T.ii ? "#fff" : "inherit"}">${idx + 1}</button>`).join("")}</div>`;
  return `<div class="troom"><div class="tbar"><div class="wrap">
      <div class="logo">${LOGO}<span class="muted" style="font-weight:700;font-size:14px">${esc(T.mock.title)}</span></div>
      <span class="pill">${esc(crumb)}</span>
      <div style="margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="muted" style="font-size:12px">Part</span><span class="timer" id="ptimer">${fmt(Math.max(0, T.partLeft || 0))}</span>${T.itemLeft != null ? `<span class="muted" style="font-size:12px">${T.stage === "prep" ? "Prepare" : "Task"}</span><span class="timer ${T.itemLeft < 15 ? "low" : ""}" id="itimer">${fmt(Math.max(0, T.itemLeft))}</span>` : ""}<span class="muted" style="font-size:12px">Test</span><span class="timer ${T.left < 300 ? "low" : ""}" id="timer">${fmt(Math.max(0, T.left))}</span><button class="btn sm" type="button" data-submit>Submit</button></div>
    </div></div>
    <div class="flow">${part.intro && T.ii === 0 ? `<p class="muted">${esc(part.intro)}</p>` : ""}
      ${palette}
      <div class="${side ? "flowsplit" : ""}">${side}<div class="flowcard">${body}<div class="row" style="margin-top:16px">${audioBtns}${T.ii > 0 ? `<button class="btn ghost" type="button" data-previtem>Back</button>` : ""}<span style="flex:1"></span>${last ? `<button class="btn" type="button" data-submit>Submit test</button>` : `<button class="btn" type="button" data-nextitem>Next</button>`}</div></div></div>
    </div></div>`;
}
function writeFrac(item, text, ai){
  const w = words(text), min = item.min || 40;
  let shape = w ? Math.min(1, w / min) * 0.7 + (w >= min ? 0.3 : 0) : 0;
  if(item.max && w > item.max + 20) shape -= 0.15;
  let f = shape;
  if(item.keys && item.keys.length){
    const low = String(text || "").toLowerCase();
    const hit = item.keys.filter(k => low.includes(String(k).toLowerCase())).length / item.keys.length;
    f = 0.55 * hit + 0.45 * shape;
  }
  if(ai && typeof ai.quality === "number") f = ai.quality;
  return { f: Math.max(0, Math.min(1, f)), w, min, max: item.max || null, notes: ai && ai.notes, p: String(text || "").split(/\n\s*\n/).filter(x => x.trim()).length, link: /however|because|for example|also|first|then/i.test(text || "") };
}
function gradeItem(item, key, T){
  if(item.kind === "single" || item.kind === "listen-single"){
    const ok = T.ans[key] === item.answer;
    return { points: ok ? 1 : 0, max: 1, ok, right: item.options[item.answer], yours: T.ans[key] == null ? "" : item.options[T.ans[key]] };
  }
  if(item.kind === "multi" || item.kind === "listen-multi" || item.kind === "pick2"){
    const frac = setFrac(item.answers, T.multi[key] || []);
    return { points: frac, max: 1, ok: frac === 1, right: item.answers.map(i => item.options[i]).join("; "), yours: (T.multi[key] || []).map(i => item.options[i]).join("; ") };
  }
  if(item.kind === "fib"){
    let hit = 0;
    item.answers.forEach((a, i) => { if(T.ans[key + ":b:" + i] === a) hit++; });
    return { points: hit, max: item.answers.length, ok: hit === item.answers.length, right: item.answers.map((a, i) => item.choices[i][a]).join(", "), yours: item.answers.map((a, i) => { const c = T.ans[key + ":b:" + i]; return c == null ? "—" : item.choices[i][c]; }).join(", ") };
  }
  if(item.kind === "listen-blank"){
    let hit = 0;
    item.answers.forEach((a, i) => { if(typeOk([a], T.essay[key + ":b:" + i])) hit++; });
    return { points: hit, max: item.answers.length, ok: hit === item.answers.length, right: item.answers.join(", "), yours: item.answers.map((a, i) => T.essay[key + ":b:" + i] || "—").join(", ") };
  }
  if(item.kind === "type" || item.kind === "listen-type"){
    const ok = typeOk(item.answers, T.essay[key]);
    return { points: ok ? 1 : 0, max: 1, ok, right: item.answers[0], yours: T.essay[key] || "" };
  }
  if(item.kind === "reorder"){
    const got = (T.order[key] || []).join(",");
    const ok = got === item.answer.join(",");
    const byId = {};
    item.paras.forEach(p => { byId[p.id] = p.text; });
    return { points: ok ? 1 : 0, max: 1, ok, right: item.answer.map(id => byId[id]).join(item.compact ? " " : " / "), yours: (T.order[key] || []).map(id => byId[id]).join(item.compact ? " " : " / ") };
  }
  if(item.kind === "highlight"){
    const frac = setFrac(item.wrong, T.multi[key] || []);
    return { points: frac, max: 1, ok: frac === 1, right: item.wrong.map(i => item.words[i]).join(", "), yours: (T.multi[key] || []).map(i => item.words[i]).join(", ") || "—" };
  }
  if(item.kind === "read-paper"){
    const subs = [];
    const seen = {};
    item.questions.forEach((q, i) => {
      const qk = key + ":q:" + i;
      if(q.type === "gap"){
        const yours = T.essay[qk] || "";
        subs.push({ ok: looseOk(q.answers, yours), q: q.n + ". " + q.prompt, right: q.answers[0], yours });
      } else if(q.type === "pick"){
        if(seen[q.pick]) return;
        seen[q.pick] = true;
        const picked = (T.multi[key + ":pick:" + q.pick] || []).slice(0, q.limit || q.answers.length);
        const got = new Set(picked);
        const yours = picked.map(ix => q.options[ix]).join("; ");
        q.answers.forEach((ans, si) => {
          const row = item.questions.find(x => x.pick === q.pick && x.slot === si);
          subs.push({ ok: got.has(ans), q: (row ? row.n : q.n) + ". " + q.options[ans], right: q.options[ans], yours: si === 0 ? yours : (got.has(ans) ? "Chosen" : "Not chosen") });
        });
      } else {
        const picked = T.ans[qk];
        subs.push({ ok: picked === q.answer, q: q.n + ". " + (q.prompt || ""), right: q.options[q.answer], yours: picked == null ? "" : q.options[picked] });
      }
    });
    const hit = subs.filter(s => s.ok).length;
    return { points: hit, max: subs.length, ok: hit === subs.length, right: hit + " / " + subs.length, yours: "", subs };
  }
  if(item.kind === "sheet" || item.kind === "listen-paper"){
    const subs = item.questions.map((q, i) => {
      const qk = key + ":q:" + i;
      if(q.options){
        const picked = T.ans[qk];
        const ok = picked === q.answer;
        return { ok, q: q.prompt, right: q.options[q.answer], yours: picked == null ? "" : q.options[picked] };
      }
      const yours = T.essay[qk] || "";
      return { ok: looseOk(q.answers, yours), q: q.prompt, right: q.answers[0], yours };
    });
    const hit = subs.filter(s => s.ok).length;
    return { points: hit, max: item.questions.length, ok: hit === item.questions.length, right: hit + " / " + item.questions.length, yours: "", subs };
  }
  if(item.kind === "speak" || item.kind === "listen-speak" || item.kind === "chart-speak"){
    const ai = T.speakAi && T.speakAi[key];
    if(ai && typeof ai.quality === "number"){
      return { points: ai.quality, max: 1, ok: ai.quality >= 0.55, speak: true, right: item.text || (item.answers || [])[0] || "A spoken answer", yours: ai.transcript || "Recorded" };
    }
    if(item.answers && typeOk(item.answers, T.essay[key])) return { points: 1, max: 1, ok: true, speak: true, right: item.answers[0], yours: T.essay[key] };
    const ok = (T.spoke[key] || 0) >= 1;
    return { points: ok ? 1 : 0, max: 1, ok, speak: true, right: item.text || item.audio || "A recording", yours: ok ? "Recorded" : "Not recorded" };
  }
  if(item.kind === "write" || item.kind === "listen-write"){
    const st = writeFrac(item, T.essay[key], T.ai && T.ai[key]);
    return { points: st.f, max: 1, ok: st.f >= 0.55, write: st, right: (item.keys || []).join(", "), yours: (T.essay[key] || "").slice(0, 180) };
  }
  return { points: 0, max: 1, ok: false };
}
function flowWriteTasks(T){
  const tasks = [];
  T.mock.parts.forEach((part, pi) => part.items.forEach((item, ii) => {
    if(item.kind === "write" || item.kind === "listen-write"){
      tasks.push({ index: tasks.length, key: pi + ":" + ii, label: item.task, prompt: String(item.prompt || item.passage || item.audio || "").slice(0, 700), text: T.essay[pi + ":" + ii] || "", minWords: item.min || 40 });
    }
  }));
  return tasks;
}
function flowScore(T){
  const partStats = T.mock.parts.map((part, pi) => {
    let points = 0, max = 0;
    const rows = part.items.map((item, ii) => {
      const g = gradeItem(item, pi + ":" + ii, T);
      points += g.points; max += g.max;
      return { item, g };
    });
    return { part, points, max, frac: max ? points / max : 0, rows };
  });
  const essays = [];
  partStats.forEach(ps => ps.rows.forEach(r => { if(r.g.write) essays.push(Object.assign({ label: r.item.task }, r.g.write)); }));
  const oneRow = (ok, title, right, yours) => `<div><span class="pill ${ok ? "good" : "bad"}">${ok ? "✓" : "✗"}</span><span style="min-width:0;white-space:normal"><b>${esc(title)}</b><br><span class="muted">Correct answer: ${esc(right || "—")}${yours ? " · Your answer: " + esc(yours) : ""}</span></span></div>`;
  const review = partStats.map(ps => `<details class="card" ${ps === partStats[0] ? "open" : ""}><summary>${esc(ps.part.label)} · ${ps.points.toFixed(1)} / ${ps.max}</summary><div class="review">${ps.rows.map(r => r.g.subs ? r.g.subs.map(s => oneRow(s.ok, s.q, s.right, s.yours)).join("") : oneRow(r.g.ok, r.item.task + (r.item.q ? " · " + r.item.q : ""), r.g.right, r.g.yours)).join("")}</div></details>`).join("");
  const exam = T.exam;
  if(exam === "pte"){
    const skills = partStats.map(ps => Math.round(10 + 80 * ps.frac));
    const o = Math.round(skills.reduce((a, b) => a + b, 0) / skills.length);
    return { score: o, label: o + " / 90", head: { text: String(o), sub: "overall, on the 10–90 scale", frac: (o - 10) / 80 }, parts: partStats.map((ps, i) => ({ label: ps.part.label + " · " + ps.points.toFixed(0) + "/" + ps.max, value: skills[i], frac: (skills[i] - 10) / 80 })), essays, review, speakNote: "Speaking is scored from the words in your recording when the marking service replies. Pronunciation is not scored the way an examiner scores it. If the service does not reply, a saved recording is counted as completed." };
  }
  if(exam === "ielts"){
    const bands = partStats.map(ps => half(Math.min(9, Math.max(1, 1 + 8 * ps.frac))));
    const o = half(bands.reduce((a, b) => a + b, 0) / bands.length);
    return { score: o, label: "Band " + o.toFixed(1), head: { text: o.toFixed(1), sub: "overall band, out of 9", frac: o / 9 }, parts: partStats.map((ps, i) => ({ label: ps.part.label + " · " + ps.points.toFixed(0) + "/" + ps.max, value: bands[i].toFixed(1), frac: bands[i] / 9 })), essays, review, speakNote: "Speaking is scored from the words in your recording when the marking service replies. It is a practice estimate, not an examiner's score." };
  }
  if(exam === "gmat" && partStats.length !== 3){
    const avg = partStats.reduce((a, ps) => a + ps.frac, 0) / (partStats.length || 1);
    const tot = Math.min(805, Math.max(205, Math.round((205 + avg * 600 - 5) / 10) * 10 + 5));
    return { score: tot, label: String(tot), head: { text: String(tot), sub: "total, on the 205–805 scale", frac: (tot - 205) / 600 }, parts: partStats.map(ps => ({ label: ps.part.label + " · " + ps.points.toFixed(0) + "/" + ps.max, value: Math.round(60 + 30 * ps.frac), frac: ps.frac })), essays, review };
  }
  if(exam === "gmat"){
    const sc = ps => Math.round(60 + 30 * ps.frac);
    const qs = sc(partStats[0]), vs = sc(partStats[1]), ds = sc(partStats[2]);
    const tot = Math.min(805, Math.max(205, Math.round((205 + (qs + vs + ds - 180) / 90 * 600 - 5) / 10) * 10 + 5));
    return { score: tot, label: String(tot), head: { text: String(tot), sub: "total, on the 205–805 scale", frac: (tot - 205) / 600 }, parts: [{ label: "Quantitative · " + partStats[0].points.toFixed(0) + "/" + partStats[0].max, value: qs, frac: (qs - 60) / 30 }, { label: "Verbal · " + partStats[1].points.toFixed(0) + "/" + partStats[1].max, value: vs, frac: (vs - 60) / 30 }, { label: "Data Insights · " + partStats[2].points.toFixed(0) + "/" + partStats[2].max, value: ds, frac: (ds - 60) / 30 }], essays, review };
  }
  if(exam === "gre" && partStats.length < 5){
    const avg = partStats.reduce((a, ps) => a + ps.frac, 0) / (partStats.length || 1);
    const scaled = Math.round(130 + 40 * avg);
    return { score: scaled, label: String(scaled), head: { text: String(scaled), sub: "practice section, on the 130–170 scale", frac: (scaled - 130) / 40 }, parts: partStats.map(ps => ({ label: ps.part.label + " · " + ps.points.toFixed(0) + "/" + ps.max, value: Math.round(130 + 40 * ps.frac), frac: ps.frac })), essays, review };
  }
  if(exam === "gre"){
    const v = (partStats[1].points + partStats[2].points) / (partStats[1].max + partStats[2].max);
    const q = (partStats[3].points + partStats[4].points) / (partStats[3].max + partStats[4].max);
    const vs = Math.round(130 + 40 * v), qs = Math.round(130 + 40 * q);
    const aw = partStats[0].rows[0] ? half(6 * partStats[0].rows[0].g.points) : 0;
    return { score: vs + qs, label: "V" + vs + " · Q" + qs, head: { text: String(vs + qs), sub: "Verbal + Quant, out of 340", frac: (vs + qs - 260) / 80 }, parts: [{ label: "Verbal · " + (partStats[1].points + partStats[2].points).toFixed(0) + "/" + (partStats[1].max + partStats[2].max), value: vs, frac: (vs - 130) / 40 }, { label: "Quant · " + (partStats[3].points + partStats[4].points).toFixed(0) + "/" + (partStats[3].max + partStats[4].max), value: qs, frac: (qs - 130) / 40 }, { label: "Analytical Writing", value: aw.toFixed(1), frac: aw / 6 }], essays, review };
  }
  const avg = partStats.reduce((a, ps) => a + ps.frac, 0) / partStats.length;
  const band = half(Math.min(6, Math.max(1, 1 + 5 * avg)));
  return { score: band, label: "Band " + band.toFixed(1), head: { text: band.toFixed(1), sub: "band, on the 1–6 scale", frac: band / 6 }, parts: partStats.map(ps => ({ label: ps.part.label + " · " + ps.points.toFixed(0) + "/" + ps.max, value: half(1 + 5 * ps.frac).toFixed(1), frac: ps.frac })), essays, review, speakNote: "Speaking points count a recording. Pronunciation is not scored by the computer." };
}
