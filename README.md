# My portfolio

Source for **https://heinhtetthu.pages.dev**.

Every push to `main` deploys the `public/` folder to Cloudflare Pages (see `.github/workflows/deploy.yml`). It's live about a minute later.

## Editing content

The easy way: open **https://heinhtetthu.pages.dev/admin/** and sign in with your GitHub token. You can add, edit, reorder and delete skills, jobs, education, certificates, apps, chat answers and more. The live preview beside the editor shows every change, and clicking a text in it opens the right field. Press **Publish** when you're happy: it lists what changed first.

- Changes you haven't published stay in your browser as a draft, also when you close the page.
- `Ctrl K` finds anything, `Ctrl Z` undoes, `Ctrl S` publishes.
- The dashboard lists earlier versions, and can bring one back as a draft.

All the text lives in one file, `public/content.json`, so you can also edit it straight on GitHub.

### Admin token (one time)

1. Go to https://github.com/settings/personal-access-tokens/new
2. Name it "Portfolio admin" and pick an expiry date.
3. Repository access: **Only select repositories** and pick `my-portfolio`.
4. Permissions: **Contents: Read and write**. Nothing else.
5. Generate it, copy it, and paste it into the admin sign-in page.

The token stays in your browser only. If you lose a device, delete the token on GitHub.

## Deploy setup (one time)

1. In Cloudflare, go to **My Profile > API Tokens > Create Token > Create Custom Token**. Give it **Account > Cloudflare Pages > Edit** only, then create it and copy it.
2. In this repo, go to **Settings > Secrets and variables > Actions > New repository secret**. Name: `CLOUDFLARE_API_TOKEN`, value: the token.

The Cloudflare account ID is already in the workflow file (it is not a secret).

## Folder map

There is no build step: the browser loads the files in `public/` as they are.

```
public/
  index.html, resume.html, cover-letter.html
  content.json        all the editable text and lists
  css/                one file per section. themes.css and country.css hold the country looks
  js/
    main.js           starts the page and lists its sections
    document-page.js  resume and cover letter
    core/             shared: loading content, themes, small helpers, choices also used by the admin
    hero/  globe/     top of the main page
    country/          interactive hero and Hello section of the country pages. draw.js has the shared drawing helpers,
                      landmarks/ the detailed buildings
    projects/         "Projects you can play with", one file per project
    sections/         every other section, one file each
    chat/             the Ask Me button and chat, on every page. panel.js is the window, conversation.js the messages
  admin/css/          one file per part of the admin
  admin/js/
    main.js           top bar, shortcuts, and which screen is open
    menu.js           the sidebar, its groups, and the menu on phones
    appearance.js     light and dark mode. The colours are in admin/css/base.css
    schema.js         every section of the admin and its fields, as data
    store.js          the draft, undo and redo, and merging in edits made elsewhere
    changes.js        what changed since the last publish. publish.js shows and sends it
    preview*.js       the live preview: loading it, its toolbar, and matching the page to the fields
    fields.js         field types for the forms. The bigger ones are in field-lists.js and field-maps.js
    ask-options.js    Ask Allen's modes, tones and example questions
    scholarship-options.js  the scholarship helper's tasks and question bank
    dropdown.js       the dropdown used in place of <select>, so its open menu can be styled
    chats.js          Ask Allen's saved conversations. chats-sample.js has made-up ones for practice mode
    knowledge-text.js turns the knowledge base text into topics and facts, and back
    visits.js         the numbers on the Visitors screen. visits-sample.js has made-up ones for practice mode
    views/            one file per kind of screen. Ask Allen's are the ask*.js files
  _worker.js/         the server part. It is a folder, bundled when it deploys
    index.js          routes and security headers
    ask-prompts.js    what Ask Allen is told for each mode and tone
    scholarship.js    what the scholarship helper is told for each task
    api/              chat.js, ask.js, chats.js (Ask Allen's history), knowledge.js, visit.js (counts visits), insights.js (reads them)
    lib/              shared helpers
tools/visits.sql      the visit counter's tables
tools/chats.sql       the table for Ask Allen's conversations
tools/make-pdfs.js    makes the resume and cover letter PDFs. The deploy runs it, so they are not in git
```

