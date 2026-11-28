/* Admin paper builder. Creates and edits flow papers, including listening with a script, a link, or a short audio file. */
function audioKey(){ return "a" + Math.random().toString(36).slice(2, 10); }
function acceptedText(list){ return (list || []).filter(Boolean).join(" | "); }
function splitAccepted(text){ return String(text || "").split("|").map(s => s.trim()).filter(Boolean); }
function blankRow(q){
  return `<div class="blankrow" data-blank>
    <input data-blabel value="${esc(q && (q.label || q.prompt) || "")}" placeholder="Label or question">
    <input data-bbefore value="${esc(q && q.before || "")}" placeholder="Words before the box">
    <input data-banswer value="${esc(acceptedText(q && q.answers))}" placeholder="Correct answer. Use | for another accepted answer">
    <button type="button" class="btn ghost sm" data-delblank>Remove</button>
  </div>`;
}
function listenBlock(sec){
  const layout = sec && sec.layout || "form";
  const qs = sec && sec.questions && sec.questions.length ? sec.questions : [{ label: "", answers: [] }];
  return `<div class="block" data-block>
    <div class="qtop"><b>Block on this page</b><button type="button" class="btn ghost sm" data-delblock>Remove block</button></div>
    <div class="packedit"><div class="pr fields">
      <label class="f">Layout<select data-layout>
        <option value="form" ${layout === "form" ? "selected" : ""}>Form</option>
        <option value="table" ${layout === "table" ? "selected" : ""}>Table</option>
        <option value="notes" ${layout === "notes" ? "selected" : ""}>Notes</option>
        <option value="questions" ${layout === "questions" ? "selected" : ""}>Numbered questions</option>
      </select></label>
      <label class="f">Heading<input data-papertitle value="${esc(sec && sec.paperTitle || "")}" placeholder="BOOKING FORM"></label>
    </div></div>
    <label class="f">Instruction<input data-instruct value="${esc(sec && sec.instruction || "Complete the form. Write the missing words or the number in each box.")}"></label>
    <label class="f">What this block’s recording says<textarea data-script rows="3" placeholder="Type the words the student hears. Leave this blank if you upload audio for the whole page.">${esc(sec && sec.audio || "")}</textarea></label>
    <div data-blanks>${qs.map(blankRow).join("")}</div>
    <button type="button" class="btn ghost sm" data-addblank>Add an answer box</button>
  </div>`;
}
function listenTask(item){
  const sections = item && item.sections && item.sections.length ? item.sections : [{ layout: "form", paperTitle: "FORM", instruction: "Complete the form. Write the missing words or the number in each box.", audio: "", questions: [{ label: "", answers: [] }] }];
  const key = audioKey();
  S.audioFiles = S.audioFiles || {};
  if(item && item.audioUrl && String(item.audioUrl).indexOf("data:audio/") === 0) S.audioFiles[key] = item.audioUrl;
  const link = item && item.audioUrl && /^https?:\/\//i.test(item.audioUrl) ? item.audioUrl : "";
  return `<div class="qedit" data-task="listen" data-audiokey="${key}">
    <div class="qtop"><b>Listening page</b><button type="button" class="btn ghost sm" data-deltask>Remove</button></div>
    <p class="muted">The player stays at the top. Every box on this page is numbered. Type the script, paste an audio link, or attach a short file.</p>
    <div data-blocks>${sections.map(listenBlock).join("")}</div>
    <button type="button" class="btn ghost sm" data-addblock>Add another block on this page</button>
    <label class="f">Audio link<input data-audiolink type="text" value="${esc(link)}" placeholder="https://… an mp3 or m4a link"></label>
    <label class="f">Audio file<input data-audiofile type="file" accept="audio/*"><span class="muted" data-audiostate>${S.audioFiles[key] ? "Audio file attached" : "No file yet. A short clip stays in this browser. For a long recording, use a link."}</span></label>
  </div>`;
}
function mcqTask(item){
  const o = (item && item.options ? item.options.slice() : ["", "", "", ""]);
  while(o.length < 2) o.push("");
  const passage = item && item.passage ? (typeof item.passage === "string" ? item.passage : (item.passage.paras || []).join("\n\n")) : "";
  const title = item && item.passage && item.passage.title || "";
  return `<div class="qedit" data-task="mcq">
    <div class="qtop"><b>Multiple choice</b><button type="button" class="btn ghost sm" data-deltask>Remove</button></div>
    <input data-taskname type="hidden" value="${esc(item && item.task || "Multiple choice")}">
    <input data-group type="hidden" value="${esc(item && item.group || "")}">
    <label class="f">Passage title<input data-ptitle type="text" value="${esc(title)}" placeholder="Only if this question starts a new passage"></label>
    <label class="f">Passage<textarea data-passage rows="3" placeholder="Leave blank to keep using the passage above.">${esc(passage)}</textarea></label>
    <label class="f">Question<input data-qt type="text" value="${esc(item && item.q || "")}" placeholder="Question"></label>
    <div class="opts">${o.map(x => `<input data-qo type="text" value="${esc(x)}" placeholder="Option">`).join("")}</div>
    <label class="f">Correct option (1 is the first)<input data-qa type="number" min="1" value="${((item && item.answer) || 0) + 1}"></label>
  </div>`;
}
function sheetTask(item){
  const passage = item && item.passage ? (typeof item.passage === "string" ? item.passage : (item.passage.paras || []).join("\n\n")) : "";
  const title = item && item.passage && item.passage.title || "";
  const qs = item && item.questions && item.questions.length ? item.questions : [{ prompt: "", answers: [] }];
  return `<div class="qedit" data-task="sheet">
    <div class="qtop"><b>Passage with answer boxes</b><button type="button" class="btn ghost sm" data-deltask>Remove</button></div>
    <label class="f">Passage title<input data-ptitle type="text" value="${esc(title)}" placeholder="Title"></label>
    <label class="f">Passage<textarea data-passage rows="4">${esc(passage)}</textarea></label>
    <div data-blanks>${qs.map(q => blankRow(q)).join("")}</div>
    <button type="button" class="btn ghost sm" data-addblank>Add an answer box</button>
  </div>`;
}
function shortTask(item){
  return `<div class="qedit" data-task="short">
    <div class="qtop"><b>Typed answer</b><button type="button" class="btn ghost sm" data-deltask>Remove</button></div>
    <label class="f">Question<input data-qt type="text" value="${esc(item && (item.q || item.prompt) || "")}" placeholder="Question"></label>
    <label class="f">Correct answer<input data-banswer type="text" value="${esc(acceptedText(item && item.answers))}" placeholder="Use | for another accepted answer"></label>
    <label class="f">Recording script<textarea data-script rows="2" placeholder="Optional. If you type a script, the student hears it before the box.">${esc(item && item.audio || "")}</textarea></label>
  </div>`;
}
function writeTask(item){
  return `<div class="qedit" data-task="write">
    <div class="qtop"><b>Writing</b><button type="button" class="btn ghost sm" data-deltask>Remove</button></div>
    <label class="f">Task<textarea data-prompt rows="4" placeholder="What should the student write?">${esc(item && item.prompt || "")}</textarea></label>
    <div class="packedit"><div class="pr fields">
      <label class="f">Minimum words<input data-min type="number" min="20" value="${item && (item.min || item.minWords) || 150}"></label>
      <label class="f">Minutes for this task<input data-seconds type="number" min="1" value="${item && item.seconds ? Math.max(1, Math.round(item.seconds / 60)) : 20}"></label>
    </div></div>
    <label class="f">Useful words, separated by commas<input data-keys type="text" value="${esc((item && item.keys || []).join(", "))}" placeholder="however, example"></label>
  </div>`;
}
function speakTask(item){
  return `<div class="qedit" data-task="speak">
    <div class="qtop"><b>Speaking</b><button type="button" class="btn ghost sm" data-deltask>Remove</button></div>
    <label class="f">What the student says<textarea data-prompt rows="3" placeholder="The question or cue card.">${esc(item && (item.text || item.prompt) || "")}</textarea></label>
    <div class="packedit"><div class="pr fields">
      <label class="f">Prepare, seconds<input data-prep type="number" min="0" value="${item && item.prep || 0}"></label>
      <label class="f">Speak, seconds<input data-seconds type="number" min="10" value="${item && item.seconds || 45}"></label>
    </div></div>
    <p class="muted">The student presses Record. A practice score uses the words in the recording when the marking service replies. Pronunciation is not scored like an examiner.</p>
  </div>`;
}
function keepTask(item){
  const line = item && (item.q || item.prompt || item.text || item.task || item.kind || "Task");
  return `<div class="qedit" data-task="keep">
    <div class="qtop"><b>${esc(item && item.task || item.kind || "Task")}</b><button type="button" class="btn ghost sm" data-deltask>Remove</button></div>
    <p class="muted">${esc(String(line).slice(0, 180))}</p>
    <p class="muted">This task stays as it was built. Remove it only if it should leave the paper.</p>
    <textarea data-keep hidden>${esc(JSON.stringify(item))}</textarea>
  </div>`;
}
function readParaText(item){
  return (item && item.paras || []).map(p => (p.id ? p.id + " " : "") + p.text).join("\n\n");
}
function readGapRow(q){
  return `<div class="blankrow" data-rq>
    <input data-rbefore value="${esc(q && q.before || "")}" placeholder="Words before the box">
    <input data-rafter value="${esc(q && q.after || "")}" placeholder="Words after the box">
    <input data-ranswers value="${esc(acceptedText(q && q.answers))}" placeholder="Correct word. Use | for another">
    <button type="button" class="btn ghost sm" data-delrq>Remove</button>
  </div>`;
}
function readMcqRow(q){
  const opts = q && q.options && q.options.length ? q.options : ["", "", "", ""];
  return `<div class="qedit" data-rq>
    <div class="qtop"><b>Question</b><button type="button" class="btn ghost sm" data-delrq>Remove</button></div>
    <input data-rprompt value="${esc(q && q.prompt || "")}" placeholder="Question">
    <div class="opts">${opts.map(o => `<input data-ropt value="${esc(o)}" placeholder="Option, starting with A, B, C or D">`).join("")}</div>
    <label class="f">Correct option (1 is the first)<input data-ranswer type="number" min="1" value="${((q && q.answer) || 0) + 1}"></label>
  </div>`;
}
function readJudgeRow(q){
  const a = q && q.answer || 0;
  return `<div class="blankrow" data-rq>
    <input data-rprompt value="${esc(q && q.prompt || "")}" placeholder="Statement">
    <select data-ranswer aria-label="Correct answer">
      <option value="0" ${a === 0 ? "selected" : ""}>True / Yes</option>
      <option value="1" ${a === 1 ? "selected" : ""}>False / No</option>
      <option value="2" ${a === 2 ? "selected" : ""}>Not given</option>
    </select>
    <button type="button" class="btn ghost sm" data-delrq>Remove</button>
  </div>`;
}
function readHeadRow(q){
  return `<div class="blankrow" data-rq>
    <input data-rpara value="${esc(q && q.para || "")}" placeholder="Paragraph letter, such as B">
    <input data-ranswer type="number" min="1" value="${((q && q.answer) || 0) + 1}" aria-label="Heading number">
    <button type="button" class="btn ghost sm" data-delrq>Remove</button>
  </div>`;
}
function emptyReadBlock(type){
  if(type === "mcq") return { type, instruction: "Choose the correct letter, A, B, C or D.", questions: [{ prompt: "", options: ["", "", "", ""], answer: 0 }] };
  if(type === "tfng") return { type, instruction: "Write TRUE, FALSE, or NOT GIVEN.", questions: [{ prompt: "", answer: 0 }] };
  if(type === "ynng") return { type, instruction: "Write YES, NO, or NOT GIVEN.", questions: [{ prompt: "", answer: 0 }] };
  if(type === "head") return { type, instruction: "Choose the correct heading for each paragraph.", headings: ["i ", "ii "], example: "", questions: [{ para: "B", answer: 0 }] };
  if(type === "pick") return { type, instruction: "Choose the letters that match. The answers may be in any order.", prompt: "Which of these are reported by the writer?", options: ["A ", "B ", "C "], answers: [0], limit: 1 };
  return { type: "gap", lead: "", instruction: "Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.", questions: [{ before: "", after: "", answers: [] }] };
}
function readBlock(block){
  const type = block && block.type || "gap";
  const names = { mcq: "Multiple choice", tfng: "True / False / Not given", ynng: "Yes / No / Not given", gap: "Summary with boxes", head: "Matching headings", pick: "Choose several letters" };
  let body = "";
  if(type === "gap"){
    body = `<label class="f">Summary title<input data-rlead value="${esc(block && block.lead || "")}" placeholder="Shown above the summary"></label>
      <div data-rqs>${(block.questions || [{}]).map(readGapRow).join("")}</div>
      <button type="button" class="btn ghost sm" data-addrq="gap">Add a box</button>`;
  } else if(type === "mcq"){
    body = `<div data-rqs>${(block.questions || [{}]).map(readMcqRow).join("")}</div><button type="button" class="btn ghost sm" data-addrq="mcq">Add a question</button>`;
  } else if(type === "tfng" || type === "ynng"){
    body = `<div data-rqs>${(block.questions || [{}]).map(readJudgeRow).join("")}</div><button type="button" class="btn ghost sm" data-addrq="${type}">Add a statement</button>`;
  } else if(type === "head"){
    body = `<label class="f">Headings, one on each line<textarea data-rheads rows="5">${esc((block.headings || []).join("\n"))}</textarea></label>
      <label class="f">Example, shown but not marked<input data-rexample value="${esc(block.example || "")}" placeholder="Paragraph A — iv"></label>
      <div data-rqs>${(block.questions || [{}]).map(readHeadRow).join("")}</div>
      <button type="button" class="btn ghost sm" data-addrq="head">Add a paragraph</button>`;
  } else {
    body = `<label class="f">The question<input data-rprompt value="${esc(block.prompt || "")}"></label>
      <label class="f">Choices, one on each line<textarea data-roptions rows="6">${esc((block.options || []).join("\n"))}</textarea></label>
      <label class="f">How many should the student choose?<input data-rlimit type="number" min="1" value="${block.limit || (block.answers || []).length || 5}"></label>
      <label class="f">Correct choices, as letters or line numbers<input data-rletters value="${esc((block.answers || []).map(i => String.fromCharCode(65 + i)).join(", "))}" placeholder="A, C, F"></label>`;
  }
  return `<div class="block" data-rblock data-rtype="${type}">
    <div class="qtop"><b>${names[type] || "Questions"}</b><button type="button" class="btn ghost sm" data-delrblock>Remove</button></div>
    <label class="f">Instruction<input data-rinstruct value="${esc(block && block.instruction || "")}"></label>
    ${body}
  </div>`;
}
function readPageTask(item){
  const blocks = item && item.blocks && item.blocks.length ? item.blocks : [emptyReadBlock("gap")];
  return `<div class="qedit" data-task="read">
    <div class="qtop"><b>Reading page</b><button type="button" class="btn ghost sm" data-deltask>Remove</button></div>
    <p class="muted">The passage stays on the left. A summary on the right uses a numbered box wherever the student should write a word. After submit, the correct word is shown next to theirs.</p>
    <label class="f">Passage title<input data-ptitle value="${esc(item && item.title || "")}"></label>
    <label class="f">Passage<textarea data-readpass rows="12" placeholder="A Start each paragraph with its letter.&#10;&#10;B Leave a blank line between paragraphs.">${esc(readParaText(item))}</textarea></label>
    <label class="f">Upload a text file<input data-readfile type="file" accept=".txt,text/plain"><span class="muted">A .txt file replaces the passage above. Edit it, then save.</span></label>
    <div data-rblocks>${blocks.map(readBlock).join("")}</div>
    <div class="row">
      <button type="button" class="btn ghost sm" data-addrtype="gap">Add a summary</button>
      <button type="button" class="btn ghost sm" data-addrtype="mcq">Add multiple choice</button>
      <button type="button" class="btn ghost sm" data-addrtype="tfng">Add true / false / not given</button>
      <button type="button" class="btn ghost sm" data-addrtype="ynng">Add yes / no / not given</button>
      <button type="button" class="btn ghost sm" data-addrtype="head">Add matching headings</button>
      <button type="button" class="btn ghost sm" data-addrtype="pick">Add choose several letters</button>
    </div>
  </div>`;
}
function parseParas(text){
  return String(text || "").split(/\n\s*\n/).map(s => s.trim()).filter(Boolean).map((chunk, i) => {
    const m = chunk.match(/^([A-H])\b[.\s:—-]*/);
    if(m) return { id: m[1], text: chunk.slice(m[0].length).trim() };
    return { id: String.fromCharCode(65 + Math.min(i, 25)), text: chunk };
  }).filter(p => p.text);
}
function buildReadPaper(spec){
  const questions = [];
  const blocks = spec.blocks.map((block, bi) => {
    const out = { type: block.type, instruction: block.instruction, id: "b" + bi };
    if(block.type === "pick"){
      out.options = block.options;
      out.answers = block.answers.slice();
      out.limit = block.limit || block.answers.length;
      out.prompt = block.prompt;
      out.questions = block.answers.map((ans, slot) => {
        const q = { n: 0, type: "pick", pick: out.id, slot, options: out.options, answers: out.answers, limit: out.limit, prompt: block.prompt };
        questions.push(q);
        return q;
      });
    } else if(block.type === "head"){
      out.headings = block.headings;
      out.example = block.example || "";
      out.questions = block.questions.map(q => {
        const row = { n: 0, type: "head", para: q.para, options: block.headings, answer: q.answer, prompt: "Paragraph " + q.para };
        questions.push(row);
        return row;
      });
    } else if(block.type === "gap"){
      out.lead = block.lead || "";
      out.questions = block.questions.map(q => {
        const row = { n: 0, type: "gap", before: q.before || "", after: q.after || "", answers: q.answers, prompt: [q.before, "______", q.after].filter(Boolean).join(" ") };
        questions.push(row);
        return row;
      });
    } else {
      const labels = block.type === "tfng" ? ["TRUE", "FALSE", "NOT GIVEN"] : block.type === "ynng" ? ["YES", "NO", "NOT GIVEN"] : null;
      out.questions = block.questions.map(q => {
        const row = { n: 0, type: block.type, prompt: q.prompt, options: q.options || labels, answer: q.answer };
        questions.push(row);
        return row;
      });
    }
    return out;
  });
  let n = 1;
  questions.forEach(q => { q.n = n++; });
  return { kind: "read-paper", task: "Reading", title: spec.title, paras: spec.paras, blocks, questions };
}
function readRead(task){
  const title = task.querySelector("[data-ptitle]").value.trim() || "Reading";
  const paras = parseParas(task.querySelector("[data-readpass]").value);
  const blocks = [...task.querySelectorAll("[data-rblock]")].map(block => {
    const type = block.dataset.rtype;
    const instruction = (block.querySelector("[data-rinstruct]") || {}).value || "";
    if(type === "pick"){
      const options = block.querySelector("[data-roptions]").value.split(/\n/).map(s => s.trim()).filter(Boolean);
      const limit = Math.max(1, +block.querySelector("[data-rlimit]").value || options.length);
      const answers = block.querySelector("[data-rletters]").value.split(/[^0-9A-Za-z]+/).filter(Boolean).map(tok => /^[A-Za-z]$/.test(tok) ? tok.toUpperCase().charCodeAt(0) - 65 : (+tok) - 1).filter(n => n >= 0 && n < options.length);
      if(!options.length || !answers.length) return null;
      return { type, instruction: instruction.trim(), prompt: block.querySelector("[data-rprompt]").value.trim(), options, answers, limit };
    }
    if(type === "head"){
      const headings = block.querySelector("[data-rheads]").value.split(/\n/).map(s => s.trim()).filter(Boolean);
      const questions = [...block.querySelectorAll("[data-rq]")].map(row => ({
        para: row.querySelector("[data-rpara]").value.trim().replace(/[^A-Za-z]/g, "").slice(0, 1).toUpperCase(),
        answer: Math.max(0, (+row.querySelector("[data-ranswer]").value || 1) - 1)
      })).filter(q => q.para && q.answer < headings.length);
      if(!headings.length || !questions.length) return null;
      return { type, instruction: instruction.trim(), headings, example: block.querySelector("[data-rexample]").value.trim(), questions };
    }
    if(type === "gap"){
      const questions = [...block.querySelectorAll("[data-rq]")].map(row => ({
        before: row.querySelector("[data-rbefore]").value.trim(),
        after: row.querySelector("[data-rafter]").value.trim(),
        answers: splitAccepted(row.querySelector("[data-ranswers]").value)
      })).filter(q => q.answers.length);
      if(!questions.length) return null;
      return { type, instruction: instruction.trim(), lead: block.querySelector("[data-rlead]").value.trim(), questions };
    }
    if(type === "tfng" || type === "ynng"){
      const questions = [...block.querySelectorAll("[data-rq]")].map(row => ({
        prompt: row.querySelector("[data-rprompt]").value.trim(),
        answer: +row.querySelector("[data-ranswer]").value || 0
      })).filter(q => q.prompt);
      if(!questions.length) return null;
      return { type, instruction: instruction.trim(), questions };
    }
    const questions = [...block.querySelectorAll("[data-rq]")].map(row => {
      const options = [...row.querySelectorAll("[data-ropt]")].map(i => i.value.trim()).filter(Boolean);
      let answer = (+row.querySelector("[data-ranswer]").value || 1) - 1;
      if(answer < 0 || answer >= options.length) answer = 0;
      return { prompt: row.querySelector("[data-rprompt]").value.trim(), options, answer };
    }).filter(q => q.prompt && q.options.length >= 2);
    if(!questions.length) return null;
    return { type: "mcq", instruction: instruction.trim(), questions };
  }).filter(Boolean);
  if(!paras.length || !blocks.length) return null;
  return buildReadPaper({ title, paras, blocks });
}
function itemCard(item){
  if(!item) return listenTask(null);
  if(item.kind === "listen-paper") return listenTask(item);
  if(item.kind === "read-paper") return readPageTask(item);
  if(item.kind === "single") return mcqTask(item);
  if(item.kind === "sheet" && item.questions && item.questions.every(q => !q.options)) return sheetTask(item);
  if(item.kind === "write") return writeTask(item);
  if(item.kind === "speak") return speakTask(item);
  if(item.kind === "type" || item.kind === "listen-type") return shortTask(item);
  return keepTask(item);
}
function partCard(part){
  const items = part && part.items || [];
  const heavy = items.some(it => it && it.kind === "read-paper") && items.length > 1;
  const open = !heavy && items.length <= 6;
  return `<details class="qedit" data-part ${open ? "open" : ""}>
    <summary>${esc(part && part.label || "Part")} · ${items.length} task${items.length === 1 ? "" : "s"}</summary>
    <div class="partbody">
      <div class="packedit"><div class="pr fields">
        <label class="f">Part name<input data-partlabel type="text" value="${esc(part && part.label || "Listening")}"></label>
        <label class="f">Minutes<input data-partmin type="number" min="1" value="${part && part.minutes || 20}"></label>
      </div></div>
      <label class="f">Note the student sees<input data-partintro type="text" value="${esc(part && part.intro || "")}" placeholder="Play the recording and type every box."></label>
      <div data-tasks>${items.map(itemCard).join("")}</div>
      <div class="row">
        <button type="button" class="btn ghost sm" data-addtask="listen">Add listening</button>
        <button type="button" class="btn ghost sm" data-addtask="mcq">Add multiple choice</button>
        <button type="button" class="btn ghost sm" data-addtask="read">Add a reading page</button>
        <button type="button" class="btn ghost sm" data-addtask="sheet">Add a passage</button>
        <button type="button" class="btn ghost sm" data-addtask="short">Add a typed answer</button>
        <button type="button" class="btn ghost sm" data-addtask="write">Add writing</button>
        <button type="button" class="btn ghost sm" data-addtask="speak">Add speaking</button>
      </div>
    </div>
  </details>`;
}
function emptyListenItem(){
  return { kind: "listen-paper", task: "Listening", sections: [{ layout: "form", paperTitle: "FORM", instruction: "Complete the form. Write the missing words or the number in each box.", audio: "", questions: [{ n: 1, label: "", prompt: "", answers: [] }] }], questions: [{ n: 1, label: "", prompt: "", answers: [] }] };
}
function starterPaper(kind, title){
  const listen = { id: "listening", label: "Listening", minutes: 30, intro: "Play the recording and type every numbered box.", items: [emptyListenItem()] };
  const read = { id: "reading", label: "Reading", minutes: 60, intro: "The passage stays on the left. Type one word in each numbered box.", items: [buildReadPaper({ title: "Reading passage", paras: [{ id: "A", text: "Write the passage here. Start the next paragraph with a letter." }], blocks: [emptyReadBlock("gap"), emptyReadBlock("mcq")] })] };
  const write = { id: "writing", label: "Writing", minutes: 40, intro: "Write your answer in the box.", items: [{ kind: "write", task: "Writing", prompt: "", min: 150, seconds: 2400 }] };
  const speak = { id: "speaking", label: "Speaking", minutes: 15, intro: "Press Record and speak.", items: [{ kind: "speak", task: "Speaking", text: "", seconds: 45, prep: 0 }] };
  const map = { listen: [listen], read: [read], write: [write], speak: [speak], mixed: [listen, read, write, speak] };
  const parts = map[kind] || map.mixed;
  const minutes = parts.reduce((n, p) => n + p.minutes, 0);
  return { title, minutes, flow: true, note: "Built in the admin desk. The result is a practice estimate.", parts };
}
function sectionToFlow(paper, title){
  const parts = [];
  (paper && paper.sections || []).forEach(s => {
    if(s.kind === "mcq"){
      const items = (s.questions || []).map((q, i) => {
        const item = { kind: "single", task: s.label || "Multiple choice", q: q.t, options: q.o || [], answer: q.a || 0, group: s.label || "Questions" };
        if(i === 0 && s.passage) item.passage = s.passage;
        return item;
      });
      if(items.length) parts.push({ id: "questions", label: s.label || "Questions", minutes: Math.max(10, Math.round((paper.minutes || 40) / 2)), intro: "", items });
    } else if(s.kind === "essay"){
      parts.push({ id: "writing", label: s.label || "Writing", minutes: Math.max(10, Math.round((paper.minutes || 40) / 2)), intro: "", items: [{ kind: "write", task: s.label || "Writing", prompt: s.prompt || "", min: s.minWords || 150, seconds: 1200 }] });
    }
  });
  if(!parts.length) parts.push({ id: "listening", label: "Listening", minutes: 20, intro: "", items: [emptyListenItem()] });
  return { title: title || (paper && paper.title) || "New test", minutes: parts.reduce((n, p) => n + p.minutes, 0), flow: true, note: "Built in the admin desk.", parts };
}
function freshTask(kind){
  if(kind === "listen") return listenTask(emptyListenItem());
  if(kind === "read") return readPageTask(buildReadPaper({ title: "", paras: [{ id: "A", text: "" }], blocks: [emptyReadBlock("gap")] }));
  if(kind === "mcq") return mcqTask({ q: "", options: ["", "", "", ""], answer: 0, passage: { title: "", paras: [] } });
  if(kind === "sheet") return sheetTask({ passage: { title: "", paras: [] }, questions: [{ prompt: "", answers: [] }] });
  if(kind === "short") return shortTask({ q: "", answers: [] });
  if(kind === "write") return writeTask({ prompt: "", min: 150, seconds: 1200 });
  return speakTask({ text: "", seconds: 45, prep: 0 });
}
function builderForm(set, paper){
  const mine = (S.added || []).some(s => s.id === set.id);
  const overridden = !!(S.custom && S.custom[set.id] && set.full);
  const track = set.track === "general" ? "general" : "academic";
  return `<form class="card panel" data-editor="${set.id}" data-builder style="display:grid;gap:12px;margin-top:10px">
    <b>Edit ${esc(set.title)}</b>
    <p class="muted">Add a part, then add listening, questions, writing, or speaking. A listening page keeps the player with every answer box. Save keeps this paper in this browser.</p>
    <label class="f">Test name<input data-title type="text" value="${esc((S.meta && S.meta[set.id] && S.meta[set.id].title) || set.title)}"></label>
    <div class="packedit"><div class="pr fields">
      <label class="f">Access<select data-access><option value="free" ${set.access === "free" ? "selected" : ""}>Free</option><option value="paid" ${set.access !== "free" ? "selected" : ""}>Paid, locked</option></select></label>
      <label class="f">Price (₹)<input data-price type="number" min="0" value="${set.price || 0}"></label>
      <label class="f">Minutes<input data-minutes type="number" min="5" value="${paper && paper.minutes || set.minutes || 40}"></label>
      ${set.exam === "ielts" ? `<label class="f">Paper<select data-track><option value="academic" ${track !== "general" ? "selected" : ""}>Academic</option><option value="general" ${track === "general" ? "selected" : ""}>General Training</option></select></label>` : ""}
    </div></div>
    <div data-parts>${(paper && paper.parts || []).map(partCard).join("")}</div>
    <button type="button" class="btn ghost sm" data-addpart>Add a part</button>
    <div class="row">
      <button class="btn sm" type="button" data-saveset="${set.id}">Save this test</button>
      <button class="btn sm" type="button" data-saveset="${set.id}" data-andpreview>Save and preview</button>
      <button class="btn ghost sm" type="button" data-closeedit>Close</button>
      ${overridden ? `<button class="btn ghost sm" type="button" data-restore="${set.id}">Use the original paper</button>` : ""}
      ${mine ? `<button class="btn ghost sm" type="button" data-delset="${set.id}">Delete this test</button>` : ""}
    </div>
  </form>`;
}
function readBlanks(scope){
  return [...scope.querySelectorAll(":scope > [data-blanks] > [data-blank], :scope > [data-blank]")].map(row => {
    const label = row.querySelector("[data-blabel]").value.trim();
    const before = row.querySelector("[data-bbefore]") ? row.querySelector("[data-bbefore]").value.trim() : "";
    const answers = splitAccepted(row.querySelector("[data-banswer]").value);
    return { label, before, answers };
  }).filter(q => q.label || q.answers.length);
}
function readListen(task){
  const sections = [];
  let n = 1;
  task.querySelectorAll("[data-block]").forEach(block => {
    const questions = [];
    block.querySelectorAll("[data-blank]").forEach(row => {
      const label = row.querySelector("[data-blabel]").value.trim();
      const before = row.querySelector("[data-bbefore]").value.trim();
      const answers = splitAccepted(row.querySelector("[data-banswer]").value);
      if(!label && !answers.length) return;
      const q = { n, label: label || ("Question " + n), prompt: label || ("Question " + n), answers: answers.length ? answers : [] };
      if(before) q.before = before;
      if(!q.answers.length) return;
      n += 1;
      questions.push(q);
    });
    if(!questions.length) return;
    sections.push({
      part: sections.length + 1,
      layout: block.querySelector("[data-layout]").value,
      paperTitle: block.querySelector("[data-papertitle]").value.trim(),
      instruction: block.querySelector("[data-instruct]").value.trim() || "Type an answer in every box.",
      audio: block.querySelector("[data-script]").value.trim(),
      questions
    });
  });
  if(!sections.length) return null;
  const link = task.querySelector("[data-audiolink]").value.trim();
  const file = (S.audioFiles || {})[task.dataset.audiokey] || "";
  const item = { kind: "listen-paper", task: "Listening", sections, questions: sections.flatMap(s => s.questions) };
  if(/^https?:\/\//i.test(link)) item.audioUrl = link;
  else if(file.indexOf("data:audio/") === 0) item.audioUrl = file;
  return item;
}
function readTask(task, partLabel){
  const kind = task.dataset.task;
  if(kind === "keep"){
    try{ return JSON.parse(task.querySelector("[data-keep]").value); }catch(e){ return null; }
  }
  if(kind === "listen") return readListen(task);
  if(kind === "read") return readRead(task);
  if(kind === "mcq"){
    const options = [...task.querySelectorAll("[data-qo]")].map(i => i.value.trim()).filter(Boolean);
    if(options.length < 2 || !task.querySelector("[data-qt]").value.trim()) return null;
    let answer = (+task.querySelector("[data-qa]").value || 1) - 1;
    if(answer < 0 || answer >= options.length) answer = 0;
    const item = { kind: "single", task: task.querySelector("[data-taskname]").value.trim() || "Multiple choice", q: task.querySelector("[data-qt]").value.trim(), options, answer, group: task.querySelector("[data-group]").value.trim() || partLabel };
    const paras = task.querySelector("[data-passage]").value.trim();
    if(paras) item.passage = { title: task.querySelector("[data-ptitle]").value.trim(), paras: paras.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean) };
    return item;
  }
  if(kind === "sheet"){
    const questions = [...task.querySelectorAll("[data-blank]")].map(row => {
      const prompt = row.querySelector("[data-blabel]").value.trim();
      const answers = splitAccepted(row.querySelector("[data-banswer]").value);
      if(!prompt || !answers.length) return null;
      return { prompt, answers };
    }).filter(Boolean);
    if(!questions.length) return null;
    const paras = task.querySelector("[data-passage]").value.trim();
    return { kind: "sheet", task: "Reading", hint: "Type an answer in every box.", passage: paras ? { title: task.querySelector("[data-ptitle]").value.trim(), paras: paras.split(/\n\s*\n/).map(x => x.trim()).filter(Boolean) } : null, questions };
  }
  if(kind === "short"){
    const q = task.querySelector("[data-qt]").value.trim();
    const answers = splitAccepted(task.querySelector("[data-banswer]").value);
    if(!q || !answers.length) return null;
    const audio = task.querySelector("[data-script]").value.trim();
    return audio ? { kind: "listen-type", task: "Listening", q, answers, audio, hint: "Type the answer." } : { kind: "type", task: "Short answer", q, answers };
  }
  if(kind === "write"){
    const prompt = task.querySelector("[data-prompt]").value.trim();
    if(!prompt) return null;
    const keys = task.querySelector("[data-keys]").value.split(",").map(s => s.trim()).filter(Boolean);
    return { kind: "write", task: "Writing", prompt, min: Math.max(20, +task.querySelector("[data-min]").value || 150), seconds: Math.max(60, (+task.querySelector("[data-seconds]").value || 20) * 60), keys, hint: "Write your answer in the box. Submit sends it for a practice score." };
  }
  if(kind === "speak"){
    const text = task.querySelector("[data-prompt]").value.trim();
    if(!text) return null;
    const item = { kind: "speak", task: "Speaking", text, seconds: Math.max(10, +task.querySelector("[data-seconds]").value || 45), hint: "Press Record and speak." };
    const prep = +task.querySelector("[data-prep]").value || 0;
    if(prep > 0) item.prep = prep;
    return item;
  }
  return null;
}
function readBuilder(root){
  const access = root.querySelector("[data-access]").value === "free" ? "free" : "paid";
  const parts = [...root.querySelectorAll("[data-part]")].map(partEl => {
    const label = partEl.querySelector("[data-partlabel]").value.trim() || "Part";
    const items = [...partEl.querySelectorAll("[data-task]")].map(task => readTask(task, label)).filter(Boolean);
    return { id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "part", label, minutes: Math.max(1, +partEl.querySelector("[data-partmin]").value || 10), intro: partEl.querySelector("[data-partintro]").value.trim(), items };
  }).filter(p => p.items.length);
  parts.forEach(part => {
    let n = 1;
    part.items.forEach(item => {
      if(!item || item.kind !== "read-paper" || !item.questions) return;
      item.questions.forEach(q => { q.n = n++; });
    });
  });
  const sum = parts.reduce((n, p) => n + p.minutes, 0);
  const trackSel = root.querySelector("[data-track]");
  return {
    title: root.querySelector("[data-title]").value.trim(),
    access,
    price: access === "free" ? 0 : Math.max(0, +root.querySelector("[data-price]").value || 0),
    minutes: Math.max(sum, Math.max(5, +root.querySelector("[data-minutes]").value || sum || 20)),
    track: trackSel && trackSel.value === "general" ? "general" : "",
    parts
  };
}
function storeBuilt(set, draft){
  const paper = { title: draft.title, minutes: draft.minutes, flow: true, note: "Built in the admin desk. The result is a practice estimate.", parts: draft.parts };
  const meta = { title: draft.title, access: draft.access, price: draft.price, minutes: draft.minutes };
  if(set.exam === "ielts") meta.track = draft.track;
  S.custom[set.id] = paper;
  S.meta[set.id] = Object.assign({}, S.meta[set.id] || {}, meta);
  const added = (S.added || []).find(s => s.id === set.id);
  if(added){
    added.title = draft.title;
    added.access = draft.access;
    added.price = draft.price;
    added.minutes = draft.minutes;
    added.short = "Your paper";
    if(set.exam === "ielts") added.track = draft.track;
  }
  if(saveDesk()) return true;
  const slim = JSON.parse(JSON.stringify(paper));
  let stripped = false;
  slim.parts.forEach(p => p.items.forEach(it => { if(it.audioUrl && it.audioUrl.indexOf("data:") === 0){ delete it.audioUrl; stripped = true; } }));
  if(!stripped) return false;
  S.custom[set.id] = slim;
  const ok = saveDesk();
  return ok ? "stripped" : false;
}
function createBuiltSet(exam, kind){
  const n = Math.max(0, ...setsOf(exam).map(s => s.n)) + 1;
  const names = { listen: "Listening", read: "Reading", write: "Writing", speak: "Speaking", mixed: "Full paper" };
  const title = EXAMS[exam].name + " · " + (names[kind] || "Test") + " " + n;
  const id = exam + "-" + n + "-" + Date.now();
  const paper = starterPaper(kind, title);
  const track = "";
  S.added.push({ id, exam, n, title, access: "paid", price: window.TK_SET_PRICE || 99, minutes: paper.minutes, short: names[kind] || "Your paper", track, paper: null });
  S.custom[id] = paper;
  S.meta[id] = { title, access: "paid", price: window.TK_SET_PRICE || 99, minutes: paper.minutes };
  S.editing = id;
  S.editExam = exam;
  S.sub = "tests";
  if(!saveDesk()){
    S.added = (S.added || []).filter(s => s.id !== id);
    delete S.custom[id];
    delete S.meta[id];
    S.editing = null;
    toast("This browser could not store the new test");
    return;
  }
  render();
  toast("New test added. Fill the boxes, then save.");
}
