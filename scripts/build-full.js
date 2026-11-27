/*
  Builds full.js: five full-length original practice papers for each exam.
  Run: node scripts/build-full.js
*/
const fs = require("fs");
const path = require("path");

function words(s) { return (String(s).trim().match(/\S+/g) || []).length; }
function mcq(task, q, correct, wrongs, extra) {
  const good = String(correct);
  const bad = [];
  wrongs.forEach(w => { const s = String(w); if (s !== good && !bad.includes(s)) bad.push(s); });
  if (bad.length < 3) throw new Error("Need 3 wrong options: " + q);
  const use = [good].concat(bad.slice(0, Math.min(4, bad.length)));
  const shift = [...q].reduce((n, c) => n + c.charCodeAt(0), 0) % use.length;
  const options = use.slice(shift).concat(use.slice(0, shift));
  const answer = options.indexOf(good);
  if (answer < 0) throw new Error("Correct option missing: " + q);
  return Object.assign({ kind: "single", task, q, options, answer }, extra || {});
}
function shuffleOpts(options, answerIndexes) {
  const shift = Math.max(1, options.join("~").length % options.length);
  const rotated = options.slice(shift).concat(options.slice(0, shift));
  const map = {};
  options.forEach((opt, i) => { map[i] = rotated.indexOf(opt); });
  return { options: rotated, answers: answerIndexes.map(i => map[i]) };
}
function fib(task, chunks, choices, answers, extra) {
  const blanks = chunks.filter(c => c == null).length;
  if (blanks !== answers.length || blanks !== choices.length) throw new Error("FIB shape: " + task);
  const nextChoices = [];
  const nextAnswers = [];
  choices.forEach((opts, i) => {
    const spun = shuffleOpts(opts, [answers[i]]);
    if (spun.answers[0] < 0) throw new Error("FIB key: " + task);
    nextChoices.push(spun.options);
    nextAnswers.push(spun.answers[0]);
  });
  return Object.assign({ kind: "fib", task, chunks, choices: nextChoices, answers: nextAnswers }, extra || {});
}
function reorder(task, sentences, extra) {
  const rows = sentences.map((text, id) => ({ id, text }));
  const shift = sentences.reduce((n, s) => n + s.length, 0) % rows.length;
  const paras = rows.slice(shift).concat(rows.slice(0, shift));
  if (paras.map(p => p.id).join(",") === rows.map(p => p.id).join(",")) paras.push(paras.shift());
  return Object.assign({ kind: "reorder", task, paras, answer: rows.map(p => p.id) }, extra || {});
}
function chartItem(title, labels, values, type) {
  return {
    kind: "chart-speak", task: "Describe Image", prep: 25, seconds: 40,
    chart: { type: type || "bar", title, labels, values },
    hint: "Describe the image. Mention the title, the highest point, and the lowest point."
  };
}

