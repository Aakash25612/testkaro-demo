/*
  Fresh mock papers and writing marks.
  The key stays in OPENAI_API_KEY on the server. It is never sent to the browser.
  Optional: OPENAI_MODEL (default gpt-4o-mini), OPENAI_BASE_URL (default https://api.openai.com/v1).
*/

const SPECS = {
  ielts: {
    minutes: 60,
    short: "Reading + Writing Task 2",
    brief: "IELTS Academic practice. One original reading passage of about 220 words on an everyday academic topic, then 5 questions a careful reader can answer only from that passage. Two questions use exactly these options: True, False, Not given. The other three have 4 options. Then a Writing Task 2 prompt that discusses both views and asks for an opinion, on the same topic as the passage. minWords 250. Include a model sample of about 260 words.",
    sections: [
      { id: "reading", label: "Reading", kind: "mcq", time: "20 min", n: 5, passage: true },
      { id: "writing", label: "Writing Task 2", kind: "essay", time: "40 min", minWords: 250 }
    ]
  },
  pte: {
    minutes: 40,
    short: "Reading + Write Essay",
    brief: "PTE Academic practice. One original reading passage of about 160 words. 5 questions answerable only from the passage. One question is a single-word fill-in-the-blank whose options are single words that appear in the passage. The other four have 4 options. Then a Write Essay prompt, 200 to 300 words, agree or disagree, on the same topic. Include a model sample of about 230 words.",
    sections: [
      { id: "reading", label: "Reading", kind: "mcq", time: "20 min", n: 5, passage: true },
      { id: "essay", label: "Write Essay", kind: "essay", time: "20 min", minWords: 200, maxWords: 300 }
    ]
  },
  toefl: {
    minutes: 35,
    short: "Reading + Academic Discussion",
    brief: "TOEFL iBT practice on the 1–6 band scale. One original academic passage of about 160 words. 5 questions answerable only from the passage, each with 4 options. Then an Academic Discussion: a professor question and two student posts (who + text) that disagree. The student must write at least 100 words. Include a model sample of about 120 words.",
    sections: [
      { id: "reading", label: "Reading", kind: "mcq", time: "20 min", n: 5, passage: true },
      { id: "discussion", label: "Academic Discussion", kind: "essay", time: "10 min", minWords: 100, posts: true }
    ]
  },
  gmat: {
    minutes: 30,
    short: "Quant + Verbal + Data Insights",
    brief: "GMAT Focus practice. No essay. Quantitative: 4 original problem-solving questions, each with 5 numeric options and exactly one correct. Verbal: a short argument of 2 sentences, then 3 critical-reasoning questions (assumption, weaken, strengthen), each with 5 options. Data Insights: a tiny table described in plain sentences (no HTML), then 3 questions with 4 options that can be calculated from those sentences. Every correct index must match the option that is actually right.",
    sections: [
      { id: "quant", label: "Quantitative", kind: "mcq", time: "10 min", n: 4 },
      { id: "verbal", label: "Verbal", kind: "mcq", time: "10 min", n: 3, passage: true },
      { id: "di", label: "Data Insights", kind: "mcq", time: "10 min", n: 3, passage: true }
    ]
  },
  gre: {
    minutes: 35,
    short: "Analytical Writing + Verbal + Quant",
    brief: "GRE General practice. First an Analyze an Issue prompt, at least 200 words, with a model sample of about 220 words. Then Verbal: 3 questions (two text completions and one sentence-equivalence pair), each with 4 or 5 options. Then Quantitative: 4 comparison or percent questions, each with 4 options, and the marked option must be the one that is mathematically correct.",
    sections: [
      { id: "aw", label: "Analytical Writing", kind: "essay", time: "15 min", minWords: 200 },
      { id: "verbal", label: "Verbal Reasoning", kind: "mcq", time: "10 min", n: 3 },
      { id: "quant", label: "Quantitative Reasoning", kind: "mcq", time: "10 min", n: 4 }
    ]
  }
};

function clean(s, max) {
  return String(s == null ? "" : s).replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}
