/*
  Original Academic reading papers. Three long passages, 40 questions.
  A dash in a sentence is a typed box. Nothing here is taken from a published exam paper.
*/
function norm(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function packPaper(spec) {
  const questions = [];
  const blocks = spec.blocks.map((block, bi) => {
    const out = { type: block.type, instruction: block.instruction, id: "b" + bi };
    if (block.type === "pick") {
      out.options = block.options;
      out.answers = block.answers.slice();
      out.limit = block.limit || block.answers.length;
      out.prompt = block.prompt;
      out.questions = block.answers.map((ans, slot) => {
        const q = { n: 0, type: "pick", pick: out.id, slot, options: out.options, answers: out.answers, limit: out.limit, prompt: block.prompt };
        questions.push(q);
        return q;
      });
    } else if (block.type === "head") {
      out.headings = block.headings;
      out.example = block.example || "";
      out.questions = block.questions.map(q => {
        const row = { n: 0, type: "head", para: q.para, options: block.headings, answer: q.answer, prompt: "Paragraph " + q.para };
        questions.push(row);
        return row;
      });
    } else if (block.type === "gap") {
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
  return { kind: "read-paper", task: "Reading", title: spec.title, paras: spec.paras.map(p => ({ id: p[0], text: p[1] })), blocks, questions };
}
function checkPaper(paper, tag) {
  const text = norm(paper.paras.map(p => p.text).join(" "));
  const raw = paper.paras.map(p => p.text).join(" ");
  if (raw.length < 1500) throw new Error(tag + " passage short " + raw.length);
  const ids = new Set(paper.paras.map(p => p.id));
  paper.questions.forEach(q => {
    if (q.type === "gap") {
      const hit = (q.answers || []).some(a => text.includes(norm(a)));
      if (!hit) throw new Error(tag + " missing phrase: " + q.answers[0]);
    }
    if (q.type === "mcq" || q.type === "tfng" || q.type === "ynng" || q.type === "head") {
      if (q.answer < 0 || q.answer >= q.options.length) throw new Error(tag + " bad choice " + q.prompt);
    }
    if (q.type === "head" && !ids.has(q.para)) throw new Error(tag + " no paragraph " + q.para);
    if (q.type === "pick" && q.slot === 0) {
      q.answers.forEach(a => { if (a < 0 || a >= q.options.length) throw new Error(tag + " bad pick"); });
    }
  });
}
const TF = "Do the following statements agree with the information given in the passage? Write TRUE if the statement agrees with the information, FALSE if the statement contradicts the information, or NOT GIVEN if there is no information on this.";
const YN = "Do the following statements agree with the views of the writer? Write YES if the statement agrees with the views of the writer, NO if the statement contradicts the views of the writer, or NOT GIVEN if it is impossible to say what the writer thinks about this.";
const GAP = "Complete the summary below. Choose ONE WORD ONLY from the passage for each answer. Write your answer in each numbered box.";
const MCQ = "Choose the correct letter, A, B, C or D.";
const HEAD = "The passage has paragraphs A–G. Choose the correct heading for paragraphs B–G from the list. Write the correct number, i–ix.";

const SETS = [
  [
    {
      title: "Rules for the harbour night market",
      paras: [
        ["A", "For three summers the harbour board let food stalls trade on the stone quay without a shared set of rules. An inspector could close a stall, but only after a written complaint had been filed at the office by the steps. By the third August the staff had counted more complaints than inspection visits, and the evening queue for cooked food was the busiest hour on the quay."],
        ["B", "The new licence asked for two conditions before a stall could open after dusk. There had to be a covered water jug, refilled from the harbour tap, and gloves for anyone handling cooked food. Stalls that sold only fruit were not asked to wear gloves. The rule was about cooked food, not about fruit, and it did not apply to the bait shop at the end of the quay."],
        ["C", "Complaints about illness fell over the following summer. The board did not say the licence had removed every risk. The fall was clearest among stalls that had both the jug and the gloves, and it was smaller among stalls that had changed only one of those two things. No stall was closed for a first minor slip."],
        ["D", "Prices rose slightly. Regular buyers told a Saturday survey they would pay more for a stall that looked clean. The survey did not ask about the taste of the food, and it did not record how far people had travelled. It also did not ask whether children should be served after nine."],
        ["E", "Not every trader joined. Three boats kept selling outside the licence and were told to move downriver on Fridays. The board published the list of licensed names on a board by the steps, not online. A name stayed on that board only while the licence was current."],
        ["F", "A review a year later found the main result still held. Managers kept the rule and left the Friday restriction in place. They did not extend it to the indoor winter market, which already had inspectors. The winter market was not asked to adopt the harbour tap rule."]
      ],
      blocks: [
        { type: "mcq", instruction: MCQ, questions: [
          { prompt: "Before the licence, inspectors could close a stall", options: ["A before any complaint was written", "B only after a written complaint", "C if the stall sold fruit", "D every evening in August"], answer: 1 },
          { prompt: "Who was required to wear gloves?", options: ["A Anyone selling fruit", "B Anyone handling cooked food", "C Every customer in the queue", "D The bait shop staff"], answer: 1 },
          { prompt: "The Saturday survey did not ask about", options: ["A whether buyers would pay more", "B the taste of the food", "C whether a stall looked clean", "D regular buyers"], answer: 1 },
          { prompt: "The list of licensed names was published", options: ["A on a website", "B on a board by the steps", "C inside the winter market", "D on each of the three boats"], answer: 1 }
        ]},
        { type: "gap", lead: "The harbour licence", instruction: GAP, questions: [
          { before: "Complaints about illness", after: "over the following summer.", answers: ["fell"] },
          { before: "The fall was clearest when a stall had both the jug and the", after: ".", answers: ["gloves"] },
          { before: "Prices rose", after: ".", answers: ["slightly"] },
          { before: "Three boats were told to move downriver on", after: ".", answers: ["Fridays"] },
          { before: "The indoor winter market already had", after: ".", answers: ["inspectors"] }
        ]},
        { type: "tfng", instruction: TF, questions: [
          { prompt: "By the third August there were more complaints than inspection visits.", answer: 0 },
          { prompt: "Fruit stalls were required to wear gloves.", answer: 1 },
          { prompt: "The board said the licence had removed every risk.", answer: 1 },
          { prompt: "A stall was closed for a first minor slip.", answer: 1 },
          { prompt: "The review found that the main result still held a year later.", answer: 0 }
        ]}
      ]
    },
    {
      title: "Why some city robins sing after dark",
      paras: [
        ["A", "Residents near the ring road asked the parks office why robins were still singing after midnight. The calls were not a spring chorus spread through the whole city. They clustered on the streets where traffic had been heavy during the day, which is why the recordings began."],
        ["B", "Street lights were the first explanation the team wrote down. If a lamp is bright enough, a bird might treat it as dawn and start the morning song early. That account was reasonable, and it was the reason several earlier notes had blamed the lamps alone."],
        ["C", "Recorders were then placed in noisy districts and in quiet districts for the same three weeks. Night song was most common where daytime traffic was loudest. The quiet districts, including two parks away from the road, produced far fewer after-dark phrases."],
        ["D", "Light still made some birds start earlier in the evening. When the two measures were compared, however, light was the weaker predictor. A dark street with heavy daytime noise had more midnight song than a bright street with little traffic."],
        ["E", "The biologists offered a simple mechanism. A male whose song is covered at noon may move that song to a quieter hour. The notes themselves did not change. What changed was the time at which he spent the effort."],
        ["F", "The team refused a wider claim. They did not say that every city bird sings at night. Parks away from the road stayed quiet, and a garden behind a hospital recorded almost none of the midnight phrases."],
        ["G", "The practical point for the council was modest. A quieter road surface may change when birds sing, because it reduces the daytime cover on the song. The report did not ask the city to switch every lamp off."]
      ],
      blocks: [
        { type: "head", instruction: HEAD, example: "Paragraph A — v", headings: [
          "i What a quieter road surface might change",
          "ii A song moved away from noon",
          "iii Why lights were the first explanation",
          "iv Where night song was most common",
          "v Why the recordings began",
          "vi Light was the weaker predictor",
          "vii The wider claim the team refused",
          "viii How nestlings are fed",
          "ix The cost of the recorders"
        ], questions: [
          { para: "B", answer: 2 },
          { para: "C", answer: 3 },
          { para: "D", answer: 5 },
          { para: "E", answer: 1 },
          { para: "F", answer: 6 },
          { para: "G", answer: 0 }
        ]},
        { type: "gap", lead: "Night song", instruction: GAP, questions: [
          { before: "Residents asked why robins were still singing after", after: ".", answers: ["midnight"] },
          { before: "The first explanation written down was street", after: ".", answers: ["lights"] },
          { before: "Night song was most common where daytime traffic was", after: ".", answers: ["loudest"] },
          { before: "Light made some birds start earlier in the", after: ".", answers: ["evening"] },
          { before: "A covered song at noon may move to a quieter", after: ".", answers: ["hour"] },
          { before: "Parks away from the road stayed", after: ".", answers: ["quiet"] },
          { before: "A quieter road surface may change when birds", after: ".", answers: ["sing"] }
        ]}
      ]
    },
    {
      title: "What a practice score can and cannot say",
      paras: [
        ["A", "A college can hand a student a number after a Saturday mock and call it a band. That number is a drill. It is not an official result, and it is not a message the exam body has agreed to. The useful habit is to read the paper again, not to frame the number."],
        ["B", "The useful part of a report is the question the student missed, together with the line in the passage that decides it. A total alone does not show whether the miss was a misread word or a guess made in a hurry. Two students with the same total can have failed different tasks."],
        ["C", "A single mock cannot name a student's official band. The sitting is short, the room is not the exam hall, and the marker on this desk is not an examiner. Treating one afternoon as a prediction is how rumours start in a corridor."],
        ["D", "Comparing two mocks is more informative than staring at one number. If the same kind of miss appears twice, the student has a pattern worth an hour of teaching. If the second paper fails in a new place, the first number was not a fixed rank."],
        ["E", "The writing score on this desk is an estimate from the words typed. It is not a judgement of handwriting, and it is not a certificate. Speaking, when it is scored here, uses the words in the recording. The computer does not claim to hear pronunciation the way an examiner does."],
        ["F", "None of this is an argument against practice. A drill that shows the missed question is worth more than a speech about talent. It is an argument against using the drill as a substitute for the exam, and against telling a student to stop because one afternoon went badly."]
      ],
      blocks: [
        { type: "pick", instruction: "Questions 28–32. Which FIVE of the following beliefs are reported by the writer? Choose FIVE letters, A–K. The answers may be in any order.", limit: 5, prompt: "Which FIVE of these beliefs are reported by the writer of the text?", options: [
          "A A practice score is a drill, not an official result.",
          "B Gifted students should skip the mock.",
          "C The useful part of a report is the question the student missed.",
          "D The computer hears pronunciation the way an examiner does.",
          "E Every student should sit ten mocks before a class.",
          "F A single mock cannot name a student's official band.",
          "G A practice score can replace the exam fee.",
          "H Comparing two mocks is more informative than staring at one number.",
          "I The report is sent to the exam body.",
          "J The writing score on this desk is an estimate from the words typed.",
          "K A low score means the student should stop."
        ], answers: [0, 2, 5, 7, 9] },
        { type: "ynng", instruction: YN, questions: [
          { prompt: "A practice score should be treated as the official result.", answer: 1 },
          { prompt: "Two students with the same total may have missed different tasks.", answer: 0 },
          { prompt: "One afternoon is enough to predict an official band.", answer: 1 },
          { prompt: "A repeated kind of miss is worth teaching time.", answer: 0 },
          { prompt: "The writing estimate judges handwriting.", answer: 1 },
          { prompt: "The computer scores pronunciation as an examiner would.", answer: 1 },
          { prompt: "Practice itself is a waste of time.", answer: 1 },
          { prompt: "The writer thinks a student should stop after one bad afternoon.", answer: 1 }
        ]}
      ]
    }
  ]
];

function vary(base, n) {
  const swaps = [
    [],
    [["harbour", "station"], ["quay", "platform"], ["Fridays", "Mondays"], ["August", "June"], ["robins", "thrushes"], ["ring road", "canal path"], ["midnight", "dusk"], ["college", "evening school"], ["Saturday", "Wednesday"]],
    [["harbour", "campus"], ["quay", "lawn"], ["Fridays", "Thursdays"], ["August", "March"], ["robins", "sparrows"], ["ring road", "bus route"], ["midnight", "ten"], ["college", "language centre"], ["Saturday", "Friday"]],
    [["harbour", "river"], ["quay", "towpath"], ["Fridays", "Sundays"], ["August", "October"], ["robins", "blackbirds"], ["ring road", "bridge road"], ["midnight", "nightfall"], ["college", "sixth form"], ["Saturday", "Tuesday"]],
    [["harbour", "market"], ["quay", "square"], ["Fridays", "Wednesdays"], ["August", "April"], ["robins", "warblers"], ["ring road", "hill road"], ["midnight", "dark"], ["college", "study club"], ["Saturday", "Monday"]]
  ][n - 1];
  const map = new Map(swaps);
  const apply = s => String(s).replace(/\b[A-Za-z]+\b/g, w => map.has(w) ? map.get(w) : map.has(w.toLowerCase()) ? map.get(w.toLowerCase()) : w);
  const clone = JSON.parse(JSON.stringify(base));
  clone.title = apply(clone.title);
  clone.paras.forEach(p => { p[1] = apply(p[1]); });
  clone.blocks.forEach(b => {
    if (b.instruction) b.instruction = apply(b.instruction);
    if (b.prompt) b.prompt = apply(b.prompt);
    if (b.example) b.example = apply(b.example);
    (b.headings || []).forEach((h, i) => { b.headings[i] = apply(h); });
    (b.options || []).forEach((h, i) => { b.options[i] = apply(h); });
    (b.questions || []).forEach(q => {
      if (q.prompt) q.prompt = apply(q.prompt);
      if (q.before) q.before = apply(q.before);
      if (q.after) q.after = apply(q.after);
      if (q.answers) q.answers = q.answers.map(apply);
      if (q.options) q.options = q.options.map(apply);
    });
  });
  return clone;
}

function ieltsReading(n) {
  const specs = SETS[0].map(spec => n === 1 ? spec : vary(spec, n));
  const papers = specs.map(packPaper);
  let num = 1;
  papers.forEach(p => p.questions.forEach(q => { q.n = num++; }));
  const total = papers.reduce((sum, p) => sum + p.questions.length, 0);
  if (total !== 40) throw new Error("reading questions " + total);
  papers.forEach((p, i) => checkPaper(p, "mock " + n + " passage " + (i + 1)));
  if (n > 1) {
    const a = papers[0].paras.map(p => p.text).join(" ");
    const b = packPaper(SETS[0][0]).paras.map(p => p.text).join(" ");
    if (a === b) throw new Error("mock " + n + " did not vary");
  }
  return papers;
}

module.exports = { ieltsReading, packPaper };