const RA_ROWS = [
  ["North Hall", "leave large bags in the lockers", "Food is not allowed in the reading room", "check cards at the door", "Monday", "every visitor except staff", "the front desk"],
  ["The city library", "book a study room before noon", "Rooms left empty for fifteen minutes are released", "send a text reminder", "the first of next month", "students and local residents", "the loans counter"],
  ["River Station", "buy a platform ticket before entering", "Bicycles must use the side gate", "open an extra window at 5 pm", "Friday", "passengers on evening trains", "the information booth"],
  ["Lake Hostel", "sign the night book after 10 pm", "Guests may stay in the lobby until 9", "keep the kitchen closed overnight", "Sunday", "all residents", "the warden's office"],
  ["The science lab", "wear goggles before touching equipment", "Coats stay on the hooks outside", "replace any broken glass the same day", "Wednesday", "students in the practical class", "the lab technician"],
  ["Green Park", "keep dogs on a lead near the playground", "Cycling is allowed only on the outer path", "lock the gates at dusk", "1 April", "everyone using the park", "the ranger hut"],
  ["The campus clinic", "take a numbered ticket at the door", "Routine visits end at 4 pm", "call students whose tests are ready", "Thursday", "enrolled students", "the reception window"],
  ["Harbour Museum", "store wet umbrellas at the entrance", "Flash photography is not allowed upstairs", "give a short tour at 11", "Saturday", "ticket holders", "the cloakroom"],
  ["West Bridge", "use the pedestrian lane during repairs", "The bus stop has moved one block east", "put up a map at each end", "Tuesday", "people crossing this week", "the site office"],
  ["The language centre", "return headphones to the labelled box", "Speaking rooms can be booked for thirty minutes", "wipe the headsets after each class", "the new term", "learners and tutors", "room 12"],
  ["Oak Library", "renew a book online before the due date", "Fines start the morning after a book is late", "email a reminder two days before", "15 March", "every borrower", "the help desk"],
  ["The sports hall", "show a membership card at the turnstile", "Indoor shoes are required on the courts", "close court 2 for cleaning at noon", "Monday", "members and their guests", "the front kiosk"],
  ["Market Square", "queue on the left of the fountain", "Stallholders must take rubbish with them", "keep the square open until 9", "Saturday", "shoppers and traders", "the steward in the yellow vest"],
  ["The night bus", "buy a ticket from the driver", "The last bus leaves the campus at 11.40", "announce each stop clearly", "this Friday", "passengers after 9 pm", "the campus stop"],
  ["Cedar School", "sign out at the office if they leave early", "Parents should call before noon", "send the homework by email", "the exam week", "students in years 10 and 11", "the school office"],
  ["The art studio", "wash brushes in the back sink", "Wet paintings stay on the drying rack", "lock the supply cupboard at 6", "Thursday", "everyone in the evening class", "the tutor's table"],
  ["Hill Clinic", "arrive ten minutes before the appointment", "Missed slots are not kept open", "text a new time the same day", "next Monday", "registered patients", "the appointments line"],
  ["The town archive", "request a file a day in advance", "Bags are left in the wooden lockers", "bring the file to the reading table", "Wednesday", "researchers with a reader's card", "desk A"],
  ["South Pool", "shower before entering the water", "The slow lane is reserved for lessons until 10", "close the diving board in bad weather", "1 June", "swimmers and lesson groups", "the pool office"],
  ["The bookshop", "pay at the counter near the door", "Course books on the red shelf are reserved", "hold a reserved book until Friday", "this week", "students with a reading list", "the campus counter"],
  ["Elm Hostel", "label food kept in the shared fridge", "Unlabelled boxes are cleared on Sunday", "post a menu on the kitchen board", "Sunday evening", "residents of block C", "the kitchen notice"],
  ["The concert hall", "collect tickets from window 3", "Latecomers wait for a pause in the music", "open the doors forty minutes early", "Saturday night", "people with a seat number", "window 3"],
  ["Bay Library", "use silent mode on the top floor", "Group talk is allowed only in room 2", "offer ear plugs at the desk", "the exam month", "readers upstairs", "the top-floor desk"],
  ["The bike workshop", "book a repair before bringing a bicycle", "Same-day repairs are limited to punctures", "send a message when the bike is ready", "Tuesday", "students who rented a bike", "the workshop bench"],
  ["North Clinic", "take shoes off in the quiet room", "Phone calls are taken in the corridor", "keep the room free between sessions", "each afternoon", "people waiting for a counsellor", "the corridor desk"],
  ["The science museum", "start at the ground-floor map", "The planet show lasts twenty minutes", "sell tickets for the show at the globe", "weekends", "families and school groups", "the globe desk"],
  ["West Hostel", "return the laundry card after each wash", "Machines stop accepting cards at 10 pm", "leave a basket for lost socks", "every evening", "residents doing laundry", "the laundry room"],
  ["The city gallery", "check large bags at the cloakroom", "Sketching in pencil is allowed", "lend pencils if the pot is full", "Sunday", "visitors to the new rooms", "the cloakroom"],
  ["Park Station", "stand behind the yellow line", "The 8.15 train leaves from platform 2", "update the board if the platform changes", "weekday mornings", "commuters on the early train", "platform 2"],
  ["The writing centre", "bring a printed draft to the tutorial", "Sessions last twenty-five minutes", "email notes from the session the same day", "term time", "students who booked online", "the tutor's inbox"]
];
function raText(r) {
  return `${r[0]} has asked people to ${r[1]}. The notice says ${r[2]}. Staff will ${r[3]}. The change begins on ${r[4]} and applies to ${r[5]}. Anyone who needs help can ask at ${r[6]}.`;
}
const REPEAT = [
  "The library closes at eight on weekday evenings.",
  "Please return the headphones to the box by the door.",
  "Students who arrive late should wait in the corridor.",
  "The workshop has been moved to room fourteen.",
  "Tickets for the evening show are sold at window three.",
  "The bus stop outside the hall has moved one block east.",
  "Group work is allowed only in the room at the back.",
  "Remember to sign the sheet before you leave the lab.",
  "The cafe stops serving hot food at half past four.",
  "A replacement class will be held on Thursday morning.",
  "Please keep your phone on silent during the lecture.",
  "The museum tour begins at the map on the ground floor.",
  "Books left on the desks are collected every evening.",
  "The quiet coach is the last one on this train.",
  "You need a student card to enter the sports hall.",
  "The application form must be sent by Friday noon.",
  "Visitors should take a ticket and wait for their number.",
  "The night gate closes twenty minutes after the last bus.",
  "Please label any food you put in the shared fridge.",
  "The speaking test room is on the second floor.",
  "Rain has delayed the match by one hour.",
  "The new timetable starts on the first of next month.",
  "Chairs in the front row are reserved for guests.",
  "You can renew a book online before the due date.",
  "The clinic does not keep missed appointments open.",
  "Passengers for the airport should change at Central.",
  "The seminar reading is chapter four of the blue book.",
  "Please wipe the bench before the next group arrives.",
  "The gallery is free on the first Thursday evening.",
  "A short break follows the second part of the talk.",
  "The hostel kitchen is closed after eleven at night.",
  "Students may borrow a laptop for three hours.",
  "The train on platform two is the slow service.",
  "Please check the board for a change of classroom.",
  "The fee includes the book and the practice test.",
  "Late work is accepted only with a tutor's note.",
  "The park gates are locked at dusk in winter.",
  "You should save your file before the time ends.",
  "The welcome talk is in the large lecture theatre.",
  "Please queue on the left if you already have a ticket.",
  "The laboratory coats stay on the hooks outside.",
  "A full refund is given if the class is cancelled.",
  "The reading room does not allow food or drink.",
  "Your card will not work until the office activates it.",
  "The afternoon shift starts at one and ends at five.",
  "Please speak to the driver before you take a bicycle.",
  "The results will be posted on the noticeboard tomorrow.",
  "Visitors with a blue ticket can enter through the side door.",
  "The discussion group meets every Monday at four.",
  "Please leave the key at the desk when you finish."
];
const CHARTS = [
  ["Visitors to the city museum", ["Mon", "Tue", "Wed", "Thu", "Fri"], [40, 55, 48, 70, 90], "bar"],
  ["Bikes rented on campus", ["Mon", "Tue", "Wed", "Thu", "Fri"], [30, 28, 36, 44, 22], "line"],
  ["Books returned to the library", ["Week 1", "Week 2", "Week 3", "Week 4"], [80, 95, 70, 110], "bar"],
  ["Cafe meals sold at lunch", ["Mon", "Tue", "Wed", "Thu", "Fri"], [60, 64, 58, 80, 90], "line"],
  ["Late trains at Central", ["Jan", "Feb", "Mar", "Apr"], [12, 9, 15, 7], "bar"],
  ["Students at the writing centre", ["Mon", "Tue", "Wed", "Thu", "Fri"], [18, 22, 16, 30, 25], "line"],
  ["Hostel noise complaints", ["Week 1", "Week 2", "Week 3", "Week 4"], [14, 11, 8, 6], "bar"],
  ["Tickets sold for the gallery", ["Thu", "Fri", "Sat", "Sun"], [40, 70, 120, 100], "line"],
  ["Minutes of bus delay", ["Mon", "Tue", "Wed", "Thu", "Fri"], [6, 8, 5, 12, 9], "bar"],
  ["Lab bookings each day", ["Mon", "Tue", "Wed", "Thu", "Fri"], [20, 24, 28, 22, 18], "line"],
  ["Park visitors by gate", ["North", "East", "South", "West"], [90, 60, 110, 40], "bar"],
  ["Clinic appointments kept", ["Week 1", "Week 2", "Week 3", "Week 4"], [50, 48, 55, 60], "line"],
  ["Language-lab hours used", ["Mon", "Tue", "Wed", "Thu", "Fri"], [15, 18, 22, 19, 25], "bar"],
  ["Pool users before noon", ["Mon", "Tue", "Wed", "Thu", "Fri"], [35, 32, 40, 38, 50], "line"],
  ["Workshop sign-ups", ["Painting", "Repair", "Photo", "Writing"], [24, 18, 30, 22], "bar"]
];
const SITUATIONS = [
  "A classmate missed the group meeting. The group chose Tuesday at 4 and asked everyone to read chapter 4 before then. The classmate asks you what was decided. What would you say?",
  "You are at a cafe. The sandwich you ordered has cheese, which you cannot eat. The server is waiting. What would you say?",
  "Your neighbour is playing music loudly before an exam you have tomorrow morning. You need to ask them to turn it down. What would you say?",
  "A visitor is looking for the library. It is in the building behind you, on the second floor, and the lift is out of order. What would you say?",
  "You borrowed a friend's notes and spilled tea on two pages. You are returning them. What would you say?",
  "You work a shift at the bookshop. A customer wants a course book that is on the reserved shelf. What would you say?",
  "You arrive at a tutorial and the room is locked. Another student is waiting and does not know about the new room, which is room 12. What would you say?",
  "A younger student asks you to explain why the hostel kitchen closes at 11. You know it is because of noise complaints. What would you say?",
  "You are on a group call. One person has not spoken, and the decision is due in two minutes. You want to invite their view. What would you say?",
  "You booked a clinic appointment and now have a class at the same time. You need a later slot on the same day. What would you say?"
];
const SHORTQ = [
  ["What do people usually wear on their feet when they walk outside?", ["shoes", "boots", "footwear", "shoe"]],
  ["What is the person called who looks after patients in a hospital?", ["nurse", "a nurse", "doctor"]],
  ["Which meal do people eat in the middle of the day?", ["lunch", "dinner"]],
  ["What do you call the place where books are borrowed?", ["library", "a library"]],
  ["What falls from clouds when the weather is wet?", ["rain", "water"]],
  ["What is the opposite of expensive?", ["cheap", "inexpensive"]],
  ["What do students sit on in a classroom?", ["chairs", "a chair", "seats", "a seat"]],
  ["What is frozen water called?", ["ice"]],
  ["Which room in a house is used for cooking?", ["kitchen", "the kitchen"]],
  ["What do you call a person who writes books?", ["author", "writer", "an author", "a writer"]],
  ["What shines in the sky during the day?", ["the sun", "sun"]],
  ["What do you use to cut paper?", ["scissors", "a knife", "knife"]],
  ["What is the first day of the weekend for many students?", ["saturday"]],
  ["What do bees make that people eat?", ["honey"]],
  ["What vehicle runs on rails?", ["train", "a train", "tram"]],
  ["What do you call the money you pay to travel on a bus?", ["fare", "a fare", "ticket"]],
  ["What is a young dog called?", ["puppy", "a puppy"]],
  ["Which season comes after winter?", ["spring"]],
  ["What do you drink that comes from cows?", ["milk"]],
  ["What covers a window at night to keep a room dark?", ["curtains", "a curtain", "blinds", "a blind"]],
  ["What do you call the teacher of a university class?", ["lecturer", "professor", "a lecturer", "a professor"]],
  ["What is the colour of snow?", ["white"]],
  ["What do people read that is printed and folded, and comes daily?", ["newspaper", "a newspaper", "paper"]],
  ["What do you call the meal you eat in the morning?", ["breakfast"]],
  ["What device do you use to call a friend who is far away?", ["phone", "a phone", "mobile", "a mobile", "telephone"]]
];
const SWT = [
  ["Campus shops and waste", "The campus cafe used to throw unsold sandwiches away at closing time. It now sells them at half price in the last hour and writes the number left on a board by the door. Waste fell, and the last hour became the busiest. Staff still throw away anything that has been on the shelf all day, because the cafe will not sell food that is no longer fresh.", ["half price", "waste", "last hour"]],
  ["Group marks", "A tutor split the grade for a group project into a shared mark and a short individual note. Students who used to stay quiet began to write their own part of the note. The shared mark still mattered. Groups that met every week scored higher than groups that divided the work and never met.", ["individual", "shared", "every week"]],
  ["Recorded lectures", "The department recorded every lecture and kept the file for two weeks. Students who missed a class could watch it once. Attendance did not fall. The tutor said people still came because the recording had no questions and no chance to ask one.", ["two weeks", "attendance", "question"]],
  ["Quiet coaches", "The morning train marked the last two coaches as quiet. Phones had to stay on silent, and tickets were checked more often there than in the rest of the train. A survey found most riders wanted the rule kept. A smaller group said the coaches were no quieter than the others.", ["quiet", "silent", "survey"]],
  ["Park lights", "The council left the park lights on until midnight instead of 9 pm. More people walked home through the park, and reported incidents on that path fell. The electricity bill rose. The council said the bill was still lower than the cost of one extra night patrol.", ["midnight", "incidents", "patrol"]]
];
const EMAILS = [
  ["Write an email to your tutor. You will miss Thursday's class because of a clinic appointment. Ask what work you should do, and ask whether you may send it on Friday. Write up to 100 words.", ["thursday", "friday"], "Say why you will be away, name Thursday, ask for the work, and ask about Friday."],
  ["Write an email to a classmate. Your group changed the meeting from Monday to Wednesday at 4 in room 12. Ask them to bring the notes from chapter 3. Write up to 100 words.", ["wednesday", "chapter"], "Give the new day, the time or the room, and mention the notes."],
  ["Write an email to the hostel office. The shared kitchen light has failed, and residents cannot see the cooker after dark. Ask for a repair this week. Write up to 100 words.", ["kitchen", "repair"], "Name the kitchen light and ask for a repair."],
  ["Write an email to a bookshop. You ordered a course book last week and it has not arrived. Ask when it will be ready and whether you can collect it on Saturday. Write up to 100 words.", ["book", "saturday"], "Mention the book and Saturday."],
  ["Write an email to a classmate who is new in the city. Offer to show them the library on Tuesday, and tell them to bring a student card. Write up to 100 words.", ["library", "card"], "Mention the library and the student card."]
];
const RW = [
  [["The city ", null, " the night buses after a ", null, " showed they were used most on Fridays. Officials ", null, " the Tuesday trips and ", null, " the Friday service."], [["kept", "threw", "ate", "sang"], ["review", "sandwich", "pencil", "cloud"], ["cut", "boiled", "painted", "forgot"], ["kept", "hid", "tore", "lost"]], [0, 0, 0, 0]],
  [["Students who ", null, " a book late now ", null, " a message the next morning. The library will ", null, " the book until the fine is ", null, "."], [["return", "swim", "bake", "fly"], ["receive", "eat", "build", "tear"], ["hold", "drink", "sing", "drop"], ["paid", "cooked", "sung", "worn"]], [0, 0, 0, 0]],
  [["The clinic asks patients to ", null, " ten minutes early. A missed visit is not ", null, " open. Staff will ", null, " a later time on the ", null, " day if one is free."], [["arrive", "arrive at", "arriving", "arrived"], ["kept", "keeping", "keeps", "keep"], ["offer", "offering", "offered", "offers"], ["same", "samer", "samest", "sameness"]], [0, 0, 0, 0]],
  [["Riders who ", null, " a bicycle to an empty dock ", null, " a small credit. The city ", null, " this was cheaper than ", null, " vans all night."], [["return", "returns", "returning", "returned"], ["earn", "earns", "earning", "earned"], ["said", "say", "saying", "says"], ["running", "run", "ran", "runs"]], [0, 0, 0, 0]],
  [["The museum ", null, " free on the first Thursday, and visits by people under 30 ", null, ". Weekend numbers ", null, " about the same, so the change did not ", null, " the usual crowd."], [["opened", "open", "opens", "opening"], ["rose", "rise", "rising", "risen"], ["stayed", "stay", "staying", "stays"], ["shrink", "shrank", "shrunk", "shrinking"]], [0, 0, 0, 0]],
  [["A firm ", null, " half the cost of a bicycle for staff who ", null, " to work three days a week. The car park was still ", null, " on rainy days, so a shuttle was ", null, "."], [["paid", "pay", "paying", "pays"], ["cycled", "cycle", "cycling", "cycles"], ["full", "fully", "fuller", "fullest"], ["kept", "keep", "keeping", "keeps"]], [0, 0, 0, 0]],
  [["Meters let households ", null, " each day's water use. Average use ", null, " by 18 percent. The biggest savings ", null, " in houses that also had a leak ", null, "."], [["see", "saw", "seen", "seeing"], ["fell", "fall", "fallen", "falling"], ["came", "come", "coming", "comes"], ["repaired", "repair", "repairing", "repairs"]], [0, 0, 0, 0]],
  [["The college let students ", null, " one failed module in the same term. Pass rates on the second ", null, " were higher. Students who failed two modules still had to ", null, " a ", null, "."], [["retake", "retakes", "retook", "retaking"], ["attempt", "attempts", "attempted", "attempting"], ["wait", "waited", "waiting", "waits"], ["year", "yearly", "years'", "year's"]], [0, 0, 0, 0]],
  [["The council ", null, " street-food stalls and required gloves and clean water. Complaints about illness ", null, " over the summer. Prices ", null, " a little, and regular customers said they would ", null, " more for a clean stall."], [["licensed", "license", "licensing", "licenses"], ["fell", "fall", "falling", "fallen"], ["rose", "rise", "rising", "risen"], ["pay", "paid", "paying", "pays"]], [0, 0, 0, 0]],
  [["Quiet coaches ", null, " phones to stay on silent. Tickets were checked more ", null, " there than in the other coaches. Most riders ", null, " the rule to be ", null, "."], [["require", "requires", "required", "requiring"], ["often", "oftener", "oftenly", "oft"], ["wanted", "want", "wanting", "wants"], ["kept", "keep", "keeping", "keeps"]], [0, 0, 0, 0]],
  [["The repair cafe is ", null, " once a month. People stay while the item is ", null, ", so they can see the work. Organisers ", null, " anything that needs a spare part they do not ", null, "."], [["held", "hold", "holding", "holds"], ["fixed", "fix", "fixing", "fixes"], ["refuse", "refuses", "refused", "refusing"], ["have", "has", "had", "having"]], [0, 0, 0, 0]],
  [["Recorded lectures are ", null, " for two weeks. A student who missed class may ", null, " the file once. Attendance did not ", null, ", because the recording had no chance to ", null, " a question."], [["kept", "keep", "keeping", "keeps"], ["watch", "watched", "watching", "watches"], ["fall", "fell", "fallen", "falling"], ["ask", "asked", "asking", "asks"]], [0, 0, 0, 0]],
  [["The bookshop lets students ", null, " shifts on a Sunday app. Shifts that nobody chooses are ", null, " with a small extra payment. The manager said that payment is ", null, " because the board is usually ", null, " by Sunday night."], [["pick", "picks", "picked", "picking"], ["offered", "offer", "offering", "offers"], ["rare", "rarely", "rareness", "rarer"], ["full", "fully", "fuller", "fullest"]], [0, 0, 0, 0]],
  [["Park lights now stay on until ", null, ". More people ", null, " home through the park. Reported incidents ", null, ", even though the electricity bill ", null, "."], [["midnight", "midnights", "midnightly", "midnight's"], ["walked", "walk", "walking", "walks"], ["fell", "fall", "falling", "fallen"], ["rose", "rise", "rising", "risen"]], [0, 0, 0, 0]],
  [["The hostel kitchen ", null, " at 11 pm after noise complaints. A small pantry still ", null, " water and fruit all night. A later vote ", null, " the kitchen rule and ", null, " the pantry hours."], [["closes", "close", "closed", "closing"], ["offers", "offer", "offered", "offering"], ["kept", "keep", "keeping", "keeps"], ["extended", "extend", "extending", "extends"]], [0, 0, 0, 0]],
  [["Volunteers ", null, " clothes and small appliances for free. People ", null, " the broken item and stay while it is fixed. The waiting list is two weeks ", null, ", so a visit needs to be ", null, "."], [["repair", "repairs", "repaired", "repairing"], ["bring", "brings", "brought", "bringing"], ["long", "longer", "longest", "longly"], ["booked", "book", "booking", "books"]], [0, 0, 0, 0]],
  [["The gallery opens late on the first ", null, " of the month. Tickets for that evening are ", null, ". Visitors under 30 ", null, " more often, while weekend numbers ", null, " about the same."], [["Thursday", "Thursday's", "Thursdays'", "Thursdayly"], ["free", "freely", "freedom", "freer"], ["came", "come", "coming", "comes"], ["stayed", "stay", "staying", "stays"]], [0, 0, 0, 0]],
  [["A reading app helped beginners ", null, " more words. It did not help them ", null, " any faster. Teachers said speaking still ", null, " a person to ", null, " back."], [["recognise", "recognises", "recognised", "recognising"], ["speak", "spoke", "spoken", "speaking"], ["needed", "need", "needing", "needs"], ["answer", "answered", "answering", "answers"]], [0, 0, 0, 0]],
  [["Night buses were ", null, " to get late workers home. They were fullest after midnight on ", null, ". The city cut the empty ", null, " trips and kept the busy ", null, "."], [["introduced", "introduce", "introducing", "introduces"], ["Fridays", "Friday's", "Fridays'", "Fridayly"], ["Tuesday", "Tuesdays'", "Tuesday's", "Tuesdayly"], ["ones", "one", "once", "one's"]], [0, 0, 0, 0]],
  [["Households with a meter could ", null, " each day's water use on a phone. Use fell most where a leak was also ", null, ". The neighbour scheme did that repair for ", null, ", which kept the cost ", null, "."], [["see", "saw", "seen", "seeing"], ["fixed", "fix", "fixing", "fixes"], ["free", "freely", "freedom", "freer"], ["down", "downed", "downing", "downs"]], [0, 0, 0, 0]],
  [["The train company ", null, " the last two coaches as quiet. Riders had to keep phones on ", null, ". Staff checked tickets more often in ", null, " coaches than in the ", null, " of the train."], [["marked", "mark", "marking", "marks"], ["silent", "silently", "silence", "silenter"], ["those", "that", "these", "them"], ["rest", "rested", "resting", "rests"]], [0, 0, 0, 0]],
  [["Students pick bookshop shifts on a ", null, " app. Any shift still empty on Monday is offered with extra ", null, ". Most weeks the board is full by Sunday ", null, ", so the extra pay is ", null, "."], [["Sunday", "Sunday's", "Sundays'", "Sundayly"], ["pay", "paid", "paying", "pays"], ["night", "nightly", "nights'", "night's"], ["rare", "rarely", "rareness", "rarer"]], [0, 0, 0, 0]],
  [["The college recorded lectures so a student who was ", null, " could watch once. The file stayed online for two ", null, ". People still ", null, " class because they could not ask a ", null, " on the recording."], [["absent", "absently", "absence", "absenting"], ["weeks", "week", "weekly", "week's"], ["attended", "attend", "attending", "attends"], ["question", "questions", "questioned", "questioning"]], [0, 0, 0, 0]],
  [["Bike-share docks were full in the ", null, " and empty by evening. Vans moved bicycles overnight, which added ", null, " and traffic. A credit for returning a bike to an empty dock ", null, " much of that ", null, "."], [["morning", "mornings'", "morning's", "morningly"], ["cost", "costed", "costing", "costs"], ["replaced", "replace", "replacing", "replaces"], ["work", "worked", "working", "works"]], [0, 0, 0, 0]],
  [["Free museum evenings were aimed at people under ", null, ". The slots filled by 6 pm, so a booking page was ", null, " to stop the rooms becoming too ", null, ". Weekend visits stayed about the ", null, "."], [["30", "30s", "30th", "30's"], ["added", "add", "adding", "adds"], ["crowded", "crowd", "crowding", "crowds"], ["same", "samer", "samest", "sameness"]], [0, 0, 0, 0]]
];
const READ_FIB = [
  [["Please ", null, " the form before you leave the desk."], [["sign", "swim", "bake", "fly"]], [0]],
  [["The last bus ", null, " the campus at 11.40."], [["leaves", "leaf", "lefts", "leaving"]], [0]],
  [["Group talk is allowed only in the room at the ", null, "."], [["back", "bake", "bark", "bank"]], [0]],
  [["A late book starts to collect a fine the next ", null, "."], [["morning", "mourning", "moon", "more"]], [0]],
  [["Visitors should take a numbered ", null, " and wait."], [["ticket", "thicket", "ticker", "tick"]], [0]],
  [["The quiet rule applies to the last two ", null, "."], [["coaches", "coats", "coasts", "codes"]], [0]],
  [["Please ", null, " headphones to the box by the door."], [["return", "retire", "repeat", "review"]], [0]],
  [["Indoor shoes are ", null, " on the sports courts."], [["required", "repaired", "reported", "removed"]], [0]],
  [["The file is kept online for two ", null, "."], [["weeks", "works", "walks", "wakes"]], [0]],
  [["Unlabelled food is cleared on ", null, " evening."], [["Sunday", "sunny", "sudden", "sound"]], [0]],
  [["The planet show lasts twenty ", null, "."], [["minutes", "miners", "minors", "mirrors"]], [0]],
  [["A reserved book is held until ", null, "."], [["Friday", "fried", "friendly", "frost"]], [0]],
  [["Please stand behind the yellow ", null, "."], [["line", "lion", "loan", "lane"]], [0]],
  [["The kitchen closes after ", null, " at night."], [["eleven", "even", "event", "enter"]], [0]],
  [["Flash photography is not allowed ", null, "."], [["upstairs", "upside", "upward", "upset"]], [0]],
  [["The fee includes the book and the practice ", null, "."], [["test", "tent", "text", "rest"]], [0]],
  [["Chairs in the front ", null, " are reserved."], [["row", "raw", "road", "rope"]], [0]],
  [["Please wipe the bench for the next ", null, "."], [["group", "grape", "grip", "grass"]], [0]],
  [["The results will be posted ", null, "."], [["tomorrow", "together", "towards", "total"]], [0]],
  [["Save your file before the time ", null, "."], [["ends", "eats", "earns", "edits"]], [0]]
];
const REORDER = [
  ["The college opened a small repair desk in March.", "In the first month, students brought more broken laptops than the desk could handle.", "The college then added two afternoon volunteers.", "By June, most laptops were returned within a week."],
  ["The library stopped charging a daily fine for late course books.", "In the next year, more of those books came back on time.", "Staff spent less time arguing about payments.", "Rare journals still carry a fine because they are hard to replace."],
  ["The city marked two coaches on the morning train as quiet.", "Phones in those coaches had to stay on silent.", "A survey later asked riders whether the rule should stay.", "Most riders asked the railway to keep it."],
  ["The campus cafe used to throw sandwiches away at closing time.", "It then sold the last sandwiches at half price.", "The last hour became the busiest part of the day.", "Food that had been out all day was still thrown away."],
  ["The hostel kitchen closed at 11 after noise complaints.", "Residents could still use a small pantry for water and fruit.", "A vote the next month kept the 11 pm rule.", "The pantry was then opened for the whole night."],
  ["Meters were fitted so households could see each day's water use.", "Average use fell in the first hot season.", "A neighbour team also repaired leaks for free.", "Houses with both a meter and a repair saved the most."],
  ["The museum opened free on the first Thursday evening.", "Visits from people under 30 rose.", "Those evening slots were full by 6 pm.", "The museum added a booking page so the rooms would not be overcrowded."],
  ["A firm offered to pay half the cost of a bicycle.", "Staff had to ride to work at least three days a week.", "Within a year, a third of the staff had joined.", "A small shuttle stayed for people who could not cycle."],
  ["The department recorded every lecture.", "Each file was kept for two weeks.", "Students who missed a class could watch it once.", "Attendance stayed steady because the recording could not answer questions."],
  ["The council licensed street-food stalls.", "Gloves and clean water became a condition of the licence.", "Complaints about illness fell the following summer.", "Regular customers said they would pay a little more for a clean stall."]
];
const READ_PASSAGES = [
  ["Night buses", "Several cities now run buses through the night on the busiest routes. The aim is to get hospital staff and airport workers home after the last train. A review found the buses fullest after midnight on Fridays, and nearly empty on Tuesdays. The city kept the Friday service and cut the Tuesday trips.", "Why were the night buses introduced?", ["To get late workers home", "To replace every train", "To close the airport", "To raise weekend fares"], 0],
  ["Library fines", "The university library stopped charging a daily fine for ordinary course books. In the next year, more of those books came back, and staff spent less time on payment disputes. A few rare journals still need a fine, because they cannot be replaced quickly.", "What still carries a fine?", ["Rare journals", "Ordinary course books", "Every borrowed item", "Staff meals"], 0],
  ["Language apps", "A college asked beginners to practise vocabulary on a phone app for ten minutes a day. After six weeks they recognised more words than a class that only used the textbook. The app did not help them speak any faster. Teachers said speaking still needed a person to answer.", "What did the app improve?", ["Recognising words", "Speaking speed", "Handwriting", "Exam timing"], 0],
  ["Street food", "The council licensed street-food stalls and required gloves and clean water. Complaints about illness fell over the following summer. Prices went up slightly. Regular customers said they were willing to pay more if the stall looked clean.", "What did the council require?", ["Gloves and clean water", "Lower prices", "Fewer recipes", "A new market building"], 0],
  ["Museum nights", "The city museum opened free on the first Thursday evening of each month. Visits from people under 30 rose, while weekend numbers stayed about the same. The evening slots filled by 6 pm, so the museum added a booking page.", "Who visited more often?", ["People under 30", "Weekend families only", "Staff from other museums", "School groups in the morning"], 0],
  ["Bike docks", "Commuters found the bike docks full in the morning and empty by evening. The operator moved bicycles overnight in vans, which added cost and traffic. In the second phase, riders who returned a bike to a nearly empty dock earned a small credit. Riders then did much of the work the vans had done.", "What was the credit for?", ["Returning a bike to an empty dock", "Buying a second bicycle", "Parking a car", "Riding every day of the year"], 0],
  ["Repair cafe", "Once a month, volunteers repair clothes and small appliances for free in the town hall. People bring the broken item and stay while it is fixed, so they can see the repair. The waiting list is two weeks long. Organisers refuse anything that needs a spare part they do not already have.", "What will organisers not accept?", ["Items needing a spare part they do not have", "Torn clothes", "Small appliances", "Anything a volunteer can fix that day"], 0],
  ["Recorded lectures", "The department recorded every lecture and kept the file for two weeks. Students who missed a class could watch it once. Attendance did not fall. The tutor said people still came because the recording had no questions and no chance to ask one.", "How long was a recording kept?", ["Two weeks", "One day", "A whole year", "Until the student deleted it"], 0],
  ["Water meters", "Meters were fitted in a dry district, and households could see each day's use on a phone. Average use fell by 18 percent in the first hot season. A neighbour scheme repaired leaks for free. The biggest savings came from houses that had both a meter and a repair.", "What fell by 18 percent?", ["Average water use", "The number of houses", "Rainfall", "The price of phones"], 0],
  ["Quiet coaches", "The morning train marked the last two coaches as quiet. Phones had to stay on silent, and tickets were checked more often there than in the rest of the train. Most riders wanted the rule kept. A smaller group said those coaches were no quieter than the others.", "What was the rule?", ["Phones on silent", "No tickets", "No seating", "Free travel"], 0]
];
const MCM = [
  ["The campus cafe sells leftover sandwiches at half price in the last hour and writes the number left on a board. Waste fell. Food that has been out all day is still thrown away.", "Which two statements match the passage?", ["Leftover sandwiches are cheaper in the last hour.", "Food left out all day is still thrown away.", "Every sandwich is now free.", "The cafe closed the last hour."], [0, 1]],
  ["The library stopped daily fines for ordinary course books, and more of those books came back. Rare journals still have a fine because they are hard to replace.", "Which two statements match the passage?", ["Ordinary course books no longer have a daily fine.", "Rare journals can still be fined.", "Every fine in the library was cancelled.", "Students must buy the journals."], [0, 1]],
  ["Night buses were fullest after midnight on Fridays and nearly empty on Tuesdays. The city kept Friday and cut Tuesday.", "Which two statements match the passage?", ["Friday night buses were kept.", "Tuesday trips were cut.", "The buses replaced every train.", "Tuesday became the busiest night."], [0, 1]],
  ["Riders earned a credit for returning a bike to an empty dock. Vans had been moving bikes overnight, which added traffic.", "Which two statements match the passage?", ["A credit was paid for filling an empty dock.", "Overnight vans added traffic.", "The docks were removed.", "Riders were banned from the station."], [0, 1]],
  ["Park lights stayed on until midnight. More people walked that path, and reported incidents fell. The bill was still lower than one extra night patrol.", "Which two statements match the passage?", ["The lights stayed on later.", "Reported incidents on the path fell.", "The patrol cost less than the bill.", "The park was closed at dusk."], [0, 1]]
];
const LISTEN = {
  sst: [
    ["The city tried night buses for hospital staff and airport workers. Counters on the buses showed the fullest trips were after midnight on Fridays. Tuesday trips were nearly empty, so the city kept Friday and cut Tuesday. Drivers were asked to call out each stop because the night platforms were poorly signed.", ["friday", "tuesday", "stop"]],
    ["A tutor split a group grade into a shared mark and a short note from each student. Quiet students began to write their own note. Groups that met every week still scored higher than groups that never met. The tutor kept the shared mark because the project was still a group task.", ["shared", "note", "week"]],
    ["The library ended daily fines on ordinary course books. More of those books came back the next year, and staff spent less time on disputes. Rare journals still have a fine. The desk now sends a message the morning after a book is late.", ["fine", "journals", "message"]],
    ["Bike docks filled in the morning and emptied by evening. Vans that moved the bikes added cost and traffic. A small credit for returning a bike to an empty dock led riders to do much of that moving themselves within a few months.", ["docks", "vans", "credit"]],
    ["The museum opened free on the first Thursday evening. More people under 30 came, and weekend numbers stayed about the same. The free slots were full by 6 pm, so the museum added a booking page to keep the rooms from becoming too crowded.", ["thursday", "weekend", "booking"]]
  ],
  mcm: [
    ["The hostel closed the shared kitchen at 11 after noise complaints. A pantry for water and fruit stayed open all night. A vote kept the kitchen rule and extended the pantry to 24 hours.", "Which two points did you hear?", ["The kitchen closes at 11.", "The pantry stays open all night.", "The whole hostel now closes at 9.", "The vote removed every rule."], [0, 1]],
    ["The bookshop lets students pick shifts on a Sunday app. Empty shifts are offered with a small extra payment. The manager said that payment is rare because the board is usually full by Sunday night.", "Which two points did you hear?", ["Shifts are picked on a Sunday app.", "Extra pay is rare.", "Students must work every morning.", "The bookshop closed on Sunday."], [0, 1]],
    ["Street-food stalls now need a licence, gloves, and clean water. Complaints about illness fell. Prices rose a little, and regular customers said they would pay more for a clean stall.", "Which two points did you hear?", ["Stalls need gloves and clean water.", "Illness complaints fell.", "Prices were cut in half.", "The stalls were banned."], [0, 1]],
    ["A firm paid half the cost of a bicycle for staff who rode three days a week. A third of the staff joined within a year. The car park was still full in the rain, so a shuttle was kept.", "Which two points did you hear?", ["The firm paid half the bicycle cost.", "A shuttle was kept for rainy days.", "Cars were banned from the site.", "Nobody joined the scheme."], [0, 1]],
    ["Recorded lectures stay online for two weeks, and a student may watch a missed class once. Attendance did not fall. The tutor said people still came because they could not ask a question on the recording.", "Which two points did you hear?", ["Files stay online for two weeks.", "Attendance did not fall.", "Lectures were cancelled.", "Students were barred from the room."], [0, 1]]
  ],
  blanks: [
    ["The library closes at eight on Friday.", ["The library ", null, " at eight on ", null, "."], ["closes", "friday"]],
    ["Please return the headphones to the box.", ["Please ", null, " the headphones to the ", null, "."], ["return", "box"]],
    ["The workshop has moved to room fourteen.", ["The workshop has ", null, " to room ", null, "."], ["moved", "fourteen"]],
    ["Group work is allowed only at the back.", ["Group work is ", null, " only at the ", null, "."], ["allowed", "back"]],
    ["The clinic will not keep a missed visit.", ["The clinic will not ", null, " a missed ", null, "."], ["keep", "visit"]],
    ["Tickets for the show are sold at window three.", ["Tickets for the show are ", null, " at window ", null, "."], ["sold", "three"]],
    ["The night gate closes after the last bus.", ["The night gate ", null, " after the last ", null, "."], ["closes", "bus"]],
    ["Please label food in the shared fridge.", ["Please ", null, " food in the shared ", null, "."], ["label", "fridge"]],
    ["The results will be posted tomorrow morning.", ["The results will be ", null, " tomorrow ", null, "."], ["posted", "morning"]],
    ["Save the file before the time ends.", ["Save the ", null, " before the time ", null, "."], ["file", "ends"]]
  ],
  mcs: [
    ["The speaking test room is on the second floor, next to the language lab.", "Where is the speaking test room?", ["On the second floor", "In the basement", "At the bus stop", "Inside the cafe"], 0],
    ["The 8.15 train leaves from platform two and stops at Central before the airport.", "Which platform does the 8.15 leave from?", ["Platform two", "Platform five", "The side gate", "Window three"], 0],
    ["Court two is closed at noon for cleaning, but court one stays open.", "Which court is closed at noon?", ["Court two", "Court one", "The swimming lane", "The library"], 0],
    ["The welcome talk is in the large lecture theatre at ten, not in room 12.", "Where is the welcome talk?", ["In the large lecture theatre", "In room 12", "At the hostel gate", "On the night bus"], 0],
    ["A full refund is given only if the class is cancelled by the college.", "When is a full refund given?", ["If the college cancels the class", "If a student is late", "If the book is heavy", "If the room is warm"], 0]
  ],
  missing: [
    ["Please return the books to the", ["desk", "river", "cloud", "piano"], 0],
    ["The last train leaves from platform", ["two", "purple", "soup", "quiet"], 0],
    ["Remember to bring a student", ["card", "weather", "song", "forest"], 0],
    ["The kitchen closes at", ["eleven", "yellow", "softly", "bicycle"], 0],
    ["Your tutorial is in room", ["twelve", "happily", "sugar", "monday"], 0]
  ],
  highlight: [
    ["The library opens at nine on Monday.", ["The", "library", "closes", "at", "nine", "on", "Sunday."], [2, 6]],
    ["Please leave the key at the front desk.", ["Please", "take", "the", "key", "at", "the", "side", "desk."], [1, 6]],
    ["The seminar has moved to Thursday morning.", ["The", "seminar", "has", "ended", "on", "Thursday", "morning."], [3, 4]],
    ["Group talk is allowed only in room two.", ["Group", "talk", "is", "banned", "only", "in", "room", "two."], [3]],
    ["The night bus leaves the campus at 11.40.", ["The", "night", "bus", "arrives", "at", "the", "campus", "at", "11.40."], [3]],
    ["Students may borrow a laptop for three hours.", ["Students", "may", "buy", "a", "laptop", "for", "three", "hours."], [2]],
    ["The gallery is free on the first Thursday.", ["The", "gallery", "is", "closed", "on", "the", "first", "Thursday."], [3]],
    ["Wet umbrellas stay at the entrance.", ["Wet", "umbrellas", "stay", "in", "the", "cafe."], [3, 5]],
    ["The fee includes the book and the test.", ["The", "fee", "excludes", "the", "book", "and", "the", "test."], [2]],
    ["Chairs in the front row are reserved for guests.", ["Chairs", "in", "the", "back", "row", "are", "reserved", "for", "guests."], [3]]
  ],
  dictation: [
    "The seminar has been moved to Thursday.",
    "Please check the board for a new room.",
    "The reading room does not allow food.",
    "Your card will work after the office activates it.",
    "The afternoon shift ends at five.",
    "A short break follows the second talk.",
    "Late work needs a note from the tutor.",
    "The park gates are locked at dusk.",
    "Visitors with a blue ticket use the side door.",
    "The discussion group meets on Monday.",
    "Please leave the key at the desk.",
    "The welcome talk starts at ten.",
    "Save your work before the time ends.",
    "The quiet coach is at the back of the train.",
    "Books on the red shelf are reserved."
  ]
};

