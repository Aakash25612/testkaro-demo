# TestKaro · IELTS Mind Map Academy

Site for IELTS Mind Map Academy, with the TestKaro mock-test desk. No build step.

## Files
- `index.html` — the site: layout, routes, test room, student desk, admin
- `content.js` — **the academy team's write-ups.** Paste text here; nothing else needs editing
- `mocks.js` — the full Mock 1 paper for each exam
- `sets.js` — the catalogue: 5 free sets and 8 paid sets per exam. Mocks 2–9 have their own questions. Mocks 10–13 are locked and waiting for questions you add in Admin → Mock tests
- `images/` — `logo.jpg`, and `founder.jpg` when you have it

## Pages
Routes are handled in the browser. On Vercel, any path that is not a real file falls back to `index.html`.

- `/` homepage, bento grid: hero, programmes, mock desk, route, founder, FAQ, contact
- `/ielts` `/pte` `/toefl` `/gmat` `/gre` exam overview: official format, score scale, course write-up
- `/ielts/mock-test` `/pte/mock-test` `/toefl/mock-test` `/gmat/mock-test` `/gre/mock-test` a separate mock page for each exam
- `/spoken-english` three levels (`#beginner`, `#intermediate`, `#advanced`)
- `/founder`, `/testimonials`
- `/student` student desk
- `/admin` owner panel: overview, mock sets (edit, add, upload, download, preview), payments, packs and QR, students, messages

Each mock has its own sections and its own scale:

| Exam  | Mock sections                              | Scored as                       |
|-------|--------------------------------------------|---------------------------------|
| IELTS | Reading, Writing Task 2                    | Band 0–9                        |
| PTE   | Reading, Write Essay                       | 10–90                           |
| TOEFL | Reading, Academic Discussion               | Band 1–6 (January 2026 scale)   |
| GMAT  | Quantitative, Verbal, Data Insights        | 205–805, sections 60–90         |
| GRE   | Analytical Writing, Verbal, Quantitative   | 130–170 each, Writing 0–6       |

## Adding the team's write-ups
Open `content.js`. Each exam has `intro`, `course` and `mock`. Paste the text between the quotes. Use `\n\n` for a new paragraph.
While `showSlots` is `true`, every empty field shows a dashed "write-up goes here" box so the team can see where it lands. Set it to `false` before launch.

## Motion
Page transitions (curtain wipe), scroll reveals, word-by-word headings, counters, cursor spotlight and tilt on cards, a drawn route line, and a marquee. Everything switches off for visitors who set "reduce motion" on their device.

## Settings
`FOUNDER_LINKEDIN` and `WHATSAPP` sit at the top of the script in `index.html`.

## Fresh MCQs from an API key
`api/mock.js` draws a new paper when a student starts a mock, then marks the writing they type. MCQs are still scored against the answer key in that paper. If the key is missing or the call fails, the sitting uses the saved paper in `mocks.js`.

In Vercel → Project → Settings → Environment Variables, add `OPENAI_API_KEY`, then redeploy. Optional: `OPENAI_MODEL` (default `gpt-4o-mini`) and `OPENAI_BASE_URL` for an OpenAI-compatible host. The key is read only on the server. Admin → Mock tests shows whether it is connected.

## Deploy to Vercel
Import this repo. Framework preset: **Other**. Leave the build command and output directory empty. Add `OPENAI_API_KEY` before relying on fresh papers.
Custom domain: Vercel → Project → Settings → Domains → add the domain, then set the DNS records Vercel shows at the registrar.

## Run locally
```bash
python3 -m http.server 8765
```
Open `http://127.0.0.1:8765/`. In-app links work from the homepage. A refresh on a direct path such as `/ielts/mock-test` needs the Vercel rewrite.
