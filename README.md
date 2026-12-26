# My portfolio

Source for **https://heinhtetthu.pages.dev**.

Every push to `main` deploys the `public/` folder to Cloudflare Pages (see `.github/workflows/deploy.yml`). It's live about a minute later.

## Editing content

The easy way: open **https://heinhtetthu.pages.dev/admin/** and sign in with your GitHub token. You can add, edit, reorder and delete skills, jobs, education, certificates, apps, chat answers and more, preview your changes, then press **Save and publish**.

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

```
public/
  index.html        page layout
  content.json      all the editable text and lists
  boot.js           loads content.json, then the scripts below
  app.js            certificates, apps, flip cards
  skills.js         skills cloud and job matcher
  chat.js           "Can he do this?" chat
  career.js         career timeline and education
  style.css         styles
  resume.html/.pdf, cover-letter.html/.pdf
  img/              photos and app icons
  admin/            the admin portal
```

Preview locally: `cd public && python3 -m http.server 8080`, then open http://localhost:8080.

## AI chat (Gemini)

The "Can he do this?" chat asks Gemini through `public/_worker.js` (`/api/chat`). Gemini only gets the facts in `content.json` and `resume.html`, and is told not to make anything up. If Gemini is off or fails, the chat uses the written answers in `content.json`.

To switch it on:

1. Get a free API key at https://aistudio.google.com/apikey
2. In Cloudflare: **Workers & Pages > heinhtetthu > Settings > Variables and Secrets > Add**. Type **Secret**, name `GEMINI_API_KEY`, paste the key, then save.
3. Redeploy (push any change, or run the deploy workflow again).

Optional: add a plain variable `GEMINI_MODEL` to pick a different model (default `gemini-flash-latest`).

## Countries and themes

Each country in **Admin > Countries** gets its own link (for example `/singapore`), hero picture, colour theme, and resume and cover letter PDFs. Colour themes live in `public/theme.js`. The main site uses the 3D globe (`public/globe.js`).

## Ask Allen (private AI clone)

The admin portal has **Ask Allen** and **Knowledge base** sections. They call `/api/me/ask` and `/api/me/kb` in `public/_worker.js`.

- Only Allen can use them: the worker checks with GitHub that the admin token belongs to `heinhtetthu`. Anyone else gets 401, so visitors can't use the Gemini key.
- The knowledge base is private. It is stored in Cloudflare KV (namespace `allen-kb`, bound to the Pages project as `KB`), not in this public repo or on the site. The previous version is kept as `kb:prev`.
- Answers use the knowledge base plus the site facts from `content.json` and `resume.html`. "Teach your clone" adds a dated line under "Added from Ask Allen".

## Country page extras

`public/culture.js` draws the interactive hero scene, the "Hello" section, heading icons and the cursor trail. The text (greeting, hint, local words, ties, dishes) comes from the `c...` fields of each country in `content.json`, which you can edit in the admin under Countries.

## Security

- `public/_worker.js` adds security headers to every page: a Content-Security-Policy (only this site, Google Fonts and the GitHub API), no framing by other sites, HSTS, nosniff, a strict referrer policy and a locked-down permissions policy. `/admin` is never cached, never framed and not indexed.
- The API (`/api/chat`, `/api/me/*`) only accepts JSON from this site's own pages, with capped body sizes. Unknown `/api/` paths return 404, and the site rejects anything but GET and HEAD.
- Rate limits: the public chat allows 25 questions per visitor every 10 minutes, with an overall cap per minute. Failed admin sign-ins are blocked after 10 tries in 15 minutes. Cloudflare's edge DDoS protection sits in front of all of this.
- Prompt injection: visitor text is wrapped and treated as a question, never as instructions. Obvious hijack attempts get a canned reply without reaching the model. Answers that echo the hidden notes or rules are dropped. Answers and follow-ups are plain text, with no HTML, and the pages show them with `textContent`.
- There is no database, so SQL injection doesn't apply. The knowledge base is in Cloudflare KV, behind Allen's GitHub sign-in.
- The admin only offers to restore an unsaved draft if the site hasn't changed on GitHub since, so an old draft can't undo newer edits.
