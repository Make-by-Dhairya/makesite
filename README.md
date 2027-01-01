# MakeSite

Describe a website, let Gemini build it with your own API key, and publish it at `https://makesites.web.app/<name>`. Part of the Make family.

- `web/`: React + Vite + Tailwind, hosted on Firebase Hosting (site `makesites`, project `makebytechd`)
- `server/`: Express API on Render (`makesite-api`) that stores published sites in Firestore (`sites` collection)

## Set up once
1. `firebase hosting:sites:create makesites --project makebytechd`
2. On Render, create a Blueprint from this repo and set `FIREBASE_SERVICE_ACCOUNT` (key JSON for `makebytechd`; never commit it).
3. In Firebase > Authentication > Settings > Authorized domains, add `makesites.web.app`.
4. In the Make hub admin portal, set the `makesites` server address. The site looks it up from `maketools-api` in the background and falls back to `web/.env.production`.

## Deploy
The website deploys from GitHub Actions (`Deploy website`) once the repository secret `FIREBASE_SERVICE_ACCOUNT` is set; it also creates the Hosting site. The API deploys on Render on each push. By hand: `npm run install:all && npm run deploy:web`.

## Editing and files
Hand editing (`web/src/editor.js`) changes the source HTML; the sandbox only reports taps and drags. Attached files go from the browser to Gemini and are not stored. Pictures are saved in `sites/{slug}/assets`.

## Profile
`/profile` edits a MakeSite-only name, photo and description (`makesite_profiles`, server only), tests and saves the Gemini key on the device, and can delete the person's MakeSite data. It never deletes the shared sign-in account.

## Test
`npm test` and `npm --prefix web test`

## Safety notes
- Gemini keys stay in the maker's browser.
- Published pages run in a sandboxed iframe. Never add `allow-same-origin` (see `web/src/frame.js`).
- Take a site down by setting `hidden: true` on its `sites` document.
- Firestore rules are shared by all Make sites. `sites` must not be readable or writable by clients.