function cleanBlock(s, max) {
  return String(s == null ? "" : s).replace(/<[^>]*>/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}

function normalizePaper(exam, raw) {
  const spec = SPECS[exam];
  if (!spec || !raw || !Array.isArray(raw.sections) || raw.sections.length !== spec.sections.length) return null;
  const sections = spec.sections.map((want, i) => {
    const got = raw.sections[i] || {};
    if (want.kind === "mcq") {
      const qs = Array.isArray(got.questions) ? got.questions : [];
      if (qs.length !== want.n) return null;
      const questions = qs.map(q => {
        const o = (Array.isArray(q.o) ? q.o : []).map(x => clean(x, 160)).filter(Boolean);
        const a = Number(q.a);
        if (o.length < 3 || o.length > 6 || !Number.isInteger(a) || a < 0 || a >= o.length) return null;
        const item = { t: clean(q.t, 320), o, a };
        const ctx = clean(q.ctx, 240);
        if (ctx) item.ctx = ctx;
        if (!item.t) return null;
        return item;
      });
      if (questions.some(q => !q)) return null;
      const section = { id: want.id, label: want.label, kind: "mcq", time: want.time, questions };
      if (want.passage) {
        const p = got.passage || {};
        const paras = (Array.isArray(p.paras) ? p.paras : []).map(x => clean(x, 700)).filter(Boolean).slice(0, 4);
        if (!paras.length) return null;
        section.passage = { title: clean(p.title, 80) || want.label, paras };
      }
      return section;
    }
    const prompt = clean(got.prompt, 800);
    if (!prompt) return null;
    const section = {
      id: want.id, label: want.label, kind: "essay", time: want.time,
      prompt, minWords: want.minWords,
      guide: clean(got.guide, 280) || "Write a direct answer. This score is a practice estimate.",
      sample: cleanBlock(got.sample, 2200)
    };
    if (want.maxWords) section.maxWords = want.maxWords;
    if (want.posts) {
      const posts = (Array.isArray(got.posts) ? got.posts : []).slice(0, 3).map(p => ({ who: clean(p.who, 40), text: clean(p.text, 320) })).filter(p => p.who && p.text);
      if (posts.length < 2) return null;
      section.posts = posts;
    }
    return section;
  });
  if (sections.some(s => !s)) return null;
  return {
    title: clean(raw.title, 80) || spec.sections[0].label,
    short: spec.short,
    minutes: spec.minutes,
    source: "api",
    sections
  };
}

function normalizeMarks(raw) {
  const list = raw && Array.isArray(raw.sections) ? raw.sections : [];
  return {
    sections: list.slice(0, 4).map(s => {
      const notes = (Array.isArray(s.notes) ? s.notes : []).slice(0, 4).map(n => {
        const level = ["good", "warn", "bad"].includes(n.level) ? n.level : "warn";
        const text = clean(n.text, 180);
        return text ? { level, text } : null;
      }).filter(Boolean);
      let quality = Number(s.quality);
      if (!Number.isFinite(quality)) quality = 0;
      quality = Math.max(0, Math.min(1, quality));
      return { index: Number(s.index), quality, notes };
    }).filter(s => Number.isInteger(s.index) && s.index >= 0 && s.index < 6)
  };
}

async function complete(key, temperature, system, user) {
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const upstream = await fetch(base + "/chat/completions", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      temperature,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: system },
        { role: "user", content: user }
      ]
    })
  });
  const body = await upstream.json().catch(() => null);
  if (!upstream.ok) {
    const code = upstream.status === 401 ? "bad_key" : "upstream";
    const err = new Error(code);
    err.code = code;
    err.detail = body && body.error && body.error.message;
    throw err;
  }
  const text = body && body.choices && body.choices[0] && body.choices[0].message && body.choices[0].message.content;
  try { return JSON.parse(text); }
  catch (e) {
    const err = new Error("bad_json");
    err.code = "bad_json";
    throw err;
  }
}