## Adding things

| To add                                            | Do this                                                                                                                                                                                                                        |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Text, skills, jobs, certificates, apps, countries | Use the admin                                                                                                                                                                                                                  |
| A section on the page                             | Write `js/sections/<name>.js` and `css/<name>.css`, link the CSS in `index.html`, and add the section to the list in `js/main.js`. Also add the JS to the `modulepreload` list in `index.html`, so the page keeps opening fast |
| A playable project                                | Add its slide to `index.html`, write `js/projects/<name>.js`, and add both in `js/projects/index.js`                                                                                                                           |
| A colour theme                                    | Add an entry to `js/core/themes.js`. The admin picks it up                                                                                                                                                                     |
| An interactive country hero                       | Write `js/country/scenes/<theme>.js` draw its buildings in `js/country/landmarks/<theme>.js`, and set `scene: true` on the theme                                                                                               |
| A skyline picture                                 | Add an entry to `js/hero/skylines.js`. The admin picks it up                                                                                                                                                                   |
| Something new to edit in the admin                | Add an entry to `admin/js/schema.js`                                                                                                                                                                                           |
| A group in the admin's menu                       | Use its name as the `group` of an entry in `admin/js/schema.js`, and give it an icon in `GROUP_ICONS` there                                                                                                                    |
| A kind of field in the admin's forms              | Write its function in `admin/js/fields.js` and add it to `TYPES`                                                                                                                                                               |
| An Ask Allen mode or tone                         | Add it to `_worker.js/ask-prompts.js` and `admin/js/ask-options.js`, with the same key                                                                                                                                         |
| An API route                                      | Write `_worker.js/api/<name>.js` and add it to `ROUTES` in `_worker.js/index.js`                                                                                                                                               |
| An outside service (fonts, API)                   | Allow it in `_worker.js/lib/security.js`, or browsers will block it                                                                                                                                                            |

## Working on the code

- Try the admin without signing in: open `/admin/?practice` on a local or preview address. Nothing is sent to GitHub.
- Preview with the server part and country links: `npx wrangler pages dev public --kv KB`, then open the address it prints.
- Make the PDFs (optional): `npm install --no-save puppeteer-core@24 && node tools/make-pdfs.js "<path to Chrome>"`.
- Format before you commit: `npx prettier@3 --write public tools`.

## AI chat (Gemini)

The Ask Me chat (the button in the corner of every page) asks Gemini through `/api/chat` (`public/_worker.js/api/chat.js`). Gemini only gets the facts in `content.json` and `resume.html`, and is told not to make anything up. If Gemini is off or fails, the chat uses the written answers in `content.json`.

To switch it on:

1. Get a free API key at https://aistudio.google.com/apikey
2. In Cloudflare: **Workers & Pages > heinhtetthu > Settings > Variables and Secrets > Add**. Type **Secret**, name `GEMINI_API_KEY`, paste the key, then save.
3. Redeploy (push any change, or run the deploy workflow again).

Optional: add a plain variable `GEMINI_MODEL` to pick a different model (default `gemini-flash-latest`).

## Countries and themes

Each country in **Admin > Countries** gets its own link (for example `/singapore`), hero picture, colour theme, and resume and cover letter PDFs. The main site uses the 3D globe.

## Ask Allen (private AI clone)

The admin portal has **Ask Allen** and **Knowledge base** sections. They call `/api/me/ask` and `/api/me/kb` (`public/_worker.js/api/ask.js` and `knowledge.js`).