function ptePaper(n) {
  const i = n - 1;
  const speaking = [];
  for (let k = 0; k < 6; k++) speaking.push({ kind: "speak", task: "Read Aloud", prep: 35, seconds: 40, text: raText(RA_ROWS[i * 6 + k]), hint: "Read the text aloud." });
  for (let k = 0; k < 10; k++) speaking.push({ kind: "listen-speak", task: "Repeat Sentence", seconds: 15, audio: REPEAT[i * 10 + k], hint: "Listen, then repeat the sentence once." });
  for (let k = 0; k < 3; k++) speaking.push(chartItem.apply(null, CHARTS[i * 3 + k]));
  for (let k = 0; k < 2; k++) speaking.push({ kind: "speak", task: "Respond to a Situation", prep: 10, seconds: 40, text: SITUATIONS[i * 2 + k], hint: "Say what you would say. You have 40 seconds." });
  for (let k = 0; k < 5; k++) {
    const row = SHORTQ[i * 5 + k];
    speaking.push({ kind: "listen-speak", task: "Answer Short Question", seconds: 20, audio: row[0], answers: row[1], hint: "Listen, then say the answer. You can also type it in the box." });
  }
  const sw = SWT[i];
  const em = EMAILS[i];
  const writing = [
    { kind: "write", task: "Summarize Written Text", seconds: 600, min: 5, max: 75, passage: sw[1], prompt: "Write a one-sentence summary of the text in up to 75 words.", keys: sw[2], hint: "One sentence. Include the main change and its result." },
    { kind: "write", task: "Write Email", seconds: 540, min: 30, max: 100, prompt: em[0], keys: em[1], hint: em[2] }
  ];
  const reading = [];
  for (let k = 0; k < 5; k++) {
    const row = RW[i * 5 + k];
    reading.push(fib("Reading & Writing FIB", row[0], row[1], row[2]));
  }
  const multi = MCM[i];
  const multiSpin = shuffleOpts(multi[2], multi[3]);
  reading.push({ kind: "multi", task: "Multiple Choice, Multiple", passage: multi[0], q: multi[1], options: multiSpin.options, answers: multiSpin.answers });
  for (let k = 0; k < 2; k++) reading.push(reorder("Re-order Paragraph", REORDER[i * 2 + k]));
  for (let k = 0; k < 4; k++) {
    const row = READ_FIB[i * 4 + k];
    reading.push(fib("Fill in the Blanks (Reading)", row[0], row[1], row[2]));
  }
  const single = READ_PASSAGES[i];
  reading.push(mcq("Multiple Choice, Single", single[2], single[3][single[4]], single[3].filter((_, idx) => idx !== single[4]), { passage: single[1] }));
  const listening = [];
  const sst = LISTEN.sst[i];
  listening.push({ kind: "listen-write", task: "Summarize Spoken Text", seconds: 480, audio: sst[0], min: 40, max: 100, keys: sst[1], prompt: "Summarize the talk in 40 to 100 words." });
  const lm = LISTEN.mcm[i];
  const lmSpin = shuffleOpts(lm[2], lm[3]);
  listening.push({ kind: "listen-multi", task: "Multiple Choice, Multiple", audio: lm[0], q: lm[1], options: lmSpin.options, answers: lmSpin.answers });
  for (let k = 0; k < 2; k++) {
    const row = LISTEN.blanks[i * 2 + k];
    listening.push({ kind: "listen-blank", task: "Fill in the Blanks (Type In)", audio: row[0], chunks: row[1], answers: row[2] });
  }
  const mcs = LISTEN.mcs[i];
  const mcsSpin = shuffleOpts(mcs[2], [mcs[3]]);
  listening.push({ kind: "listen-single", task: "Multiple Choice, Single", audio: mcs[0], q: mcs[1], options: mcsSpin.options, answer: mcsSpin.answers[0] });
  const miss = LISTEN.missing[i];
  const missSpin = shuffleOpts(miss[1], [miss[2]]);
  listening.push({ kind: "listen-single", task: "Select Missing Word", audio: miss[0], q: "Choose the word that ends what you heard.", options: missSpin.options, answer: missSpin.answers[0] });
  for (let k = 0; k < 2; k++) {
    const row = LISTEN.highlight[i * 2 + k];
    listening.push({ kind: "highlight", task: "Highlight Incorrect Words", audio: row[0], words: row[1], wrong: row[2] });
  }
  for (let k = 0; k < 3; k++) {
    const line = LISTEN.dictation[i * 3 + k];
    listening.push({ kind: "listen-type", task: "Write From Dictation", seconds: 60, audio: line, answers: [line], hint: "Type the sentence you heard." });
  }
  return {
    title: "PTE · Full mock " + n,
    short: "Full length · Academic and Core",
    minutes: 135,
    flow: true,
    note: "PTE Academic and PTE Core use the same question types on this desk. The full test is 2 hours 15 minutes. Listening is read aloud by this device. Speaking uses your microphone. The score is a practice estimate.",
    parts: [
      { id: "speaking", label: "Speaking", minutes: 36, intro: "Each speaking task has its own timer.", items: speaking },
      { id: "writing", label: "Writing", minutes: 20, intro: "Summarize the text, then write the email.", items: writing },
      { id: "reading", label: "Reading", minutes: 32, intro: "Reading is one block. Move through the tasks at your own pace until the part timer ends.", items: reading },
      { id: "listening", label: "Listening", minutes: 36, intro: "Listen, then answer. You can show the text if the audio does not play.", items: listening }
    ]
  };
}