async function transcribe(key, audioB64, mime) {
  const buf = Buffer.from(audioB64, "base64");
  if (!buf.length || buf.length > 1500000) return "";
  const boundary = "tkboundary" + Date.now();
  const head = Buffer.from(
    "--" + boundary + "\r\nContent-Disposition: form-data; name=\"model\"\r\n\r\nwhisper-1\r\n" +
    "--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"answer.webm\"\r\nContent-Type: " + (mime.split(";")[0] || "audio/webm") + "\r\n\r\n"
  );
  const tail = Buffer.from("\r\n--" + boundary + "--\r\n");
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const upstream = await fetch(base + "/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: "Bearer " + key, "Content-Type": "multipart/form-data; boundary=" + boundary },
    body: Buffer.concat([head, buf, tail])
  });
  const body = await upstream.json().catch(() => null);
  if (!upstream.ok) return "";
  return clean(body && body.text, 2000);
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ ready: Boolean(process.env.OPENAI_API_KEY) }));
    return;
  }
  if (req.method !== "POST") {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: "method" }));
    return;
  }
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "no_key" }));
    return;
  }
  let payload = req.body;
  if (Buffer.isBuffer(payload)) payload = payload.toString();
  if (typeof payload === "string") {
    try { payload = JSON.parse(payload || "null"); } catch (e) { payload = null; }
  }
  if (!payload || typeof payload !== "object") {
    res.statusCode = 400;
    res.end(JSON.stringify({ error: "body" }));
    return;
  }
  try {
    if (payload.action === "paper") {
      const spec = SPECS[payload.exam];
      if (!spec) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: "exam" }));
        return;
      }
      const shape = spec.sections.map(s => s.kind === "mcq"
        ? { id: s.id, label: s.label, kind: "mcq", passage: s.passage ? { title: "", paras: ["", ""] } : undefined, questions: Array.from({ length: s.n }, () => ({ t: "", o: ["", "", "", ""], a: 0 })) }
        : { id: s.id, label: s.label, kind: "essay", prompt: "", minWords: s.minWords, maxWords: s.maxWords || undefined, guide: "", sample: "", posts: s.posts ? [{ who: "", text: "" }] : undefined }
      );
      const raw = await complete(
        key, 0.7,
        "You write original practice papers for a coaching academy. Return only JSON. Do not copy published exam items. Every MCQ must have one clearly correct option, and a must be the index of that option. Questions must be answerable from the passage or the numbers in the question. Never use HTML.",
        spec.brief + "\nReturn JSON with title and sections, matching this shape:\n" + JSON.stringify({ title: "", sections: shape })
      );
      const paper = normalizePaper(payload.exam, raw);
      if (!paper) {
        res.statusCode = 502;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ error: "bad_paper" }));
        return;
      }
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(paper));
      return;
    }
    if (payload.action === "speak") {
      const task = clean(payload.task, 80);
      const prompt = cleanBlock(payload.prompt, 1200);
      const expect = clean(payload.expect, 300);
      const audio = typeof payload.audio === "string" ? payload.audio.replace(/\s/g, "") : "";
      const mime = clean(payload.mime, 60) || "audio/webm";
      if (!task || !audio || audio.length > 2100000) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: "audio" }));
        return;
      }
      const transcript = await transcribe(key, audio, mime);
      if (!transcript) {
        res.statusCode = 200;
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ quality: 0, transcript: "", notes: [{ level: "bad", text: "No speech was heard in the recording." }] }));
        return;
      }
      const raw = await complete(
        key, 0.2,
        "You score one practice speaking answer from a transcript. You cannot hear pronunciation, only the words. Return only JSON: {\"quality\":0.0,\"notes\":[{\"level\":\"good\",\"text\":\"\"}]}. quality is 0 to 1. For Read Aloud, score how completely the transcript matches the source text. For other tasks, score whether the words answer the prompt. notes has 2 short items. level is good, warn, or bad. Do not claim an official score.",
        JSON.stringify({ exam: clean(payload.exam, 20), task, prompt, expect, transcript: clean(transcript, 2000) })
      );
      let quality = Number(raw && raw.quality);
      if (!Number.isFinite(quality)) quality = 0;
      quality = Math.max(0, Math.min(1, quality));
      const notes = (raw && Array.isArray(raw.notes) ? raw.notes : []).slice(0, 3).map(n => {
        const level = ["good", "warn", "bad"].includes(n.level) ? n.level : "warn";
        const text = clean(n.text, 180);
        return text ? { level, text } : null;
      }).filter(Boolean);
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ quality, transcript: clean(transcript, 400), notes }));
      return;
    }
    if (payload.action === "mark") {
      const spec = SPECS[payload.exam];
      const tasks = Array.isArray(payload.tasks) ? payload.tasks.slice(0, 3) : [];
      if (!spec || !tasks.length) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: "tasks" }));
        return;
      }
      const safe = tasks.map(t => ({
        index: Number(t.index),
        label: clean(t.label, 60),
        prompt: clean(t.prompt, 800),
        text: clean(t.text, 6000),
        minWords: Number(t.minWords) || 0
      })).filter(t => Number.isInteger(t.index));
      const raw = await complete(
        key, 0.2,
        "You mark practice writing for a coaching academy. This is a practice estimate, not an official score. Return only JSON: {\"sections\":[{\"index\":0,\"quality\":0.0,\"notes\":[{\"level\":\"good\",\"text\":\"\"}]}]}. quality is 0 to 1 for how well the text answers the prompt (task, organisation, vocabulary, grammar). notes has 2 to 4 items. level is good, warn, or bad. Quote nothing longer than a few words. If the text is empty, quality is 0 and one bad note says no answer was written.",
        "Exam: " + payload.exam + "\n" + JSON.stringify(safe)
      );
      res.statusCode = 200;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(normalizeMarks(raw)));
      return;
    }
    res.statusCode = 400;
    res.end(JSON.stringify({ error: "action" }));
  } catch (err) {
    res.statusCode = err.code === "bad_key" ? 401 : 502;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: err.code || "upstream" }));
  }
}

module.exports = handler;
module.exports.normalizePaper = normalizePaper;
