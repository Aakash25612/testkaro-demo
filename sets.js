/*
  Mock-test catalogue. Five free sets per exam, then eight paid sets.
  Mock 1 uses the full paper in mocks.js. Mocks 2–9 are shorter papers below.
  Mocks 10–13 are visible and locked, with no questions until you add them in Admin.
  A saved edit in the browser overrides the paper for that set.
*/
(function () {
  const PRICE = 99;
  const exams = ["ielts", "pte", "toefl", "gmat", "gre"];

  function q(t, o, a) { return { t: t, o: o, a: a }; }
  function read(title, paras, questions) {
    return { id: "reading", label: "Reading", kind: "mcq", time: "20 min", passage: { title: title, paras: paras }, questions: questions };
  }
  function essay(label, prompt, min, max, posts) {
    const s = { id: "writing", label: label, kind: "essay", time: max ? "20 min" : "40 min", prompt: prompt, minWords: min, guide: "Write a direct answer.", sample: "" };
    if (max) s.maxWords = max;
    if (posts) s.posts = posts;
    return s;
  }

  const IELTS = [
    ["Night buses", "Several cities now run buses through the night on the busiest routes. The aim is to get hospital staff and airport workers home after the last train.", "A review found the buses fullest after midnight on Fridays, and nearly empty on Tuesdays. The city kept the Friday service and cut Tuesday trips.",
      ["Why were the night buses introduced?", ["To replace every train", "To get late workers home", "To raise ticket prices", "To close the airport"], 1],
      ["The buses were fullest on Fridays.", ["True", "False", "Not given"], 0],
      ["What happened to the Tuesday service?", ["It was expanded", "It was cut", "It became free", "It moved to the morning"], 1],
      "Some people think cities should run public transport all night. Others say night services cost too much. Discuss both views and give your opinion."],
    ["Library fines", "The university library stopped charging daily fines for late books. In the next year, more books came back, and staff spent less time on payment disputes.", "A few rare journals still need a fine, because they cannot be replaced quickly. Ordinary course books no longer carry one.",
      ["What changed for ordinary course books?", ["They were removed", "They no longer carry a fine", "They can be kept forever", "They cost more to borrow"], 1],
      ["More books came back after fines stopped.", ["True", "False", "Not given"], 0],
      ["Why do rare journals still have a fine?", ["Students prefer them", "They cannot be replaced quickly", "They are cheaper", "The rule is not given"], 1],
      "Some people think libraries should never fine students. Others think fines are the only way to get books back. Discuss both views and give your opinion."],
    ["Language apps", "A college asked beginners to practise vocabulary on a phone app for ten minutes a day. After six weeks they recognised more words than a class that only used the textbook.", "The app did not help them speak any faster. Teachers said speaking still needed a person to answer back.",
      ["What did the app improve?", ["Speaking speed", "Recognising words", "Handwriting", "Grammar exams"], 1],
      ["The textbook group recognised more words.", ["True", "False", "Not given"], 1],
      ["What did teachers say speaking still needed?", ["A longer textbook", "A person to answer", "A quieter room", "More vocabulary lists"], 1],
      "Some people believe a language app is enough to learn English. Others believe a teacher is still necessary. Discuss both views and give your opinion."],
    ["Street food", "The council licensed street-food stalls and required gloves and clean water. Complaints about illness fell over the following summer.", "Prices went up slightly. Regular customers told researchers they were willing to pay more if the stall looked clean.",
      ["What did the council require?", ["Lower prices", "Gloves and clean water", "Fewer stalls", "A new market building"], 1],
      ["Complaints about illness fell.", ["True", "False", "Not given"], 0],
      ["How did regular customers react to higher prices?", ["They stopped coming", "They would pay more for a clean stall", "They asked for gloves", "The passage does not say"], 1],
      "Street food should be strictly licensed, even if prices rise. To what extent do you agree?"],
    ["Museum nights", "The city museum opened free on the first Thursday evening of each month. Visits from people under 30 rose, while weekend numbers stayed about the same.", "The evening slots filled by 6 pm. The museum then added a booking page so the galleries would not become too crowded.",
      ["Who visited more often?", ["Weekend families", "People under 30", "School groups only", "Tourists from abroad"], 1],
      ["Weekend visitor numbers fell sharply.", ["True", "False", "Not given"], 1],
      ["Why was a booking page added?", ["To charge a fee", "To stop the galleries becoming too crowded", "To close on Thursdays", "To replace the staff"], 1],
      "Museums should offer a free evening every month. To what extent do you agree?"],
    ["Office cycling", "A firm paid half the cost of a bicycle for any employee who rode to work at least three days a week. Within a year, a third of the staff had joined.", "The car park was still full on rainy days. Managers kept a small shuttle for people who could not cycle.",
      ["What did the firm pay?", ["The whole cost of a car", "Half the cost of a bicycle", "A daily bonus", "Train tickets"], 1],
      ["Everyone cycled in the rain.", ["True", "False", "Not given"], 1],
      ["Why was the shuttle kept?", ["The bikes were stolen", "Some people could not cycle", "The car park closed", "The firm moved offices"], 1],
      "Employers should pay people to cycle to work rather than provide parking. To what extent do you agree?"],
    ["City water", "Meters were fitted in a dry district, and households could see each day's use on a phone. Average use fell by 18 percent in the first hot season.", "A neighbour scheme repaired leaks for free. The biggest savings came from houses that had both a meter and a repair.",
      ["What fell by 18 percent?", ["The price of water", "Average use", "The number of houses", "Rainfall"], 1],
      ["The biggest savings came from meters alone.", ["True", "False", "Not given"], 1],
      ["What did the neighbour scheme do?", ["Sold bottled water", "Repaired leaks for free", "Removed the meters", "Raised the water bill"], 1],
      "Households should pay for water according to how much they use. To what extent do you agree?"],
    ["Exam retakes", "The college let students retake one failed module in the same term, instead of waiting a year. Pass rates on that second attempt were higher than the year before.", "Tutors warned that a retake should not become a habit. Students who failed two modules still had to wait.",
      ["When could students retake one failed module?", ["After a year", "In the same term", "Only in summer", "Never"], 1],
      ["Second-attempt pass rates were higher.", ["True", "False", "Not given"], 0],
      ["What happened to students who failed two modules?", ["They were given a third chance immediately", "They still had to wait", "They left the college", "The passage does not say they waited"], 1],
      "Students who fail an exam should be allowed to retake it quickly. To what extent do you agree?"]
  ];

  const PTE = [
    ["Campus cafe", "The campus cafe used to throw away sandwiches at closing time. It now sells them at half price in the last hour, and posts the number left on a board by the door.", "Waste fell, and the last hour became the busiest. Staff still throw away anything that has been on the shelf all day.",
      ["What happens in the last hour?", ["Sandwiches are free", "Sandwiches are half price", "The cafe closes early", "New sandwiches are baked"], 1],
      ["The blank: Waste ______, and the last hour became the busiest.", ["fell", "rose", "stopped", "doubled"], 0],
      ["What is still thrown away?", ["Everything unsold", "Food that has been out all day", "Only drinks", "Nothing"], 1],
      "Universities should force campus shops to cut food waste. To what extent do you agree?"],
    ["Group projects", "A tutor split the grade for a group project into a shared mark and a short individual note. Students who used to stay quiet began to write their own part of the note.", "The shared mark still mattered. Groups that met every week scored higher than groups that divided the work and never met.",
      ["What was added to the grade?", ["A longer exam", "An individual note", "A class vote", "An attendance fine"], 1],
      ["The blank: Groups that met every week scored ______.", ["lower", "higher", "the same", "nothing"], 1],
      ["Which groups did worse?", ["Groups that met weekly", "Groups that split the work and never met", "Groups with a leader", "The passage does not compare them"], 1],
      "Group projects should include an individual mark. To what extent do you agree?"],
    ["Recorded lectures", "The department recorded every lecture and kept the file for two weeks. Students who missed a class could watch it once.", "Attendance did not fall. The tutor said people still came because the recording had no questions and no chance to ask one.",
      ["How long was a recording kept?", ["One day", "Two weeks", "A whole year", "Until the exam"], 1],
      ["The blank: Attendance did not ______.", ["fall", "matter", "rise", "count"], 0],
      ["Why did the tutor think people still attended?", ["The room was warm", "The recording had no chance to ask a question", "Attendance was graded", "The files were deleted"], 1],
      "Lectures should always be recorded for students who miss class. To what extent do you agree?"],
    ["Quiet coaches", "The morning train marked the last two coaches as quiet. Phones had to stay on silent, and tickets were checked more often there than in the rest of the train.", "A survey found most riders wanted the rule kept. A smaller group said the coaches were no quieter than the others.",
      ["What was the rule in the last two coaches?", ["No tickets", "Phones on silent", "No seating", "Free travel"], 1],
      ["The blank: Tickets were checked more often ______ than in the rest of the train.", ["there", "nowhere", "later", "online"], 0],
      ["What did most riders want?", ["The rule removed", "The rule kept", "More coaches", "Lower fares"], 1],
      "Public transport should have strictly quiet areas. To what extent do you agree?"],
    ["Part-time shifts", "The bookshop lets students pick shifts on a Sunday app. Shifts that nobody chooses by Monday are offered with a small extra payment.", "The manager said the extra payment is rare. Most weeks the board is full by Sunday night.",
      ["When do students pick shifts?", ["On Sunday", "Every morning", "After the exam", "Once a month"], 0],
      ["The blank: Unwanted shifts are offered with a small extra ______.", ["payment", "book", "fine", "holiday"], 0],
      ["How often is the extra payment needed?", ["Every day", "Rarely", "Only in winter", "Never, according to the staff"], 1],
      "Students should be free to choose their own work shifts. To what extent do you agree?"],
    ["Hostel kitchens", "The hostel closed the shared kitchen at 11 pm after noise complaints. Residents can still use a small pantry for water and fruit all night.", "A vote the next month kept the 11 pm rule. The pantry hours were extended to 24 hours.",
      ["What closes at 11 pm?", ["The whole hostel", "The shared kitchen", "The pantry", "The front gate"], 1],
      ["The blank: The pantry stays open for water and ______.", ["fruit", "classes", "visitors", "exams"], 0],
      ["What did the vote decide?", ["To reopen the kitchen all night", "To keep the 11 pm rule", "To close the pantry", "To move the hostel"], 1],
      "Shared student housing should have strict quiet hours. To what extent do you agree?"],
    ["Park lights", "The council left the park lights on until midnight instead of 9 pm. More people walked home through the park, and reported incidents on that path fell.", "The electricity bill rose. The council said the bill was still lower than the cost of one extra night patrol.",
      ["Until when are the lights now on?", ["9 pm", "Midnight", "Dawn", "6 pm"], 1],
      ["The blank: Reported incidents on that path ______.", ["fell", "rose", "ended", "doubled"], 0],
      ["How did the council justify the bill?", ["It was zero", "It cost less than an extra patrol", "Residents paid it", "The lights were solar"], 1],
      "Cities should spend more on lighting public paths at night. To what extent do you agree?"],
    ["Repair cafe", "Once a month volunteers repair clothes and small appliances for free in the town hall. People bring the broken item and stay while it is fixed, so they can see the repair.", "The waiting list is two weeks long. Organisers refuse anything that needs a spare part they do not already have.",
      ["How often is the repair cafe held?", ["Every day", "Once a month", "Once a year", "Every weekend"], 1],
      ["The blank: People stay while the item is ______.", ["fixed", "sold", "thrown", "painted"], 0],
      ["What will organisers not accept?", ["Clothes", "Items needing a spare part they do not have", "Small appliances", "Anything broken"], 1],
      "Communities should repair goods instead of replacing them. To what extent do you agree?"]
  ];

  const TOEFL = [
    ["Coral nurseries", "Researchers grow small pieces of coral on underwater frames, then move them onto damaged reefs. The frames keep the pieces off the sand, where they would be buried.", "Survival is highest when the pieces are moved in cooler months. Summer moves often fail because the water is already too warm.",
      ["Why are the frames used?", ["To catch fish", "To keep coral pieces off the sand", "To cool the ocean", "To replace boats"], 1],
      ["The word \"buried\" is closest in meaning to", ["covered", "measured", "painted", "counted"], 0],
      ["When do moves fail most often?", ["Cooler months", "Summer", "At night only", "The passage does not say"], 1],
      "Cities near reefs should pay to restore coral, even if the work is slow. Do you agree? Reply to the professor and the students.",
      [["Professor Sen", "Should public money be spent growing coral, or is that the job of hotels that profit from the reef?"], ["Mina", "Public money should start the nurseries. Hotels can join later, but they will not begin the work."], ["Chris", "Hotels already pay high taxes. Another bill will not fix a warming sea."]]],
    ["Study sleep", "A lab asked students to keep the same bedtime for two weeks. They did not sleep more hours. They did feel less sleepy in morning classes.", "The gain disappeared in the week of irregular sleep that followed. The researchers tied the benefit to the regular hour, not to a longer night.",
      ["What changed during the two weeks?", ["Hours of sleep increased a lot", "Students felt less sleepy in morning classes", "Classes were cancelled", "Beds were replaced"], 1],
      ["\"Irregular\" is closest in meaning to", ["uneven", "deeper", "silent", "early"], 0],
      ["What did the researchers tie the benefit to?", ["A longer night", "The regular hour", "A new mattress", "Weekend sleep"], 1],
      "Colleges should require first-year students to keep a fixed bedtime. Do you agree?",
      [["Professor Shah", "Should a college set rules about when students sleep?"], ["Leela", "A fixed bedtime helped me study. A rule for the first month would be fair."], ["Noah", "Students are adults. A sleep rule treats them like children."]]],
    ["City bees", "Rooftop hives in one district produced less honey the year a new bus route opened. The researcher blamed diesel dust on the flowers, not a lack of flowers.", "When the buses were switched to a cleaner fleet, honey yields recovered the next season. Flower counts had stayed almost the same throughout.",
      ["What fell when the bus route opened?", ["The number of roofs", "Honey yields", "The flower counts, sharply", "Rain"], 1],
      ["What did the researcher blame?", ["A lack of flowers", "Diesel dust", "Cold weather", "Too many hives"], 1],
      ["What happened after the cleaner fleet arrived?", ["Hives were removed", "Honey yields recovered", "Flowers disappeared", "Nothing changed"], 1],
      "Cities should ban the dirtiest buses to protect urban wildlife. Do you agree?",
      [["Professor Iyer", "Is a cleaner bus fleet worth the cost if the goal is a healthier city, not only faster trips?"], ["Asha", "Yes. The honey came back without planting a single new flower."], ["Ben", "Buses are for people. Wildlife projects should find another fund."]]],
    ["Paper maps", "Hikers who carried a paper map made fewer wrong turns than hikers with only a phone, once the phone battery died. While the battery lasted, both groups were equally accurate.", "The paper group was slower at the start. They spent time folding the map and matching it to the trail sign.",
      ["When did the paper-map group do better?", ["At the very start", "After the phone battery died", "Only in cities", "Never"], 1],
      ["While the battery lasted, the phone group was more accurate.", ["True", "False", "Not given", "Only on highways"], 1],
      ["Why was the paper group slower at the start?", ["They were lost", "They spent time matching the map to the sign", "The trail was closed", "Their phones were faster"], 1],
      "Schools should still teach people to read paper maps. Do you agree?",
      [["Professor Cole", "Are paper maps still worth teaching when almost everyone has a phone?"], ["Ria", "Yes. A phone dies. A map does not."], ["Sam", "Teach the phone well, including offline maps. Paper is a hobby."]]],
    ["Shared textbooks", "The department bought one set of textbooks for the library instead of asking every student to buy a copy. Loan times were limited to four hours when an assignment was due.", "Students who read the library copy scored no worse than students who owned the book. Owning a copy did predict who finished the reading earlier.",
      ["What did the department buy?", ["A book for every student", "One library set", "New laptops", "Exam papers"], 1],
      ["Library readers scored worse.", ["True", "False", "Not given", "Only in one class"], 1],
      ["What did owning a copy predict?", ["A higher score", "Who finished the reading earlier", "Who failed", "Nothing"], 1],
      "Universities should lend core textbooks instead of asking students to buy them. Do you agree?",
      [["Professor Das", "Should the university buy the books, or is a personal copy part of studying?"], ["Omar", "Lend them. The scores were the same, and the cost is not."], ["Priya", "I annotate my own copy. A four-hour loan is not enough."]]],
    ["Tutor hours", "The writing centre moved from booked appointments to a daily walk-in hour. More students came once, and fewer came back for a second visit.", "Tutors said the first visit fixed the urgent paragraph. Longer problems, such as a whole essay plan, still needed a booked hour.",
      ["What replaced booked appointments for one hour a day?", ["A closed door", "Walk-in time", "An online test", "A longer exam"], 1],
      ["Repeat visits increased.", ["True", "False", "Not given", "Only online"], 1],
      ["What still needed a booked hour?", ["A spelling list", "A whole essay plan", "Finding the room", "Nothing"], 1],
      "Universities should offer walk-in help instead of only booked appointments. Do you agree?",
      [["Professor Khan", "Is a walk-in hour fairer than a system where only organised students book ahead?"], ["Elena", "Fairer. I would never have booked, and the hour still helped."], ["Jon", "Walk-ins crowd out the students who prepared a real question."]]],
    ["Market plastic", "A food market charged for plastic bags and gave a cloth bag to anyone who asked. Bag sales dropped in a month. Cloth bags were often left at home.", "Stall holders said fruit still went into a plastic sleeve. The charge changed the big bags, not the small ones.",
      ["What dropped within a month?", ["Fruit sales", "Plastic bag sales", "The number of stalls", "Cloth bag prices"], 1],
      ["People always remembered their cloth bags.", ["True", "False", "Not given", "Only on Sundays"], 1],
      ["What did the charge fail to change?", ["Big bags", "Small plastic sleeves for fruit", "Market hours", "Prices of cloth bags"], 1],
      "Shops should charge for every plastic bag, including small ones. Do you agree?",
      [["Professor Nair", "Does a bag charge change habits, or only the size of the bag people take?"], ["Dev", "It changed the big bags. That is a real cut in plastic."], ["Lara", "If fruit sleeves remain, the policy is mostly a feeling."]]],
    ["Night markets", "Researchers counted conversations at a night market and at a supermarket at the same hour. Shoppers at the market spoke to someone outside their group more than twice as often.", "The market was louder and slower. Several shoppers said they came for the walk as much as for the food.",
      ["Where did people speak to strangers more often?", ["The supermarket", "The night market", "Equally", "Neither place"], 1],
      ["The market was quieter than the supermarket.", ["True", "False", "Not given", "Only indoors"], 1],
      ["Why did several shoppers say they came?", ["Only for low prices", "For the walk as well as the food", "To avoid speaking", "To count conversations"], 1],
      "Cities should protect night markets because they are social, not only because they sell food. Do you agree?",
      [["Professor Ortiz", "Should a city spend to keep a night market open if a supermarket is cheaper to run?"], ["Hana", "Yes. The talking is the point. A supermarket does not replace it."], ["Will", "Spend on food prices, not on atmosphere."]]]
  ];

  function row(topic, a, b, q1, q2, q3, prompt, posts) {
    return { topic: topic, paras: [a, b], qs: [q(q1[0], q1[1], q1[2]), q(q2[0], q2[1], q2[2]), q(q3[0], q3[1], q3[2])], prompt: prompt, posts: posts || null };
  }
  function from(list) {
    return list.map(function (r) {
      return row(r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7]);
    });
  }

  function quant(n) {
    const x = n + 4;
    const pen = 20 + n;
    const save = 8;
    const pack = pen * 4 - save;
    return [
      q("If x + " + n + " = " + (2 * n + 4) + ", what is x?", [String(x), String(x + 1), String(n), String(x + 2), String(n + 1)], 0),
      q("A pen costs ₹" + pen + ". A pack of 4 costs ₹" + pack + ". How much do you save against four single pens?", ["₹" + save, "₹" + (save + 4), "₹" + pen, "₹" + pack, "₹" + (save + 8)], 0)
    ];
  }
  function verbal(item) {
    return {
      id: "verbal", label: "Verbal", kind: "mcq", time: "10 min",
      passage: { title: item.topic, paras: item.paras },
      questions: [
        q("Which statement is best supported by the passage?", [item.qs[0].o[item.qs[0].a], item.qs[0].o[0] === item.qs[0].o[item.qs[0].a] ? item.qs[0].o[1] : item.qs[0].o[0], "The passage is about a different city", "No change is described", "The numbers fell to zero"], 0),
        q("Which finding, if true, would weaken the result in the passage?", ["A later count reversed the result", "The researchers published their method", "Readers found the topic interesting", "The study was done in one place", "Someone summarised the passage"], 0)
      ]
    };
  }
  function di(n) {
    const a = 80 + n * 5, b = 70 + n * 3;
    const north = 3 * a + 30, south = 3 * b + 20;
    const higher = north === south ? "They were equal" : north > south ? "North" : "South";
    const opts = ["North", "South", "They were equal", "Cannot be compared"];
    return {
      id: "di", label: "Data Insights", kind: "mcq", time: "10 min",
      passage: { title: "Three-month sales", paras: ["North sold " + a + ", " + (a + 10) + " and " + (a + 20) + ". South sold " + b + ", " + (b + 5) + " and " + (b + 15) + "."] },
      questions: [
        q("Which region sold more in total?", opts, opts.indexOf(higher)),
        q("North's third month was higher than its first month by how many units?", ["10", "20", "30", String(a)], 1)
      ]
    };
  }

  function englishPaper(exam, item, minutes) {
    const label = exam === "pte" ? "Write Essay" : exam === "toefl" ? "Academic Discussion" : "Writing Task 2";
    const min = exam === "toefl" ? 100 : exam === "pte" ? 200 : 250;
    const max = exam === "pte" ? 300 : null;
    const sections = [read(item.topic, item.paras, item.qs)];
    sections.push(essay(label, item.prompt, min, max, item.posts));
    return { title: item.topic, short: "Reading + " + label, minutes: minutes, sections: sections };
  }
  function gmatPaper(item, n) {
    return {
      title: item.topic, short: "Quant + Verbal + Data Insights", minutes: 30,
      sections: [
        { id: "quant", label: "Quantitative", kind: "mcq", time: "10 min", questions: quant(n) },
        verbal(item),
        di(n)
      ]
    };
  }
  function grePaper(item, n) {
    const aw = essay("Analytical Writing", item.prompt, 200, null, null);
    aw.time = "15 min";
    return {
      title: item.topic, short: "Analytical Writing + Verbal + Quant", minutes: 35,
      sections: [
        aw,
        { id: "verbal", label: "Verbal Reasoning", kind: "mcq", time: "10 min", questions: item.qs },
        { id: "quant", label: "Quantitative Reasoning", kind: "mcq", time: "10 min", questions: quant(n).concat([
          q("A price rises by 20% and then falls by 20%. The final price is what percent of the original?", ["100%", "96%", "80%", "120%"], 1)
        ]) }
      ]
    };
  }

  const banks = { ielts: from(IELTS), pte: from(PTE), toefl: from(TOEFL), gmat: from(IELTS), gre: from(IELTS) };
  const minutes = { ielts: 40, pte: 35, toefl: 30, gmat: 30, gre: 35 };
  const names = { ielts: "IELTS Academic", pte: "PTE", toefl: "TOEFL iBT", gmat: "GMAT Focus", gre: "GRE General" };

  function paperFor(exam, item, n) {
    if (exam === "gmat") return gmatPaper(item, n);
    if (exam === "gre") return grePaper(item, n);
    return englishPaper(exam, item, minutes[exam]);
  }

  const sets = [];
  exams.forEach(function (exam) {
    const bank = banks[exam];
    for (let n = 1; n <= 13; n++) {
      const free = n <= 5;
      const set = {
        id: exam + "-" + n,
        exam: exam,
        n: n,
        title: names[exam] + " · Mock " + n,
        access: free ? "free" : "paid",
        price: free ? 0 : PRICE,
        minutes: n === 1 ? null : minutes[exam],
        short: "",
        useBase: n === 1,
        paper: null
      };
      if (n <= 5 && window.TK_FULL && window.TK_FULL[exam] && window.TK_FULL[exam][n - 1]) {
        const paper = window.TK_FULL[exam][n - 1];
        set.full = true;
        set.useBase = false;
        set.paper = null;
        set.title = paper.title;
        set.short = paper.short;
        set.minutes = paper.minutes;
      } else if (n >= 2 && n <= 9) {
        const built = paperFor(exam, bank[n - 2], n);
        set.paper = built;
        set.title = names[exam] + " · " + built.title;
        set.short = built.short;
        set.minutes = built.minutes;
      } else if (n > 9) {
        set.short = "Questions not added yet";
        set.minutes = minutes[exam];
      }
      sets.push(set);
    }
  });
  for (let n = 1; n <= 5; n++) {
    const paper = window.TK_FULL && window.TK_FULL.ieltsgt && window.TK_FULL.ieltsgt[n - 1];
    if (!paper) continue;
    sets.push({
      id: "ieltsgt-" + n,
      exam: "ielts",
      track: "general",
      n: n,
      title: paper.title,
      access: "free",
      price: 0,
      minutes: paper.minutes,
      short: paper.short,
      full: true,
      useBase: false,
      paper: null
    });
  }

  window.TK_SET_PRICE = PRICE;
  window.TK_BUNDLE = { price: 594, count: 8, label: "Buy 6, get 2 free" };
  window.TK_SETS = sets;
  window.TK_EMPTY = function (exam, title) {
    const item = { topic: title || "New set", paras: ["Write the passage here."], qs: [q("Write the question here.", ["Option A", "Option B", "Option C", "Option D"], 0)], prompt: "Write the task the student must answer.", posts: null };
    const built = paperFor(exam, item, 2);
    built.title = title || "New set";
    return built;
  };
})();