const CENTRES = [
  { place: "Northside Community Centre", event: "photography workshop", day: "Saturday", tutor: "Mira Sen", time: "10 am", end: "1 pm", room: "Room B", fee: "450 rupees", name: "Anita Deshmukh", phone: "9841 220 675", bring: "a notebook" },
  { place: "Harbour Arts Club", event: "ceramics class", day: "Sunday", tutor: "Leo Park", time: "2 pm", end: "5 pm", room: "Studio 1", fee: "600 rupees", name: "Rohit Shah", phone: "9811 440 218", bring: "an old shirt" },
  { place: "West Library Hall", event: "study-skills talk", day: "Wednesday", tutor: "Nina Paul", time: "6 pm", end: "7.30 pm", room: "Hall C", fee: "free", name: "Sara Iqbal", phone: "9803 115 902", bring: "a student card" },
  { place: "Hill Sports Club", event: "beginner swim lesson", day: "Friday", tutor: "Adam Cole", time: "7 am", end: "8 am", room: "Lane 3", fee: "300 rupees", name: "Meera Das", phone: "9847 660 114", bring: "a towel" },
  { place: "Cedar Community Kitchen", event: "bread workshop", day: "Thursday", tutor: "Helen Ortiz", time: "11 am", end: "2 pm", room: "Kitchen A", fee: "500 rupees", name: "Kabir Menon", phone: "9822 019 334", bring: "a container" }
];
function listenForm(c) {
  const audio = `Receptionist: Good morning, ${c.place}, how can I help? Caller: I would like to book the ${c.event}. Receptionist: The ${c.event} is on ${c.day}, with ${c.tutor}. It runs from ${c.time} to ${c.end}, in ${c.room}. The fee is ${c.fee}. Caller: My name is ${c.name}. My phone number is ${c.phone}. Receptionist: Please bring ${c.bring}. You can pay on the day.`;
  const qs = [
    ["type", "What is the name of the centre?", [c.place]],
    ["type", "Which event does the caller book?", [c.event]],
    ["type", "On which day is it held?", [c.day]],
    ["type", "Who is the tutor?", [c.tutor]],
    ["type", "What time does it start?", [c.time]],
    ["type", "What time does it end?", [c.end]],
    ["type", "Which room or lane is it in?", [c.room]],
    ["type", "What is the fee?", [c.fee, c.fee.replace(" rupees", ""), "free"]],
    ["type", "What is the caller's phone number?", [c.phone]],
    ["type", "What should the caller bring?", [c.bring]]
  ];
  return {
    audio, items: qs.map(row => ({ kind: "type", task: "Listening form", group: "L1", q: row[1], answers: row[2], audio }))
  };
}
const TALKS = [
  { title: "Riverside Park", facts: [["The park opens at", "7 am", ["6 am", "8 am", "9 am"]], ["Dogs must stay on a lead near the", "playground", ["lake", "cafe", "gate"]], ["Cycling is allowed only on the", "outer path", ["grass", "bridge", "playground"]], ["The cafe closes at", "4 pm", ["2 pm", "6 pm", "8 pm"]], ["Boats can be hired from", "the north jetty", ["the cafe", "the playground", "the car park"]], ["A ranger walk starts at", "11 am", ["9 am", "1 pm", "5 pm"]], ["The walk lasts", "40 minutes", ["20 minutes", "90 minutes", "all day"]], ["Lost property is kept at", "the ranger hut", ["the cafe", "the jetty", "the gate"]], ["The gates lock at", "dusk", ["noon", "midnight", "8 am"]], ["The car park is free for", "the first hour", ["all day", "members only", "ten minutes"]]] },
  { title: "City Museum", facts: [["The museum opens on weekdays at", "10 am", ["8 am", "9 am", "noon"]], ["The planet show lasts", "20 minutes", ["10 minutes", "one hour", "all afternoon"]], ["Tickets for the show are sold at", "the globe desk", ["the cafe", "the cloakroom", "the exit"]], ["Flash photography is", "not allowed upstairs", ["free everywhere", "required", "only for staff"]], ["Bags larger than a laptop go to", "the cloakroom", ["the cafe", "the yard", "the library"]], ["The free evening is the first", "Thursday", ["Monday", "Saturday", "Sunday"]], ["That evening is full by", "6 pm", ["noon", "8 pm", "10 pm"]], ["School groups enter through", "the side door", ["the roof", "the cafe", "the shop"]], ["The shop closes", "15 minutes before the museum", ["at lunch", "on the hour", "with the cafe"]], ["The cafe is on", "the ground floor", ["the roof", "the basement", "the top floor"]]] },
  { title: "Harbour Market", facts: [["The market opens at", "8 am", ["6 am", "10 am", "noon"]], ["Fish stalls close at", "1 pm", ["11 am", "3 pm", "5 pm"]], ["The busiest day is", "Saturday", ["Tuesday", "Monday", "Thursday"]], ["Rubbish must be taken by", "the stallholder", ["the council at noon", "the shoppers", "the bus driver"]], ["The information tent is beside", "the fountain", ["the river", "the car park", "the bridge"]], ["A cooking demo starts at", "11.30", ["9 am", "2 pm", "4 pm"]], ["The demo lasts", "25 minutes", ["5 minutes", "two hours", "all day"]], ["Card payment is available at", "the fruit stalls", ["none of the stalls", "the fountain", "the bus"]], ["The last bus from the square is at", "6.40", ["5 pm", "7.30", "9 pm"]], ["Lost children should be taken to", "the steward in the yellow vest", ["any stall", "the bus", "the bridge"]]] },
  { title: "West Pool", facts: [["The pool opens at", "6.30 am", ["5 am", "8 am", "9 am"]], ["Lessons use the slow lane until", "10 am", ["8 am", "noon", "2 pm"]], ["The diving board closes in", "bad weather", ["winter only", "the morning", "August"]], ["A family session starts at", "2 pm on Sunday", ["9 am on Monday", "6 pm on Friday", "noon on Wednesday"]], ["Goggles are sold at", "the pool office", ["the cafe", "the bus stop", "the library"]], ["Lockers take", "a five-rupee coin", ["a card only", "no payment", "a key from home"]], ["The cafe serves until", "5 pm", ["noon", "7 pm", "9 pm"]], ["The water is checked every", "two hours", ["ten minutes", "day", "week"]], ["Swim hats are required for", "lessons", ["everyone all day", "staff only", "the cafe"]], ["The last entry is", "45 minutes before closing", ["at closing", "at noon", "on the hour"]]] },
  { title: "Hill Library", facts: [["The library opens at", "9 am", ["7 am", "8 am", "10 am"]], ["Study rooms can be booked for", "two hours", ["ten minutes", "all day", "one day"]], ["A room not claimed in 15 minutes is", "released", ["locked all day", "given to staff", "closed for a week"]], ["Silent study is on", "the top floor", ["the ground floor", "the cafe", "the steps"]], ["Group talk is only in", "room 2", ["the top floor", "the entrance", "the yard"]], ["Printing costs", "two rupees a page", ["nothing", "ten rupees a page", "a weekly fee"]], ["The free workshop is on", "Wednesday at 6", ["Monday at 9", "Friday at noon", "Sunday at 8"]], ["Late books are fined from", "the next morning", ["the same hour", "the next year", "never"]], ["The cafe inside closes at", "4 pm", ["noon", "6 pm", "8 pm"]], ["Borrowers need", "a reader's card", ["a bus ticket", "a letter", "nothing"]]] }
];
function listenTalk(t) {
  const audio = t.title + ". " + t.facts.map(f => f[0] + " " + f[1] + ".").join(" ");
  const items = t.facts.map(f => mcq("Listening", f[0] + "?", f[1], f[2], { audio, group: "L2" }));
  items.forEach(item => { item.task = "Listening talk"; });
  return { audio, items };
}
const DISCUSS = [
  { audio: "Mina and Arun are choosing a topic for a group presentation. Mina wants to present the night-bus review because the numbers are already in the article. Arun prefers the bike-share credit, but he agrees the bus data is clearer. They decide on the night buses, with Mina explaining the Friday and Tuesday figures and Arun explaining why the Tuesday trips were cut. They will meet on Tuesday at 4 in room 12 and read chapter 4 before then. The slides are due on Thursday.", qs: [["What topic do they choose?", "Night buses", ["Bike-share only", "The museum", "The hostel kitchen"]], ["Who explains the Friday and Tuesday figures?", "Mina", ["Arun", "The tutor", "A driver"]], ["Who explains why Tuesday trips were cut?", "Arun", ["Mina", "The librarian", "Nobody"]], ["Which data does Mina say is already available?", "The numbers in the article", ["A new survey", "Photos of the docks", "A bus ticket"]], ["What does Arun prefer at first?", "The bike-share credit", ["The night buses", "A cooking demo", "The pool"]], ["When will they meet?", "Tuesday at 4", ["Monday at 9", "Friday at noon", "Sunday at 8"]], ["Where will they meet?", "Room 12", ["The cafe", "Platform two", "The park"]], ["What must they read before the meeting?", "Chapter 4", ["Chapter 1", "The newspaper", "Nothing"]], ["When are the slides due?", "Thursday", ["Tuesday", "Saturday", "Next month"]], ["Why do they drop Arun's first idea?", "The bus data is clearer", ["The tutor banned it", "The room was locked", "The article was missing"]]] },
  { audio: "Leela and Noah are planning a stall for the college fair. Leela wants to sell used course books. Noah thinks a repair desk for bags and headphones will draw more people, and he has two volunteers. They agree to do both: books on the left of the table and repairs on the right. The fair is on Saturday from 11 to 3 in the main quad. They need a cash box and a sign. Leela will email the volunteer list tonight. Unsold books will go to the library on Monday.", qs: [["What does Leela want to sell?", "Used course books", ["Food", "Tickets", "Bikes"]], ["What does Noah want to repair?", "Bags and headphones", ["Bicycles", "Laptops only", "Shoes"]], ["How many volunteers does Noah have?", "Two", ["None", "Ten", "One"]], ["Where will the books sit?", "On the left of the table", ["On the right", "In the library", "At the gate"]], ["Where is the fair?", "In the main quad", ["In room 12", "At the station", "In the pool"]], ["Which day is the fair?", "Saturday", ["Monday", "Wednesday", "Friday"]], ["What time does it start?", "11", ["9", "1", "4"]], ["What time does it end?", "3", ["Noon", "5", "7"]], ["Who emails the volunteers?", "Leela", ["Noah", "The tutor", "The library"]], ["What happens to unsold books?", "They go to the library on Monday", ["They are thrown away", "They stay on the stall", "They are sold online"]]] },
  { audio: "Priya and Chris are reviewing a field-trip plan. The trip to the harbour market is on Friday. The bus leaves the campus stop at 8.15 and returns at 1. Students should bring a notebook and a bottle of water. Priya will count heads before the bus moves. Chris will book the information tent for a 20-minute talk with a stallholder. The talk is at 11. Anyone who misses the bus must call Chris and take the 9 am public bus. Lunch is not included.", qs: [["Where is the trip?", "The harbour market", ["The museum", "The pool", "The park"]], ["Which day is it?", "Friday", ["Saturday", "Monday", "Sunday"]], ["What time does the campus bus leave?", "8.15", ["7 am", "9 am", "Noon"]], ["What time does it return?", "1", ["11", "3", "5"]], ["What should students bring besides a notebook?", "A bottle of water", ["A camera", "A tent", "A fee"]], ["Who counts the students?", "Priya", ["Chris", "The driver", "A stallholder"]], ["Who books the talk?", "Chris", ["Priya", "The library", "The driver"]], ["How long is the talk?", "20 minutes", ["5 minutes", "One hour", "All day"]], ["What time is the talk?", "11", ["8.15", "1", "3"]], ["What must a student do if they miss the bus?", "Call Chris and take the 9 am public bus", ["Wait until 1", "Skip the trip with no call", "Drive a car"]]] },
  { audio: "Helen and Farid are arranging a quiet evening in the hostel. Noise complaints have come from the floor above the kitchen. They agree the kitchen will close at 11, while the pantry for water and fruit stays open. Helen will put a notice on the fridge tonight. Farid will tell the warden in the morning and ask for one more bin. A vote of residents is set for Sunday at 7 in the lobby. If the vote agrees, the rule starts on Monday. Ear plugs will be left at the desk for exam week.", qs: [["What is the complaint about?", "Noise", ["A broken lift", "Cold water", "Lost mail"]], ["What time will the kitchen close?", "11", ["9", "10", "Midnight"]], ["What stays open?", "The pantry for water and fruit", ["The kitchen", "The front gate", "The laundry"]], ["Who writes the notice?", "Helen", ["Farid", "The warden", "A resident upstairs"]], ["Where does the notice go?", "On the fridge", ["On the gate", "In the lift", "At the library"]], ["Who speaks to the warden?", "Farid", ["Helen", "The cook", "Nobody"]], ["What will Farid ask for?", "One more bin", ["A new kitchen", "A later bus", "A refund"]], ["When is the vote?", "Sunday at 7", ["Monday at 9", "Friday at noon", "Saturday at 11"]], ["Where is the vote?", "In the lobby", ["In the kitchen", "In room 12", "Online only"]], ["If the vote agrees, when does the rule start?", "Monday", ["The same night", "Next month", "Never"]]] },
  { audio: "Rafi and June are choosing software for a survey project. June wants a simple form that exports a spreadsheet. Rafi wants a tool that also draws charts, but it costs 200 rupees a month. Their tutor said the college already pays for the simple form. They decide to use the college form and draw the charts themselves. The survey asks 30 students about night-bus use. It must close on Wednesday. June will write the questions. Rafi will collect the answers and send June the file on Thursday morning.", qs: [["What does June want the form to export?", "A spreadsheet", ["A poster", "A video", "A map"]], ["What extra feature does Rafi want?", "Charts", ["Email", "A calendar", "A map"]], ["How much is Rafi's tool?", "200 rupees a month", ["It is free", "20 rupees", "2000 rupees"]], ["What does the tutor say the college already pays for?", "The simple form", ["Rafi's tool", "A printer", "The night bus"]], ["What do they decide to use?", "The college form", ["Rafi's paid tool", "Paper only", "A phone call"]], ["Who will draw the charts?", "They will draw the charts themselves", ["The tutor", "The bus company", "Nobody"]], ["How many students will they ask?", "30", ["10", "100", "300"]], ["What is the survey about?", "Night-bus use", ["Cafe food", "The pool", "Hostel bins"]], ["When must the survey close?", "Wednesday", ["Thursday", "Sunday", "Monday"]], ["When will Rafi send the file?", "Thursday morning", ["Wednesday night", "Friday", "Next month"]]] }
];
function listenDiscuss(d) {
  return d.qs.map(row => mcq("Listening discussion", row[0], row[1], row[2], { audio: d.audio, group: "L3", task: "Listening discussion" }));
}
const LECTURES = [
  { title: "Why some city birds sing at night", lines: [["Researchers first thought street lights made robins", "believe the day had started"], ["The stronger explanation was", "daytime traffic noise"], ["Birds in noisy districts sang more", "after dark"], ["Light still made some birds start", "earlier in the evening"], ["When noise and light were compared, the better predictor was", "noise"], ["The study recorded birds in both", "noisy and quiet districts"], ["A male whose song is masked at noon may shift his effort to", "quieter hours"], ["The passage does not claim that all city birds", "sing at night"], ["The researchers rejected the idea that light was", "the only cause"], ["The practical point for cities is that traffic changes", "when birds sing"]] },
  { title: "How a bike-share rebalanced itself", lines: [["Planners expected the main users to be", "commuters"], ["Most early trips were", "short and in the middle of the day"], ["Docks were full in the morning and empty", "by evening"], ["The first response was to move bikes in", "vans"], ["Those vans added cost and", "traffic"], ["The second phase paid a credit for returning a bike to", "an empty dock"], ["Within months, riders did much of the work of", "the vans"], ["The credit did not pay people to", "ride every single day"], ["The example shows a problem solved by", "a small incentive"], ["The talk warns that new roads can fill again because", "more people drive"]] },
  { title: "Fines and library returns", lines: [["The library removed daily fines on", "ordinary course books"], ["The change was followed by", "more books coming back"], ["Staff spent less time on", "payment disputes"], ["Rare journals still have a fine because they are", "hard to replace"], ["A reminder is now sent", "the next morning"], ["The fine on journals is not a claim about", "every book"], ["The result that improved was", "returns of course books"], ["The talk does not say fines were", "illegal"], ["One reason to keep a fine is that a rare item", "cannot be replaced quickly"], ["The policy split books into", "ordinary and rare"]] },
  { title: "Water use in a dry district", lines: [["Meters showed each household", "the day's water use"], ["Average use fell by", "18 percent"], ["The fall was measured in", "the first hot season"], ["A neighbour scheme repaired", "leaks"], ["That repair was", "free"], ["The largest savings came from houses with", "a meter and a repair"], ["Meters alone were not the whole", "saving"], ["The talk does not say rainfall", "increased"], ["Seeing daily use helped people", "change habits"], ["The scheme joined information with", "a free repair"]] },
  { title: "Quiet coaches on a morning train", lines: [["The quiet rule covered the last", "two coaches"], ["Phones had to stay on", "silent"], ["Tickets were checked more often", "in those coaches"], ["A survey asked whether the rule should be", "kept"], ["Most riders wanted the rule", "kept"], ["A smaller group said the coaches were", "no quieter"], ["The railway did not claim the coaches were", "empty"], ["The rule was about noise, not about", "ticket prices"], ["The check on tickets was", "more frequent there"], ["The talk leaves open whether the coaches were", "actually quieter"]] }
];
function listenLecture(lec) {
  const audio = lec.title + ". " + lec.lines.map(l => l[0] + " " + l[1] + ".").join(" ");
  return lec.lines.map(l => ({ kind: "type", task: "Listening notes", group: "L4", audio, q: l[0] + "?", answers: [l[1], l[1].replace(/^the /, "")] }));
}
function formSheet(c) {
  const built = listenForm(c);
  const rows = [
    { label: "Name of the centre", answers: [c.place] },
    { label: "Event", before: "the", answers: [c.event] },
    { label: "Day", answers: [c.day] },
    { label: "Tutor", answers: [c.tutor] },
    { label: "Start time", answers: [c.time] },
    { label: "End time", answers: [c.end] },
    { label: "Room", answers: [c.room] },
    { label: "Fee", answers: [c.fee, c.fee.replace(" rupees", ""), "free"] },
    { label: "Phone number", answers: [c.phone, c.phone.replace(/\s/g, "")] },
    { label: "Please bring", answers: [c.bring] }
  ];
  return {
    layout: "form",
    paperTitle: "BOOKING FORM",
    instruction: "Complete the form below. Write the missing words or the number in each box.",
    audio: built.audio,
    questions: rows.map(r => Object.assign({ prompt: r.label }, r))
  };
}
function talkSheet(t) {
  const built = listenTalk(t);
  return {
    layout: "table",
    paperTitle: t.title.toUpperCase(),
    instruction: "Complete the table below. Write the missing words or the number in each box.",
    audio: built.audio,
    questions: t.facts.map(f => ({ prompt: f[0], answers: [f[1], f[1].replace(/^the /, "")] }))
  };
}
function discussSheet(d) {
  return {
    layout: "questions",
    instruction: "Answer the questions below. Write a short answer in each box.",
    audio: d.audio,
    questions: d.qs.map(row => ({ prompt: row[0].replace(/\?$/, ""), answers: [row[1]] }))
  };
}
function lectureSheet(lec) {
  const audio = "Today's lecture is about " + lec.title + ". " + lec.lines.map(l => l[0] + " " + l[1] + ".").join(" ");
  return {
    layout: "notes",
    paperTitle: lec.title.toUpperCase(),
    instruction: "Complete the notes below. Write the missing words in each box.",
    audio,
    questions: lec.lines.map(l => ({ prompt: l[0], answers: [l[1], l[1].replace(/^the /, "")] }))
  };
}
function ieltsListening(n) {
  const sections = [formSheet(CENTRES[n - 1]), talkSheet(TALKS[n - 1]), discussSheet(DISCUSS[n - 1]), lectureSheet(LECTURES[n - 1])];
  let num = 1;
  sections.forEach((s, si) => {
    s.part = si + 1;
    s.questions.forEach(q => {
      q.n = num++;
      if (!q.prompt) q.prompt = q.label;
    });
  });
  const questions = sections.flatMap(s => s.questions);
  if (questions.length !== 40) throw new Error("IELTS listening questions " + questions.length);
  return [{ kind: "listen-paper", task: "Listening", sections, questions }];
}

