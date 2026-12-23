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

Add two repository secrets under **Settings > Secrets and variables > Actions**:

| Name | Value |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | A Cloudflare API token with **Account > Cloudflare Pages > Edit** |
| `CLOUDFLARE_ACCOUNT_ID` | Your Cloudflare account ID (Workers & Pages overview, right side) |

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