- Only Allen can use them: the worker checks with GitHub that the admin token belongs to `heinhtetthu`. Anyone else gets 401, so visitors can't use the Gemini key.
- The knowledge base is private. It is stored in Cloudflare KV (namespace `allen-kb`, bound to the Pages project as `KB`), not in this public repo or on the site. The previous version is kept as `kb:prev`.
- Conversations are private too. They are saved through `/api/me/chats` in Cloudflare D1 (database `portfolio-chats`, bound to the Pages project as `CHATS`), so they are the same on every device. To set it up again, create the database, run `tools/chats.sql` on it and add the binding. Without it, only the open chat is kept, in the browser.
- **Edit** under a question sends it again with new wording. The messages after it are replaced, and Undo brings them back.
- The knowledge base is one text: `## ` starts a topic and `- ` a fact. The Knowledge base screen shows it as topics, or as plain text. Saving there keeps facts that were taught in Ask Allen meanwhile.
- Answers use the knowledge base plus the site facts from `content.json` and `resume.html`. "Teach your clone" adds a dated line under "Added from Ask Allen".

**Scholarship helper** is an Ask Allen mode with six tasks: answer a question, write an essay, write a personal statement, plan an answer, check a draft and practise an interview.

- A task is one entry in `_worker.js/scholarship.js` (its instructions) and one in `admin/js/scholarship-options.js` (its button), with the same key. The question bank is in the second file too.
- Some funders ban AI-written answers. For those, listed in `NO_AI` in both files, it only plans, checks and practises. A checkbox does the same for any other scholarship.

## Visitors

**Admin > Visitors** shows how many people come, from which countries and cities, how they found the site, how long they stay, and what they open. Try it with made-up visits at `/admin/?practice` on a local or preview address.

- `js/core/visit-counter.js` runs on every page and reports to `/api/visit`. The rows are in Cloudflare D1 (database `portfolio-visits`, bound to the Pages project as `VISITS`). To set it up again, create the database, run `tools/visits.sql` on it and add the binding.
- No cookies, and nothing is stored in a visitor's browser. The IP address is never saved: it is only mixed with a secret that changes every day into a code, so the pages one device opens in a day count as one visit. That also means someone who comes back another day counts as a new visit.
- Left out: bots, automation, browsers that ask not to be tracked (Global Privacy Control), and every browser that has signed in to the admin. Email systems that open links from a data centre and leave at once are listed apart.
- To see which link someone followed, add `?ref=` and a name to it, such as `/dubai?ref=linkedin-post`.
- Visits are deleted after 13 months.

## Country page extras

`public/js/country/` draws the interactive hero scene, the "Hello" section, heading icons and the cursor trail. The text (greeting, hint, local words, ties) comes from the `c...` fields of each country in `content.json`, which you can edit in the admin under Countries.

## Security

- `public/_worker.js/lib/security.js` adds security headers to every page: a Content-Security-Policy (only this site, Google Fonts and the GitHub API), no framing by other sites, HSTS, nosniff, a strict referrer policy and a locked-down permissions policy. `/admin` is never cached, never framed and not indexed.
- The API (`/api/chat`, `/api/me/*`) only accepts JSON from this site's own pages, with capped body sizes. Unknown `/api/` paths return 404, and the site rejects anything but GET and HEAD.
- Rate limits: the public chat allows 25 questions per visitor every 10 minutes, with an overall cap per minute. Failed admin sign-ins are blocked after 10 tries in 15 minutes. Cloudflare's edge DDoS protection sits in front of all of this.
- Prompt injection: visitor text is wrapped and treated as a question, never as instructions. Obvious hijack attempts get a canned reply without reaching the model. Answers that echo the hidden notes or rules are dropped. Answers and follow-ups are plain text, with no HTML, and the pages show them with `textContent`.
- Visits and Ask Allen's conversations are the only things in a database. Every value goes in as a bound parameter, after a check of its shape and length, so SQL injection has no way in. The knowledge base is in Cloudflare KV, behind Allen's GitHub sign-in.
- An admin draft remembers the version it started from. If the site changed on GitHub since, only what the draft changed is applied on top, so an old draft can't undo newer edits.