function ieltsReading(n) {
  const topics = [
    ["Night buses and late workers", "Several cities now run buses after the last train so hospital staff and airport workers can get home. A review counted passengers for a year.", "The buses were fullest after midnight on Fridays and nearly empty on Tuesdays.", "The city kept the Friday service and cut the Tuesday trips, rather than funding every night.", "Drivers were also asked to call out each stop, because night platforms were poorly signed.", "Friday", "Tuesday", "call out each stop", "The buses were empty after midnight on Fridays."],
    ["Fines in a university library", "The library stopped charging a daily fine for ordinary course books and watched what happened over the next year.", "More of those books came back, and staff spent less time on payment disputes.", "Rare journals still carry a fine, because they cannot be replaced quickly.", "A message now goes out the morning after a book is late, before any journal fine is discussed.", "course books", "rare journals", "the next morning", "Ordinary course books still have a daily fine."],
    ["A vocabulary app and a teacher", "Beginners at a college used a vocabulary app for ten minutes a day for six weeks. A second class used only the textbook.", "The app group recognised more words at the end of the six weeks.", "The app did not help them speak any faster.", "Teachers said speaking still needed a person on the other side of the conversation.", "the app group", "speaking speed", "a person to answer", "The textbook group recognised more words than the app group."],
    ["Licensed street food", "The council licensed street-food stalls and made gloves and clean water a condition of the licence.", "Complaints about illness fell over the following summer.", "Prices rose slightly, and regular customers said they would pay more for a stall that looked clean.", "The council did not claim that every stall in the city had joined the scheme.", "illness complaints", "prices", "a clean stall", "Complaints about illness rose after the licence."],
    ["Free evenings at a museum", "The city museum opened free on the first Thursday evening of each month and compared the audience with the usual weekend.", "Visits from people under 30 rose, while weekend numbers stayed about the same.", "The free slots were full by 6 pm, so a booking page was added.", "The booking page was meant to stop the galleries becoming too crowded, not to end the free evening.", "people under 30", "weekend numbers", "6 pm", "Weekend visitor numbers fell sharply."]
  ];
  const t = topics[n - 1];
  function passage(title, a, b, c, d, trueBit, falseBit, ngLine, typeQ, typeA) {
    const paras = [a, b, c, d];
    const passage = { title, paras };
    const items = [];
    items.push(mcq("Reading", "What is the passage mainly about?", title, ["A recipe for a new exam", "A history of aviation", "A list of train times in another country"], { passage, group: title }));
    items.push(mcq("Reading", "Which detail is stated?", b.replace(/\.$/, ""), [falseBit, "The passage says the opposite happened.", "No numbers or results are given."], { group: title }));
    items.push(mcq("Reading", "Which action followed the result?", c.replace(/\.$/, ""), ["The project was cancelled with no replacement.", "The building was sold.", "The staff refused to keep records."], { group: title }));
    items.push(mcq("Reading", "What extra point does the last paragraph add?", d.replace(/\.$/, ""), ["It repeats the first sentence only.", "It introduces an unrelated sport.", "It says the study never happened."], { group: title }));
    items.push(mcq("Reading", "Which statement is the best summary?", a.split(". ")[0] + ".", ["The text is a complaint about the weather.", "The text is a timetable for a single bus.", "The text is an advertisement for shoes."], { group: title }));
    const tf = (q, aIndex) => ({ kind: "single", task: "True / False / Not given", group: title, q, options: ["True", "False", "Not given"], answer: aIndex });
    items.push(tf("The passage supports this statement: " + trueBit + ".", 0));
    items.push(tf("The passage supports this statement: " + falseBit + ".", 1));
    items.push(tf("The passage gives this information: " + ngLine, 2));
    items.push(tf("The passage supports this statement: " + b.replace(/\.$/, "") + ".", 0));
    items.push({ kind: "type", task: "Reading completion", group: title, q: typeQ, answers: typeA });
    items.push({ kind: "type", task: "Reading completion", group: title, q: "Which word or time completes the result in the passage? Use a word from the text.", answers: [typeA[0]] });
    items.push(mcq("Reading", "The writer's purpose is to", "report what changed and what the evidence showed", ["tell a fictional story", "give a recipe", "advertise a product"], { group: title }));
    items.push(mcq("Reading", "A careful reader can conclude that the decision was based on", "the result described in the passage", ["a guess with no review", "a rule from another country that is not mentioned", "the weather alone"], { group: title }));
    return items;
  }
  const p1 = passage(t[0], t[1], t[2], t[3], t[4], t[2], t[8], "The passage states the exact ticket price in rupees.", "Which group or day is named as the busy one?", [t[5]]);
  const alt = [
    ["Second look at the same programme", "A later review asked whether the first change had lasted.", "The later review found the main result still held a year on.", "Managers kept the rule and published the figures on a board.", "They did not extend the claim to every building in the city.", "the result still held", "the result had reversed everywhere", "the names of all the managers", "a year"],
    ["Who used the service", "Counters and a short survey were used together.", "The busiest users were not the group planners had first expected.", "A small change in the offer brought those users back a second time.", "The survey did not ask about holidays abroad.", "not the group first expected", "the first guess was exactly right", "the holiday destinations of the users", "a survey"],
    ["The limit of the finding", "The team wrote down what the change did not do.", "One skill improved, and another skill did not.", "They kept a human role where the tool could not answer back.", "The report does not rank the tool against every app on the market.", "one skill improved", "every skill improved equally", "the price of every competing app", "a person"]
  ][ (n - 1) % 3 ];
  const p2 = passage(alt[0] + " · " + t[0], alt[1], alt[2], alt[3], alt[4], alt[2], alt[3].replace("kept", "cancelled").replace("brought", "banned"), "The passage names the programme budget in rupees.", "What period or method does the passage name?", [alt[8] || "a year"]);
  const p3spec = [
    "A practical conclusion",
    "The final section turns the finding into a rule of thumb for the next term.",
    "The writers say a small, measured change is safer than a promise of a perfect score.",
    "They ask the academy to publish the practice result beside the method, so a later group can compare.",
    "They do not claim the practice score is an official exam result.",
    "a small measured change",
    "a promise of a perfect official score",
    "the name of the exam marker",
    "practice"
  ];
  const p3 = passage(p3spec[0], p3spec[1], p3spec[2], p3spec[3], p3spec[4], p3spec[2], p3spec[5] === "x" ? "no" : "The writers promise a perfect official score.", "The passage names the marker of the official exam.", "Which kind of result do they refuse to claim?", ["official", "an official exam result", "practice"]);
  const items = p1.concat(p2).concat(p3);
  items.push(mcq("Reading", "The three passages are best used as", "evidence for a practice answer, not as an official score", ["a replacement for the official exam", "a recipe", "a train timetable"], { group: p3[0].group || "Reading" }));
  while (items.length > 40) items.pop();
  if (items.length !== 40) throw new Error("reading count " + items.length);
  return items.slice(0, 40);
}

function ieltsPaper(n) {
  const c = CENTRES[n - 1];
  const listening = ieltsListening(n);
  const reading = ieltsReading(n);
  const chart = CHARTS[n - 1];
  const writing = [
    { kind: "write", task: "Writing Task 1", seconds: 1200, min: 150, prompt: "The chart shows " + chart[0] + ". Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.", chart: { type: chart[3], title: chart[0], labels: chart[1], values: chart[2] }, keys: [String(Math.max.apply(null, chart[2]))], hint: "Describe the chart. Do not give an opinion." },
    { kind: "write", task: "Writing Task 2", seconds: 2400, min: 250, prompt: "Some people think " + c.event + " programmes should be funded by the city. Others think users should pay the full cost. Discuss both views and give your own opinion. Write at least 250 words.", keys: ["however", "example"], hint: "Discuss both views, then give your opinion with an example." }
  ];
  const cue = [
    "Describe a public service you used that worked better than you expected. You should say what it was, where you used it, what happened, and explain why it was better than you expected.",
    "Describe a time you learned something from a group. You should say who was there, what you were doing, what you learned, and how you have used it since.",
    "Describe a place in your city that is worth protecting. You should say where it is, what people do there, how it has changed, and why it should be kept.",
    "Describe a skill you practised regularly. You should say what it was, how you practised, how long you kept it up, and what difference it made.",
    "Describe a journey that did not go to plan. You should say where you were going, what went wrong, what you did next, and what you would do differently."
  ][n - 1];
  const speaking = [
    { kind: "speak", task: "Speaking Part 1", seconds: 30, text: "What do you study or work on at the moment?", hint: "Give a short answer with one detail." },
    { kind: "speak", task: "Speaking Part 1", seconds: 30, text: "How do you usually travel to class or work?", hint: "One or two sentences." },
    { kind: "speak", task: "Speaking Part 1", seconds: 30, text: "What do you like to do in the evening?", hint: "One or two sentences." },
    { kind: "speak", task: "Speaking Part 1", seconds: 30, text: "Do you prefer to study alone or with other people?", hint: "Give a reason." },
    { kind: "speak", task: "Speaking Part 2", prep: 60, seconds: 120, text: cue, hint: "You have one minute to prepare, then up to two minutes to speak." },
    { kind: "speak", task: "Speaking Part 3", seconds: 45, text: "Should cities spend more on late-night public transport?", hint: "Give a reason and an example." },
    { kind: "speak", task: "Speaking Part 3", seconds: 45, text: "Why do some people dislike practising with a recording of their own voice?", hint: "Explain, then give an example." },
    { kind: "speak", task: "Speaking Part 3", seconds: 45, text: "How can a college help students who are afraid to speak in class?", hint: "Suggest one practical step." },
    { kind: "speak", task: "Speaking Part 3", seconds: 45, text: "Is a practice score useful if it is not the official result?", hint: "Say what it can and cannot tell you." }
  ];
  return {
    title: "IELTS Academic · Full mock " + n,
    short: "Full length · Listening, Reading, Writing, Speaking",
    minutes: 165,
    flow: true,
    note: "A full Academic practice test: Listening about 30 minutes, Reading 60, Writing 60, Speaking about 14. Listening is one page: the player stays with the form, and every blank is a box. Speaking uses your microphone. The band is a practice estimate, not an official IELTS result.",
    parts: [
      { id: "listening", label: "Listening", minutes: 32, intro: "One recording. All 40 questions stay on this page. Type an answer in every numbered box.", items: listening },
      { id: "reading", label: "Reading", minutes: 60, intro: "Three passages, 40 questions. The passage stays beside each question.", items: reading },
      { id: "writing", label: "Writing", minutes: 60, intro: "Task 1 then Task 2. Each task has its own timer inside the 60 minutes.", items: writing },
      { id: "speaking", label: "Speaking", minutes: 16, intro: "Part 1, a cue card, then Part 3. Record each answer.", items: speaking }
    ]
  };
}

const JOBS = [
  { place: "the town bookshop", role: "sales assistant", pick: "Sunday night", extra: "a small extra payment", arrive: "ten minutes early", box: "the office", pay: "the following Friday", bring: "a student card", close: "Monday morning", manager: "the manager", break: "twenty minutes", uniform: "a dark shirt" },
  { place: "the hostel desk", role: "night warden", pick: "Thursday evening", extra: "a later start the next day", arrive: "fifteen minutes early", box: "the front desk", pay: "the end of the month", bring: "a key card", close: "Friday noon", manager: "the warden", break: "thirty minutes", uniform: "a name badge" },
  { place: "the campus clinic", role: "reception assistant", pick: "Wednesday at 6", extra: "a free health check", arrive: "on time", box: "the locked drawer", pay: "every second Friday", bring: "a photo ID", close: "the same evening", manager: "the nurse lead", break: "fifteen minutes", uniform: "a clinic coat" },
  { place: "the city pool", role: "lane assistant", pick: "Saturday morning", extra: "a free swim", arrive: "twenty minutes early", box: "the pool office", pay: "the following Monday", bring: "a towel", close: "noon", manager: "the duty manager", break: "ten minutes", uniform: "a red shirt" },
  { place: "the museum shop", role: "weekend guide", pick: "Friday at 5", extra: "a meal voucher", arrive: "ten minutes early", box: "the shop till", pay: "the next Wednesday", bring: "flat shoes", close: "Sunday evening", manager: "the shop lead", break: "twenty minutes", uniform: "a purple scarf" }
];
function tf(prompt, answer) { return { prompt, options: ["True", "False", "Not given"], answer }; }
const ARTICLES = [
  { title: "A later library hour", text: "The town library tried one later evening a week. On Wednesday it stayed open until 9 instead of 6. Visits from people who work days rose, while Saturday numbers stayed about the same. The extra hour cost less than hiring a second security guard. Staff said the quiet room upstairs was full by 7. The cafe inside still closed at 6, so visitors brought their own water. The trial did not add a Sunday opening. A review after three months kept the Wednesday hour and dropped a plan to open every weeknight.",
    qs: [["The later evening is on", ["Wednesday"]], ["The library now stays open until", ["9", "9 pm"]], ["It used to close at", ["6", "6 pm"]], ["Which visitors increased?", ["people who work days"]], ["What happened to Saturday numbers?", ["stayed about the same", "about the same"]], ["The extra hour cost less than", ["a second security guard", "hiring a second security guard"]], ["The quiet room was full by", ["7", "7 pm"]], ["The cafe still closes at", ["6", "6 pm"]], tf("The trial added a Sunday opening.", 1), tf("Visitors could buy water in the cafe after 6.", 1), tf("The Wednesday hour was kept after a review.", 0), tf("The passage names the librarian's salary.", 2), tf("A plan to open every weeknight was dropped.", 0), tf("Saturday became the busiest day.", 2)] },
  { title: "Repairs instead of replacements", text: "Once a month the town hall runs a repair morning. People bring clothes and small appliances, and they stay while the item is fixed. The waiting list is two weeks long. Organisers refuse anything that needs a spare part they do not already have. The service is free, and a volunteer writes the repair in a notebook so the owner can repeat it. Last month they fixed 40 items and turned away 12. The hall does not collect broken phones. A later session was added on the first Saturday, not on a weekday evening.",
    qs: [["How often is the repair morning?", ["once a month", "Once a month"]], ["How long is the waiting list?", ["two weeks"]], ["What will organisers not accept?", ["anything that needs a spare part they do not have", "a spare part they do not already have"]], ["What does the service cost?", ["nothing", "free", "It is free"]], ["Where is the repair written?", ["a notebook", "in a notebook"]], ["How many items were fixed last month?", ["40", "40 items"]], ["How many were turned away?", ["12"]], ["The extra session is on", ["the first Saturday", "Saturday"]], tf("People must leave the item and come back later.", 1), tf("The hall collects broken phones.", 1), tf("The service is free.", 0), tf("The passage names the price of a spare part.", 2), tf("A weekday evening session was the one they added.", 1), tf("Owners stay while the item is fixed.", 0)] },
  { title: "Water on a hot street", text: "A dry district fitted simple meters so each house could see the day's water use. Average use fell by 18 percent in the first hot season. A neighbour team repaired leaks for free. The largest saving came from houses that had both a meter and a repair. Meters alone did not explain the whole fall. The report does not say that rainfall increased. Households with a garden saved more than flats. The scheme cost less than one new well. It will be reviewed after the next hot season, not next week.",
    qs: [["What did each house see?", ["the day's water use", "daily water use"]], ["Average use fell by", ["18 percent", "18%"]], ["When was the fall measured?", ["the first hot season"]], ["What did the neighbour team repair?", ["leaks"]], ["What did that repair cost?", ["nothing", "free"]], ["The largest saving came from houses with", ["a meter and a repair"]], ["Who saved more than flats?", ["households with a garden", "houses with a garden"]], ["The scheme cost less than", ["one new well", "a new well"]], tf("Rainfall increased during the scheme.", 2), tf("Meters alone explained the whole fall.", 1), tf("The review is next week.", 1), tf("The scheme cost less than a new well.", 0), tf("Leaks were repaired for free.", 0), tf("The passage names every street in the district.", 2)] },
  { title: "Quiet coaches", text: "The morning train marked the last two coaches as quiet. Phones had to stay on silent, and tickets were checked more often there than in the other coaches. A survey found most riders wanted the rule kept. A smaller group said those coaches were no quieter. The railway did not claim the coaches were empty. The rule was about noise, not about the ticket price. Guards started the check at the city end of the line. The quiet rule was not extended to the evening train.",
    qs: [["How many coaches were quiet?", ["two", "the last two"]], ["What did phones have to be?", ["silent", "on silent"]], ["Where were tickets checked more often?", ["in the quiet coaches", "the last two coaches", "there"]], ["What did most riders want?", ["the rule kept"]], ["What did a smaller group say?", ["the coaches were no quieter", "no quieter"]], ["The rule was about", ["noise"]], ["Where did the ticket check start?", ["the city end of the line", "the city end"]], ["The rule was not extended to", ["the evening train"]], tf("The railway said the quiet coaches were empty.", 1), tf("The rule changed the ticket price.", 1), tf("Most riders wanted the rule kept.", 0), tf("The evening train became quiet as well.", 1), tf("The passage gives the fare in rupees.", 2), tf("Phones had to stay on silent.", 0)] },
  { title: "A shared kitchen hour", text: "A student hostel closed the shared kitchen at 11 after noise complaints from the floor above. A small pantry for water and fruit stayed open all night. Helen put a notice on the fridge the same evening. Farid told the warden the next morning and asked for one more bin. Residents voted on Sunday at 7 in the lobby. The vote kept the 11 pm close. The rule started on Monday. Ear plugs were left at the desk only during exam week, not all year.",
    qs: [["What time did the kitchen close?", ["11", "11 pm"]], ["Why did it close?", ["noise", "noise complaints"]], ["What stayed open all night?", ["a small pantry", "the pantry", "the pantry for water and fruit"]], ["Who wrote the notice?", ["Helen"]], ["Where did the notice go?", ["on the fridge", "the fridge"]], ["Who spoke to the warden?", ["Farid"]], ["What did he ask for?", ["one more bin", "a bin"]], ["When was the vote?", ["Sunday at 7"]], tf("The vote cancelled the 11 pm close.", 1), tf("The rule started on Monday.", 0), tf("Ear plugs were left at the desk all year.", 1), tf("The vote was held in the lobby.", 0), tf("The passage names the number of residents.", 2), tf("The floor above had complained about noise.", 0)] }
];
function jobSheet(j) {
  const text = `Staff notice for a ${j.role} at ${j.place}. Choose your shift by ${j.pick}. A shift that nobody takes is offered with ${j.extra}. Arrive ${j.arrive}. Leave the cash box in ${j.box}, not in a locker. Pay is sent on ${j.pay}. Bring ${j.bring}. The list closes at ${j.close}. Ask ${j.manager} if a name is missing. The break is ${j.break}. Wear ${j.uniform}. Do not swap a shift without telling the desk.`;
  const q = (prompt, answers) => ({ prompt, answers });
  return {
    kind: "sheet", task: "Reading Section 2", passage: { title: j.place, paras: [text] },
    hint: "A workplace notice. Type a short answer in each box. The words are in the notice.",
    questions: [
      q("What job is the notice for?", [j.role]),
      q("Where is the job?", [j.place.replace(/^the /, "")]),
      q("By when must staff choose a shift?", [j.pick]),
      q("What is offered if nobody takes a shift?", [j.extra]),
      q("When should staff arrive?", [j.arrive]),
      q("Where does the cash box go?", [j.box]),
      q("When is pay sent?", [j.pay]),
      q("What must staff bring?", [j.bring]),
      q("When does the list close?", [j.close]),
      q("Who should be asked if a name is missing?", [j.manager]),
      q("How long is the break?", [j.break]),
      q("What should staff wear?", [j.uniform]),
      { prompt: "Staff may swap a shift without telling the desk.", options: ["True", "False", "Not given"], answer: 1 }
    ]
  };
}
function articleSheet(a) {
  const questions = a.qs.map(row => Array.isArray(row) ? { prompt: row[0], answers: row[1] } : row);
  if (questions.length !== 14) throw new Error("article " + questions.length);
  return {
    kind: "sheet", task: "Reading Section 3", passage: { title: a.title, paras: [a.text] },
    hint: "A general article. For the detail boxes, copy a short phrase from the passage. For the others, choose True, False, or Not given.",
    questions
  };
}
function noticeSheet(a, b) {
  const line = c => `${c.place} is holding a ${c.event} on ${c.day} with ${c.tutor}, from ${c.time} to ${c.end}, in ${c.room}. The fee is ${c.fee}. Please bring ${c.bring}.`;
  const q = (prompt, answers) => ({ prompt, answers });
  return {
    kind: "sheet", task: "Reading Section 1", passage: { title: "Two notices", paras: ["Notice A. " + line(a), "Notice B. " + line(b)] },
    hint: "Two everyday notices. Type a short answer from the notice named in the question.",
    questions: [
      q("Notice A: name of the place", [a.place]),
      q("Notice A: activity", [a.event]),
      q("Notice A: day", [a.day]),
      q("Notice A: tutor", [a.tutor]),
      q("Notice A: start time", [a.time]),
      q("Notice A: end time", [a.end]),
      q("Notice A: room", [a.room]),
      q("Notice A: fee", [a.fee, a.fee.replace(" rupees", "")]),
      q("Notice A: what to bring", [a.bring]),
      q("Notice B: name of the place", [b.place]),
      q("Notice B: activity", [b.event]),
      q("Notice B: day", [b.day]),
      q("Notice B: fee", [b.fee, b.fee.replace(" rupees", "")])
    ]
  };
}
const LETTERS = [
  "You booked a class at a community centre. On the day, the room was smaller than the notice said and you could not see the demonstration. Write a letter to the manager. In your letter: say which class you booked, explain what went wrong, and say what you want the centre to do.",
  "You work part-time and your manager changed your Sunday shift without asking. Write a letter to your manager. In your letter: describe the shift you had agreed, explain why the change is a problem, and suggest a time you can work instead.",
  "A book you reserved at the library was given to someone else. Write a letter to the librarian. In your letter: say which book you reserved, explain why you need it, and ask what the library can do.",
  "You are organising a picnic for your classmates and need to use the college hall. Write a letter to the college office. In your letter: say when you want the hall, explain what the picnic is for, and ask about the rules for food and noise.",
  "Your neighbour's dog barks late at night and you cannot sleep before an exam. Write a letter to your neighbour. In your letter: describe the problem, explain how it affects you, and suggest what you would like them to do."
];
const GT_ESSAYS = [
  "Some people think evening classes should be free for everyone. Others think the people who attend should pay the full cost. Discuss both views and give your own opinion.",
  "In many towns, small shops are closing because people buy online. Is this a positive or negative development?",
  "Some people believe the best way to learn a skill is to practise with other people. Others believe practising alone is better. Discuss both views and give your own opinion.",
  "Many people move to a new city for work and leave their family behind. Do the advantages of this outweigh the disadvantages?",
  "Some people think public libraries are no longer useful. Others think towns should spend more on them. Discuss both views and give your own opinion."
];
function ieltsGeneral(n) {
  const base = ieltsPaper(n);
  const a = CENTRES[n - 1];
  const b = CENTRES[n % CENTRES.length];
  const reading = [noticeSheet(a, b), jobSheet(JOBS[n - 1]), articleSheet(ARTICLES[n - 1])];
  const rq = reading.reduce((sum, it) => sum + it.questions.length, 0);
  if (rq !== 40) throw new Error("GT reading " + rq);
  const writing = [
    { kind: "write", task: "Writing Task 1", seconds: 1200, min: 150, prompt: LETTERS[n - 1] + " Write at least 150 words.", keys: ["dear", "because"], hint: "General Training Task 1 is a letter. Say why you are writing, explain, and ask for something." },
    { kind: "write", task: "Writing Task 2", seconds: 2400, min: 250, prompt: GT_ESSAYS[n - 1] + " Write at least 250 words.", keys: ["however", "example"], hint: "Discuss the question, then give your own view with an example." }
  ];
  return {
    title: "IELTS General Training · Full mock " + n,
    short: "Full length · Listening, Reading, Writing, Speaking",
    minutes: 165,
    flow: true,
    note: "A full General Training practice test. Listening and Speaking match the Academic paper. Reading uses notices, a workplace text, and a general article. Writing Task 1 is a letter, not a chart. The band is a practice estimate, not an official IELTS result.",
    parts: [
      base.parts[0],
      { id: "reading", label: "Reading", minutes: 60, intro: "Section 1 is two notices, Section 2 is a workplace text, Section 3 is a general article. Type or choose an answer for every question.", items: reading },
      { id: "writing", label: "Writing", minutes: 60, intro: "Task 1 is a letter of at least 150 words. Task 2 is an essay of at least 250 words.", items: writing },
      base.parts[3]
    ]
  };
}

const TOEFL_WORDS = [
  ["Researchers grow small pieces of coral on underwater frames, then move them onto damaged reefs. Survival is highest when the pieces are moved in cooler months.", [["frames", "frames", "boats", "nets", "lamps"], ["cooler", "cooler", "hotter", "darker", "louder"]], ["Researchers grow coral on underwater ", null, ". Survival is highest in ", null, " months."]],
  ["A lab asked students to keep the same bedtime for two weeks. They did not sleep more hours, but morning classes felt easier. The gain faded when the bedtime became irregular again.", [["bedtime", "bedtime", "textbook", "bicycle", "ticket"], ["irregular", "irregular", "silent", "golden", "frozen"]], ["Students kept the same ", null, ". The gain faded when sleep became ", null, " again."]],
  ["City robins sang after dark most often where daytime traffic was loudest. Light made some birds start earlier, but noise predicted the night singing better.", [["traffic", "traffic", "sunlight", "rainfall", "music"], ["noise", "noise", "colour", "price", "size"]], ["Night singing followed loud daytime ", null, ". The better predictor was ", null, "."]],
  ["The library ended daily fines on course books and sent a reminder the next morning. Rare journals still carried a fine because they were hard to replace.", [["fines", "fines", "shelves", "lamps", "doors"], ["replace", "replace", "borrow", "paint", "count"]], ["Daily ", null, " ended for course books. Rare journals were hard to ", null, "."]],
  ["A credit for returning a bike to an empty dock cut the need for overnight vans. The vans had added both cost and traffic.", [["empty", "empty", "closed", "painted", "rented"], ["traffic", "traffic", "silence", "paper", "shade"]], ["Riders returned bikes to an ", null, " dock. The vans had added ", null, "."]]
];
const NOTICES = [
  ["From Monday, group study rooms on Floor 2 must be booked online. A booking lasts at most two hours. A room not claimed within 15 minutes is released.", "What is the main purpose of the notice?", ["To announce a booking rule", "To close the library", "To advertise a concert", "To change the cafe menu"], 0],
  ["The clinic will not keep a missed appointment. Call the same day if you need a later slot. Routine visits end at 4 pm.", "What should a student do after missing a visit?", ["Call the same day", "Wait until next month", "Email the hostel", "Buy a new card"], 0],
  ["Night-bus tickets are sold by the driver. The last campus bus leaves at 11.40. Bicycles use the side gate.", "Where can a passenger buy a ticket?", ["From the driver", "At the library", "Online only", "At the museum"], 0],
  ["The writing centre asks students to bring a printed draft. Sessions last 25 minutes. Notes are emailed the same day.", "How long is a session?", ["25 minutes", "Two hours", "All morning", "Five minutes"], 0],
  ["Reserved course books on the red shelf are held until Friday. Pay at the counter near the door.", "Until when is a reserved book held?", ["Friday", "Monday morning", "The end of the year", "It is not held"], 0]
];
const TOEFL_PASSAGES = [
  ["Coral on frames", "Researchers grow small pieces of coral on underwater frames, then move them onto damaged reefs. The frames keep the pieces off the sand, where they would be buried. Survival is highest when the pieces are moved in cooler months. Summer moves often fail because the water is already too warm. The team does not claim the nurseries can cool the sea. They claim only that a sheltered start gives a piece a better chance."],
  ["A fixed bedtime", "A lab asked students to keep the same bedtime for two weeks. They did not sleep more hours. They did feel less sleepy in morning classes. The gain disappeared in the following week of irregular sleep. The researchers tied the benefit to the regular hour, not to a longer night. They did not ask the college to punish students who stayed up late."],
  ["Robins after dark", "In many cities, robins sing well after dark. Observers once assumed that street lighting made the birds think the day had started. Recordings in noisy and quiet districts found that night singing was most common where daytime noise was highest. Light still made some birds start earlier in the evening. When both were measured, noise was the better predictor."],
  ["Course-book fines", "A university library stopped charging a daily fine for ordinary course books. Over the next year, more of those books came back, and staff spent less time on disputes. Rare journals still carried a fine because they could not be replaced quickly. A reminder went out the morning after a book was late. The library did not claim that every fine in every library should end."],
  ["Empty docks", "A bike-share scheme found its docks full in the morning and empty by evening. Moving bikes overnight in vans added cost and traffic. A later phase gave riders a small credit for returning a bike to a nearly empty dock. Within months, riders did much of the rebalancing. The credit was not a payment for riding every day. It was a payment for filling an empty dock."]
];
function toeflPassageItems(p) {
  const passage = { title: p[0], paras: [p[1]] };
  const bits = p[1].split(". ").filter(Boolean);
  const items = [];
  for (let k = 0; k < 8; k++) {
    const bit = bits[k % bits.length].replace(/\.$/, "");
    items.push(mcq("Academic passage", "Which statement matches the passage?", bit, ["The passage says the opposite.", "The passage is about a different city and a different decade.", "The passage gives no finding at all."], { passage: k === 0 ? passage : null, group: p[0] }));
  }
  items.push(mcq("Academic passage", "What is the passage mainly doing?", "Reporting a finding and its limit", ["Giving a recipe", "Advertising a product", "Telling a myth"], { group: p[0] }));
  items.push(mcq("Academic passage", "Which claim does the passage refuse?", "A wider claim than the evidence supports", ["The finding it has just described", "The method it names", "The place it studies"], { group: p[0] }));
  return items;
}
const RESPONSES = [
  ["Excuse me, is this seat free?", ["Yes, please take it.", "The library closes at eight.", "I prefer tea.", "Turn left at the bridge."], 0],
  ["Could you say that again more slowly?", ["Of course. I'll repeat it.", "The fee is on the board.", "It rained last June.", "She bought a red bag."], 0],
  ["I think I've missed the last campus bus.", ["The night bus leaves at 11.40 from this stop.", "Please open your textbook.", "The pool is cold.", "Sign the painting."], 0],
  ["Where do I hand in this draft?", ["At the writing centre, with your name on the first page.", "The market opens at eight.", "Dogs need a lead.", "Boats leave from the jetty."], 0],
  ["Would Thursday at 4 still work for the group?", ["Thursday at 4 is fine for me.", "The museum is free tonight.", "Add more salt.", "The train is late."], 0],
  ["Sorry, I can't eat cheese.", ["I'll ask the kitchen to leave it off.", "The coach is quiet.", "Chapter four is long.", "The gate locks at dusk."], 0],
  ["Is the speaking room upstairs?", ["Yes. Second floor, next to the language lab.", "The sandwiches are half price.", "Bring a towel.", "The score is official."], 0],
  ["We need one more person to time the speeches.", ["I can keep the time.", "The journal is rare.", "Paint the bench.", "The dock is empty."], 0]
];
const BUILD = [
  ["because", "the", "room", "was", "locked", "we", "waited", "outside"],
  ["please", "send", "the", "notes", "before", "Thursday"],
  ["the", "bus", "leaves", "at", "half", "past", "eleven"],
  ["students", "must", "book", "a", "room", "online"],
  ["if", "you", "are", "late", "wait", "in", "the", "corridor"],
  ["the", "file", "stays", "online", "for", "two", "weeks"]
];
function toeflPaper(n) {
  const i = n - 1;
  const word = TOEFL_WORDS[i];
  const reading = [
    fib("Complete the Words", word[2], word[1], [0, 0], { passage: word[0] })
  ];
  const notes = [NOTICES[i], NOTICES[(i + 1) % NOTICES.length]];
  notes.forEach((note, idx) => {
    reading.push(mcq("Read in Daily Life", note[1], note[2][note[3]], note[2].filter((_, j) => j !== note[3]), { passage: note[0], group: "daily" + idx }));
    reading.push(mcq("Read in Daily Life", "Where would you see this text?", "On a campus notice or message", ["In a novel", "On a train ticket from another country", "In a recipe book"], { group: "daily" + idx }));
  });
  reading.push.apply(reading, toeflPassageItems(TOEFL_PASSAGES[i]));
  const listening = [];
  for (let k = 0; k < 6; k++) {
    const row = RESPONSES[(i + k) % RESPONSES.length];
    const spun = shuffleOpts(row[1], [row[2]]);
    listening.push({ kind: "listen-single", task: "Choose a Response", audio: row[0], q: "Choose the best response.", options: spun.options, answer: spun.answers[0] });
  }
  const conv = DISCUSS[i];
  [0, 1, 5].forEach(qi => {
    const row = conv.qs[qi];
    const spun = shuffleOpts([row[1]].concat(row[2]), [0]);
    listening.push({ kind: "listen-single", task: "Conversation", audio: conv.audio, q: row[0], options: spun.options, answer: spun.answers[0] });
  });
  const ann = TALKS[i];
  listening.push(mcq("Announcement", ann.facts[0][0] + "?", ann.facts[0][1], ann.facts[0][2], { audio: listenTalk(ann).audio, task: "Announcement" }));
  listening.push(mcq("Announcement", ann.facts[3][0] + "?", ann.facts[3][1], ann.facts[3][2], { audio: listenTalk(ann).audio, task: "Announcement" }));
  const lec = LECTURES[i];
  const lecAudio = lec.title + ". " + lec.lines.map(l => l[0] + " " + l[1] + ".").join(" ");
  for (let k = 0; k < 4; k++) listening.push({ kind: "listen-type", task: "Academic Talk", audio: lecAudio, q: lec.lines[k][0] + "?", answers: [lec.lines[k][1]], hint: "Type the phrase you heard." });
  const writing = [];
  for (let k = 0; k < 6; k++) writing.push(reorder("Build a Sentence", BUILD[k], { compact: true }));
  writing.push({ kind: "write", task: "Write an Email", seconds: 420, min: 50, max: 120, prompt: EMAILS[i][0], keys: EMAILS[i][1], hint: EMAILS[i][2] });
  writing.push({ kind: "write", task: "Academic Discussion", seconds: 600, min: 100, prompt: "Your professor asks whether the college should keep " + CENTRES[i].event + " free for students. Write at least 100 words. Respond to the professor and to the students.", keys: ["because", "example"], posts: [{ who: "Professor Sen", text: "Should this stay free, or should users pay the full cost?" }, { who: "Mina", text: "Keep it free. A fee would stop the students who need the practice most." }, { who: "Chris", text: "A small fee is fair. The college cannot fund every extra hour." }] });
  const speaking = [];
  for (let k = 0; k < 7; k++) speaking.push({ kind: "listen-speak", task: "Listen and Repeat", seconds: 15, audio: REPEAT[i * 7 + k] });
  ["What are you studying, and why?", "Describe a time you changed your mind.", "How should a college help a nervous speaker?", "What can a practice test tell you that a textbook cannot?"].forEach(text => {
    speaking.push({ kind: "speak", task: "Take an Interview", seconds: 45, text, hint: "Answer in a few sentences." });
  });
  return {
    title: "TOEFL iBT · Full mock " + n,
    short: "Full length · Reading, Listening, Writing, Speaking",
    minutes: 110,
    flow: true,
    note: "A full practice form of the current task types: complete the words, daily-life reading, an academic passage, listening responses, a conversation, an announcement, a talk, sentence building, an email, a discussion, listen-and-repeat, and an interview. The band is a practice estimate.",
    parts: [
      { id: "reading", label: "Reading", minutes: 35, intro: "Complete the words, read the notices, then answer the passage.", items: reading },
      { id: "listening", label: "Listening", minutes: 30, intro: "Listen first. Show the text only if the audio does not play.", items: listening },
      { id: "writing", label: "Writing", minutes: 23, intro: "Build the sentences, then write the email and the discussion.", items: writing },
      { id: "speaking", label: "Speaking", minutes: 16, intro: "Repeat the sentences, then answer the interview.", items: speaking }
    ]
  };
}

function gmatQuant(n, count) {
  const items = [];
  for (let i = 0; i < count; i++) {
    const k = i + n * 3;
    const kind = i % 7;
    if (kind === 0) {
      const a = 4 + (k % 9);
      const b = 6 + (k % 5);
      const x = b + a;
      items.push(mcq("Problem solving", `If x − ${a} = ${b}, what is x?`, x, [x + 1, x - 1, a, b, a + b + 2]));
    } else if (kind === 1) {
      const price = 40 + (k % 8) * 5;
      const pct = 20;
      const off = price * pct / 100;
      items.push(mcq("Problem solving", `A pen costs ₹${price}. A ${pct}% discount saves how many rupees?`, off, [off + 5, price, pct, off * 2, price - off]));
    } else if (kind === 2) {
      const s = 12 + (k % 6);
      const t = 3;
      const d = s * t;
      items.push(mcq("Problem solving", `A bus travels at ${s} km/h for ${t} hours. How far does it go?`, d + " km", [(d + s) + " km", (s + t) + " km", (d - s) + " km", t + " km"]));
    } else if (kind === 3) {
      const nums = [10 + k % 5, 14 + k % 5, 18 + k % 5];
      const avg = (nums[0] + nums[1] + nums[2]) / 3;
      items.push(mcq("Problem solving", `What is the average of ${nums.join(", ")}?`, avg, [avg + 1, nums[0], nums[2], avg + 2]));
    } else if (kind === 4) {
      const w = 6 + (k % 4);
      const l = w + 3;
      items.push(mcq("Problem solving", `A rectangle is ${l} m by ${w} m. What is its area?`, l * w + " m²", [(l + w) + " m²", (l * w + 2) + " m²", (2 * (l + w)) + " m²", w + " m²"]));
    } else if (kind === 5) {
      const part = 2 + (k % 4);
      const whole = part * 5;
      items.push(mcq("Problem solving", `${part} is what percent of ${whole}?`, "20%", ["25%", "40%", "50%", "5%"]));
    } else {
      const up = 100;
      const after = 96;
      items.push(mcq("Problem solving", "A price rises by 20% and then falls by 20%. The final price is what percent of the original?", after + "%", ["100%", "80%", "120%", "84%"], { why: "1.2 × 0.8 = 0.96, so 96% of the original remains." }));
    }
  }
  items.forEach(item => { if (!item.why) item.why = "The marked option is the figure the question asks for."; });
  return items;
}
const CR = [
  ["A campus cafe cut sandwich waste by selling leftovers at half price in the last hour. The manager concludes that the discount caused the drop in waste.", "Which finding, if true, most weakens the conclusion?", "The cafe also started giving leftovers to a hostel at noon, before the discount hour.", ["Students said they like the cafe.", "The discount was advertised on a board.", "Bread was delivered earlier.", "The manager counted the bins."], "The hostel gift removes food before the discount, so the discount may not be the cause."],
  ["Groups that met every week scored higher than groups that never met. The tutor concludes that the weekly meeting caused the higher marks.", "Which finding most weakens that conclusion?", "The weekly groups were also the groups that had already earned higher marks on the previous module.", ["The tutor published the rule.", "Some groups used a shared document.", "The project lasted four weeks.", "Students could choose their topic."], "If those students were already stronger, the meeting may not be the cause."],
  ["After fines on course books ended, more books came back. The library concludes that ending the fine caused the returns.", "Which finding most weakens that conclusion?", "The library also started sending a reminder the next morning, and did not test the fine on its own.", ["More students enrolled that year.", "Rare journals kept a fine.", "The desk was repainted.", "Staff worked the same hours."], "The reminder is another change that could explain the returns."],
  ["Night buses were fullest on Fridays. The city concludes that Friday workers need the service more than Tuesday workers.", "Which fact most weakens that conclusion?", "On Tuesdays the last train still runs, but on Fridays it does not.", ["Friday buses were counted.", "Drivers called out the stops.", "The review lasted a year.", "Tickets were the same price."], "Friday may be busier because the train is missing, not because more people need a bus that night."],
  ["Riders moved bikes to empty docks after a credit was offered. The operator concludes that the credit is necessary for rebalancing.", "Which finding most weakens that conclusion?", "A similar city cut the empty-dock problem by publishing a live map, with no credit.", ["The credit was small.", "Vans had been used before.", "Docks are near the station.", "The scheme is one year old."], "Another city fixed the same problem without a credit."],
  ["Students who used a vocabulary app recognised more words than a textbook group. The college concludes that the app should replace speaking classes.", "Which fact most weakens that conclusion?", "The app group did not speak any faster, and teachers said speaking needed a partner.", ["The app was on a phone.", "The trial lasted six weeks.", "Both groups were beginners.", "The textbook was short."], "A gain in recognising words is not a gain in speaking."],
  ["Reported incidents fell on a path after lights stayed on until midnight. The council concludes that the lights caused the fall.", "Which finding most weakens that conclusion?", "An extra patrol also started on that path in the same week.", ["The bill for electricity rose.", "The lights are LED.", "The path is near a hostel.", "The council published the bill."], "The patrol is a second change that could explain the fall."],
  ["A firm paid half the cost of bicycles and a third of the staff joined. The firm concludes that the payment caused the cycling.", "Which finding most weakens that conclusion?", "The firm also opened showers and a dry parking room in the same month.", ["The payment was half, not all, of the cost.", "Some staff already owned bikes.", "The rule was three days a week.", "A shuttle remained for rainy days."], "Showers and dry parking are another reason people might have started riding."],
  ["A quiet-coach rule was followed by a survey in which most riders asked to keep it. The railway concludes that the coaches became quieter.", "Which finding most weakens that conclusion?", "The survey asked whether riders wanted the rule, not whether the coaches were quieter, and a smaller group said they were not.", ["Phones had to be silent.", "Tickets were checked.", "The coaches were at the back.", "The survey was on a weekday."], "Wanting a rule is not the same as the coach being quieter."],
  ["Free Thursday evenings at a museum brought more visitors under 30. The director concludes that free entry is the only way to attract young visitors.", "Which finding most weakens that conclusion?", "A paid late evening at another museum, with a live talk, drew the same age group.", ["Weekend numbers stayed the same.", "The rooms were full by 6 pm.", "A booking page was added.", "The museum is in the city."], "Another museum attracted young visitors without making entry free."],
  ["Households with water meters used less water. The council concludes that seeing the number caused the saving.", "Which finding most weakens that conclusion?", "The biggest savings were in houses that also had a free leak repair.", ["The season was hot.", "The meter was on a phone.", "The district was dry.", "The repair team was local."], "The repair, not the number alone, may explain the largest savings."],
  ["Recorded lectures did not reduce attendance. The tutor concludes that recordings are safe because students still need to ask questions.", "Which finding, if true, most supports a limit on that conclusion?", "Attendance fell in a later term when the recording included a live question hour.", ["The file lasted two weeks.", "Students could watch once.", "The room was unchanged.", "The course was popular."], "If a more useful recording did reduce attendance, the tutor's reason is doing the work."],
  ["A repair cafe has a two-week waiting list. Organisers conclude that the city should open a second cafe.", "Which finding most strengthens that conclusion?", "The waiting list stayed two weeks long even after the team added an extra Saturday.", ["People like free repairs.", "The town hall is central.", "Volunteers enjoy the work.", "Spare parts are limited."], "If extra hours did not clear the wait, a second place is a stronger case."],
  ["Street-food complaints fell after a licence required gloves and clean water. The council concludes that the licence caused the fall.", "The conclusion depends on which assumption?", "No other food-safety change, such as a cooler month or a different supplier, explains the fall.", ["Stallholders like gloves.", "Prices rose a little.", "Customers can see a clean stall.", "The council wrote the rule down."], "The argument treats the licence as the cause, so it assumes no rival cause."],
  ["Students allowed to retake one module in the same term passed that second attempt more often than the year before. The college concludes that a quick retake raises the pass rate.", "Which finding most weakens that conclusion?", "The only students offered the quick retake were those who had failed by a few marks, and weaker fails still waited a year.", ["Tutors warned against making it a habit.", "Two failed modules still meant a wait.", "The rule was published.", "The term was the same length."], "The quick retake was offered to a stronger subset, so the higher pass rate may not be caused by the speed."]
];
const GMAT_RC = [
  ["Library fines", "A university library removed the daily fine on ordinary course books. Returns of those books rose, and disputes at the desk fell. Rare journals kept a fine because a lost copy is hard to replace. A reminder is now sent the morning after a book is late. The library does not claim the result would hold if the reminder were removed."],
  ["Night buses", "Night buses were introduced for workers who finish after the last train. A year of counts showed Friday trips after midnight were full and Tuesday trips were nearly empty. The city kept Friday and cut Tuesday. Drivers were told to announce stops because the night signs were poor. The review did not measure weekend leisure travel."],
  ["Bike docks", "Docks filled in the morning and emptied by evening. Overnight vans added cost and traffic. A credit for returning a bike to an empty dock shifted much of that work to riders. The credit was not a reward for daily commuting. It paid for one action: filling an empty dock. The talk does not say every city should copy the price."],
  ["City birds", "Robins in loud districts sang more often after dark. Light made some birds start earlier in the evening, but noise predicted night singing better when both were measured. The study compared noisy and quiet streets. It did not claim that every species reacts in the same way."],
  ["Water meters", "Meters showed each household its daily use, and average use fell 18 percent in the first hot season. A free leak repair was offered as well. Houses with both a meter and a repair saved the most. The council therefore cannot credit the meter alone for the largest savings."],
  ["Quiet coaches", "Two coaches were marked quiet, and phones had to stay silent. Tickets were checked more often there. Most riders asked to keep the rule. A smaller group said the coaches were no quieter than the others. The survey measured support for the rule, not the noise level itself."],
  ["Museum evenings", "A free Thursday evening raised visits by people under 30. Weekend numbers stayed about the same. Slots filled by 6 pm, and a booking page was added to prevent crowding. The museum did not cut weekend opening. The free hour was the change under test."],
  ["Repair cafe", "Volunteers repair clothes and small appliances once a month. People stay to watch the repair. The wait is two weeks. Anything needing a missing spare part is turned away. An extra Saturday did not clear the wait, which is why a second site is being discussed."],
  ["Recorded lectures", "Lecture files stayed online for two weeks, and a missed class could be watched once. Attendance did not fall. The tutor's explanation was that the file could not answer a question. A later term, when the recording added a live question hour, did see lower attendance."],
  ["Street food", "A licence required gloves and clean water. Illness complaints fell the next summer, and prices rose slightly. Regular customers said they would pay more for a clean stall. The council did not test the rule in isolation from the season, so the cause is not fully separated."]
];
function gmatVerbal(n) {
  const items = [];
  for (let i = 0; i < 15; i++) {
    const row = CR[(i + n - 1) % CR.length];
    items.push(mcq("Critical reasoning", row[0] + " " + row[1], row[2], row[3], { why: row[4] }));
  }
  const p1 = GMAT_RC[(n - 1) % GMAT_RC.length];
  const p2 = GMAT_RC[(n + 2) % GMAT_RC.length];
  function rc(pair) {
    const passage = { title: pair[0], paras: [pair[1]] };
    const sentence = pair[1].split(". ").filter(Boolean);
    return [0, 1, 2, 3].map((k, idx) => mcq("Reading comprehension", idx === 3 ? "Which claim does the passage limit or refuse?" : "Which statement matches the passage?", sentence[k % sentence.length].replace(/\.$/, ""), ["The passage says the opposite.", "The passage is about a different programme.", "The passage gives no evidence."], { passage: idx === 0 ? passage : null, group: pair[0], why: "The correct line is taken from the passage. The other options contradict it or leave the topic." }));
  }
  return items.concat(rc(p1)).concat(rc(p2));
}
function gmatDI(n) {
  const items = [];
  for (let i = 0; i < 10; i++) {
    const a = 20 + ((n + i) % 7) * 3;
    const b = 15 + ((n + i) % 5) * 2;
    const c = 10 + ((n + i) % 4);
    const north = a + (a + 4) + (a + 8);
    const south = b + (b + 3) + (b + 6);
    const higher = north === south ? "They were equal" : north > south ? "North" : "South";
    const passage = `North sold ${a}, ${a + 4} and ${a + 8}. South sold ${b}, ${b + 3} and ${b + 6}. East sold ${c} each month for three months.`;
    items.push(mcq("Data Insights", "Which region sold more in total, North or South?", higher, ["North", "South", "They were equal", "East", "Cannot be compared"].filter(x => x !== higher), { passage, why: `North total ${north}. South total ${south}.` }));
    items.push(mcq("Data Insights", "East's three-month total is", String(c * 3), [String(c * 2), String(c), String(north), String(c * 3 + 5)], { passage, why: `East sells ${c} three times, so ${c * 3}.` }));
  }
  return items.slice(0, 20);
}
function gmatPaper(n) {
  const q = gmatQuant(n, 21);
  const v = gmatVerbal(n);
  const d = gmatDI(n);
  if (q.length !== 21 || v.length !== 23 || d.length !== 20) throw new Error("GMAT counts " + [q.length, v.length, d.length]);
  return {
    title: "GMAT Focus · Full mock " + n,
    short: "Full length · Quant, Verbal, Data Insights",
    minutes: 135,
    flow: true,
    note: "Three 45-minute sections, 21 + 23 + 20 questions, as on the Focus Edition. This form does not adapt. There is no essay. The total is a practice estimate, not a GMAC score.",
    parts: [
      { id: "quant", label: "Quantitative", minutes: 45, intro: "21 problem-solving questions. No calculator is provided on this desk.", items: q },
      { id: "verbal", label: "Verbal", minutes: 45, intro: "23 questions: critical reasoning and short reading.", items: v },
      { id: "di", label: "Data Insights", minutes: 45, intro: "20 questions from the figures in the stem.", items: d }
    ]
  };
}

const TC = [
  ["The museum was so ______ that visitors booked a week ahead.", "popular", ["empty", "silent", "closed", "tiny"]],
  ["A ______ summary keeps the main result and leaves out the side stories.", "concise", ["endless", "vague", "loud", "late"]],
  ["The docks were full in the morning and ______ by evening.", "empty", ["fuller", "newer", "painted", "locked"]],
  ["The tutor asked for a ______ example, not a general claim.", "specific", ["hidden", "angry", "distant", "sweet"]],
  ["Night buses were ______ for workers who finish after the last train.", "introduced", ["cancelled", "eaten", "painted", "forgotten"]],
  ["The reminder was ______ : it named the book and the due date.", "clear", ["missing", "silent", "purple", "heavy"]],
  ["Rare journals are hard to ______, so the fine remained.", "replace", ["borrow", "read", "open", "count"]],
  ["The credit was small but ______ enough to change where riders left the bikes.", "strong", ["invisible", "sweet", "late", "blue"]],
  ["A practice score is ______ : it is not the official result.", "limited", ["official", "perfect", "final", "legal"]],
  ["The survey measured support for the rule, so its conclusion about noise was ______.", "unsupported", ["certain", "measured", "printed", "short"]],
  ["Students who met every week were ______ than groups that never met.", "stronger", ["quieter", "later", "fewer", "older"]],
  ["The path was poorly ______, so drivers were asked to call out each stop.", "signed", ["eaten", "sung", "sold", "worn"]],
  ["The second attempt was ______ only to students who had failed by a few marks.", "offered", ["refused", "hidden", "sold", "sung"]],
  ["Seeing the day's water use made the saving ______ to the household.", "visible", ["invisible", "illegal", "sweet", "distant"]],
  ["The file could not ______ a question, so students still came to class.", "answer", ["ask", "delete", "print", "lose"]],
  ["Complaints ______ after the stalls had to use clean water.", "fell", ["rose", "sang", "froze", "doubled"]],
  ["The free evening ______ the usual weekend crowd; weekend numbers stayed the same.", "did not replace", ["erased", "moved", "sold", "hid"]],
  ["An extra Saturday did not ______ the two-week wait.", "clear", ["create", "paint", "sing", "measure"]],
  ["The argument treats the discount as the cause and ______ the hostel gift.", "ignores", ["proves", "repeats", "prints", "weighs"]],
  ["A later recording with a live question hour ______ attendance.", "lowered", ["painted", "froze", "sold", "hid"]],
  ["The largest water savings came from houses that had a meter and a ______.", "repair", ["party", "song", "poster", "fine"]],
  ["Most riders wanted the quiet rule ______.", "kept", ["deleted", "sold", "sung", "eaten"]],
  ["The app helped learners ______ words, not speak faster.", "recognise", ["forget", "hide", "paint", "sell"]],
  ["A booking page was added so the galleries would not become too ______.", "crowded", ["empty", "dark", "cheap", "silent"]]
];
const SE = [
  ["The lecture was ______, and several students struggled to stay awake.", ["dull", "brisk", "tedious", "clear", "short", "lively"], [0, 2]],
  ["The notice was ______ and left nobody sure which room to use.", ["vague", "precise", "unclear", "brief", "bright", "final"], [0, 2]],
  ["Returning a bike to an empty dock was ______ by a small credit.", ["rewarded", "punished", "encouraged", "banned", "hidden", "delayed"], [0, 2]],
  ["Rare journals are ______, so a lost copy is a real problem.", ["scarce", "common", "rare", "heavy", "new", "free"], [0, 2]],
  ["The Friday buses were ______ after midnight.", ["packed", "empty", "crowded", "cheap", "late", "slow"], [0, 2]],
  ["The tutor's claim was ______ because a second change happened in the same week.", ["shaky", "certain", "weak", "printed", "long", "kind"], [0, 2]],
  ["The summary should be ______ and keep only the main result.", ["brief", "endless", "concise", "angry", "loud", "late"], [0, 2]],
  ["The path was ______ at night before the lights stayed on.", ["dark", "bright", "dim", "crowded", "free", "new"], [0, 2]],
  ["A practice band is ______ and should not be sent as an official score.", ["unofficial", "final", "informal", "perfect", "legal", "printed"], [0, 2]],
  ["The two groups were not ______, because one had already scored higher.", ["comparable", "different", "alike", "ready", "large", "late"], [0, 2]]
];
function greVerbal(n) {
  const items = [];
  for (let i = 0; i < 12; i++) {
    const row = TC[(i + (n - 1) * 3) % TC.length];
    items.push(mcq("Text completion", row[0], row[1], row[2], { why: "The sentence contrast leaves one word that fits." }));
  }
  for (let i = 0; i < 6; i++) {
    const row = SE[(i + n - 1) % SE.length];
    items.push({ kind: "pick2", task: "Sentence equivalence", q: row[0] + " Pick the two words that complete it and mean the same.", options: row[1], answers: row[2], why: "The two correct words are the pair that match each other and the sentence." });
  }
  const passages = [GMAT_RC[n - 1], GMAT_RC[(n + 3) % GMAT_RC.length], GMAT_RC[(n + 6) % GMAT_RC.length]];
  passages.forEach(pair => {
    const passage = { title: pair[0], paras: [pair[1]] };
    const bits = pair[1].split(". ").filter(Boolean);
    for (let k = 0; k < 3; k++) {
      items.push(mcq("Reading comprehension", "Which statement matches the passage?", bits[k].replace(/\.$/, ""), ["The passage says the opposite.", "The passage never mentions this topic.", "The passage gives no result."], { passage: k === 0 ? passage : null, group: "gre-" + pair[0], why: "The line is in the passage." }));
    }
  });
  if (items.length !== 27) throw new Error("verbal " + items.length);
  return items;
}
function greQuant(n) {
  const items = gmatQuant(n + 2, 21);
  const extra = [
    mcq("Quantitative comparison", "Quantity A: 3/5 of 40. Quantity B: 24.", "The two quantities are equal", ["Quantity A is greater", "Quantity B is greater", "The relationship cannot be determined"], { why: "3/5 × 40 = 24." }),
    mcq("Quantitative comparison", "Quantity A: 20% of 50. Quantity B: 15.", "Quantity B is greater", ["Quantity A is greater", "The two quantities are equal", "The relationship cannot be determined"], { why: "20% of 50 is 10, which is less than 15." }),
    mcq("Problem solving", "A class of 25 has 10 students who walk. What fraction walk?", "2/5", ["1/5", "1/2", "3/5", "10/15"], { why: "10/25 = 2/5." }),
    mcq("Problem solving", "What is 15% of 200?", "30", ["15", "20", "25", "35"], { why: "0.15 × 200 = 30." }),
    mcq("Quantitative comparison", "Quantity A: the area of a 4 by 5 rectangle. Quantity B: 20.", "The two quantities are equal", ["Quantity A is greater", "Quantity B is greater", "The relationship cannot be determined"], { why: "4 × 5 = 20." }),
    mcq("Problem solving", "If 3x = 27, x equals", "9", ["6", "8", "24", "30"], { why: "27 / 3 = 9." })
  ];
  const all = items.slice(0, 21).concat(extra);
  if (all.length !== 27) throw new Error("quant " + all.length);
  return all;
}
const ISSUES = [
  "Governments should fund public transport at night even where some trips are nearly empty. Discuss the extent to which you agree or disagree. Support your position with reasons and examples.",
  "Universities should record every lecture. Discuss the extent to which you agree or disagree. Consider both access for students who miss class and the effect on attendance.",
  "A small fee for a campus service is fairer than making it free for everyone. Discuss the extent to which you agree or disagree, with reasons and an example.",
  "Cities should publish practice results and methods, rather than promise an official score. Discuss the extent to which you agree or disagree.",
  "People learn a skill faster when they can see their own mistakes. Discuss the extent to which you agree or disagree, with an example from study or work."
];
function grePaper(n) {
  const verbal = greVerbal(n);
  const quant = greQuant(n);
  const v1 = verbal.slice(0, 12);
  const v2 = verbal.slice(12);
  const q1 = quant.slice(0, 12);
  const q2 = quant.slice(12);
  return {
    title: "GRE General · Full mock " + n,
    short: "Full length · Writing, Verbal, Quant",
    minutes: 118,
    flow: true,
    note: "One Issue essay (30 minutes), then Verbal in two sections (12 + 15) and Quant in two sections (12 + 15). The second section does not adapt on this desk. Scores are practice estimates.",
    parts: [
      { id: "aw", label: "Analytical Writing", minutes: 30, intro: "One Issue task. There is no separate argument task on the shorter General Test.", items: [{ kind: "write", task: "Analyze an Issue", seconds: 1800, min: 200, prompt: ISSUES[n - 1], keys: ["because", "example"], hint: "Take a position and support it. At least 200 words." }] },
      { id: "v1", label: "Verbal Reasoning · Section 1", minutes: 18, intro: "12 questions.", items: v1 },
      { id: "v2", label: "Verbal Reasoning · Section 2", minutes: 23, intro: "15 questions. This section is fixed, not adaptive.", items: v2 },
      { id: "q1", label: "Quantitative Reasoning · Section 1", minutes: 21, intro: "12 questions.", items: q1 },
      { id: "q2", label: "Quantitative Reasoning · Section 2", minutes: 26, intro: "15 questions. This section is fixed, not adaptive.", items: q2 }
    ]
  };
}

function countTask(parts, partId, task) {
  const part = parts.find(p => p.id === partId);
  return part.items.filter(item => item.task === task).length;
}
function assertPaper(paper, checks) {
  paper.parts.forEach(part => {
    if (!part.items.length) throw new Error(paper.title + " empty " + part.label);
    part.items.forEach(item => {
      if (item.kind === "single" || item.kind === "listen-single") {
        if (item.answer < 0 || item.answer >= item.options.length) throw new Error("bad single " + item.q);
      }
      if (item.kind === "multi" || item.kind === "listen-multi") {
        item.answers.forEach(a => { if (a < 0 || a >= item.options.length) throw new Error("bad multi"); });
      }
      if (item.kind === "pick2" && item.answers.length !== 2) throw new Error("pick2");
      if (item.kind === "reorder" && item.answer.length !== item.paras.length) throw new Error("reorder");
      if ((item.kind === "speak" || item.kind === "listen-speak" || item.kind === "chart-speak") && !(item.seconds > 0)) throw new Error("speak timer");
      if (item.kind === "sheet" || item.kind === "listen-paper") {
        if (!item.questions || !item.questions.length) throw new Error("empty sheet");
        item.questions.forEach(q => {
          if (q.options && (q.answer < 0 || q.answer >= q.options.length)) throw new Error("sheet option " + q.prompt);
          if (!q.options && (!q.answers || !q.answers.length)) throw new Error("sheet blank " + q.prompt);
        });
      }
      if (item.kind === "listen-paper" && (!item.sections || item.sections.length !== 4)) throw new Error("listen parts");
    });
  });
  checks.forEach(c => {
    const got = countTask(paper.parts, c[0], c[1]);
    if (got !== c[2]) throw new Error(paper.title + " " + c[1] + " " + got + " != " + c[2]);
  });
}

const exams = { ielts: [], ieltsgt: [], pte: [], toefl: [], gmat: [], gre: [] };
for (let n = 1; n <= 5; n++) {
  const pte = ptePaper(n);
  RA_ROWS.slice((n - 1) * 6, n * 6).forEach(r => {
    const w = words(raText(r));
    if (w < 25 || w > 70) throw new Error("read aloud words " + w);
  });
  assertPaper(pte, [
    ["speaking", "Read Aloud", 6],
    ["speaking", "Repeat Sentence", 10],
    ["speaking", "Describe Image", 3],
    ["speaking", "Respond to a Situation", 2],
    ["speaking", "Answer Short Question", 5],
    ["writing", "Summarize Written Text", 1],
    ["writing", "Write Email", 1],
    ["reading", "Reading & Writing FIB", 5],
    ["reading", "Multiple Choice, Multiple", 1],
    ["reading", "Re-order Paragraph", 2],
    ["reading", "Fill in the Blanks (Reading)", 4],
    ["reading", "Multiple Choice, Single", 1],
    ["listening", "Summarize Spoken Text", 1],
    ["listening", "Multiple Choice, Multiple", 1],
    ["listening", "Fill in the Blanks (Type In)", 2],
    ["listening", "Multiple Choice, Single", 1],
    ["listening", "Select Missing Word", 1],
    ["listening", "Highlight Incorrect Words", 2],
    ["listening", "Write From Dictation", 3]
  ]);
  const ielts = ieltsPaper(n);
  const lq = ielts.parts[0].items.reduce((sum, it) => sum + it.questions.length, 0);
  const rc = ielts.parts[1].items.length;
  if (ielts.parts[0].items.length !== 1 || lq !== 40 || rc !== 40) throw new Error("IELTS " + lq + " " + rc);
  const gt = ieltsGeneral(n);
  if (ielts.parts[2].items.length !== 2 || ielts.parts[3].items.length !== 9) throw new Error("IELTS skills");
  const gmat = gmatPaper(n);
  const gre = grePaper(n);
  const toefl = toeflPaper(n);
  [pte, ielts, gt, toefl, gmat, gre].forEach(paper => {
    const sum = paper.parts.reduce((n, p) => n + p.minutes, 0);
    if (sum > paper.minutes + 5) throw new Error(paper.title + " part minutes " + sum + " > " + paper.minutes);
  });
  exams.pte.push(pte);
  exams.ielts.push(ielts);
  exams.ieltsgt.push(gt);
  exams.toefl.push(toefl);
  exams.gmat.push(gmat);
  exams.gre.push(gre);
}

const out = "/* Generated by scripts/build-full.js. Five full-length original papers for each exam. */\nwindow.TK_FULL = " + JSON.stringify(exams) + ";\n";
const dest = path.join(__dirname, "..", "full.js");
fs.writeFileSync(dest, out);
const kb = Math.round(fs.statSync(dest).size / 1024);
console.log("wrote full.js", kb + "KB");
Object.keys(exams).forEach(k => {
  const tasks = exams[k][0].parts.reduce((n, p) => n + p.items.length, 0);
  console.log(k, "papers", exams[k].length, "tasks in paper 1", tasks, "minutes", exams[k][0].minutes);
});
