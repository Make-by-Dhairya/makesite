// MakeSite API: stores and serves published websites. Gemini is called by the maker's browser, so no API key ever reaches this server.
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import admin from 'firebase-admin';
import { assetIds, joinAssets } from './assets.js';
import { cleanProfile } from './profile.js';
import { cleanSite, validSlug } from './site.js';

let sa;
try { sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT); sa.private_key = sa.private_key?.replace(/\\n/g, '\n'); }
catch (e) { console.error('FIREBASE_SERVICE_ACCOUNT is missing or is not valid JSON:', e.message); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore(), sites = db.collection('sites');
const MAX_SITES = 20;

const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (res, code, error) => res.status(code).json({ error });
const limit = (windowMs, max) => rateLimit({ windowMs, limit: max, message: { error: 'Too many requests. Please try again later.' } });

const app = express();
app.set('trust proxy', 1);
app.use(cors());   // auth uses Bearer tokens, not cookies
app.use(express.json({ limit: '5mb' }));
app.use(wrap(async (req, _res, next) => {
  const h = req.get('authorization') || '';
  if (h.startsWith('Bearer ')) { try { req.uid = (await admin.auth().verifyIdToken(h.slice(7))).uid; } catch {} }
  next();
}));
const signedIn = (req, res, next) => req.uid ? next() : fail(res, 401, 'Sign in first.');

async function owned(req, res) {
  const ref = sites.doc(req.params.slug), s = validSlug(req.params.slug) && await ref.get();
  if (!s || !s.exists) { fail(res, 404, 'Not found'); return null; }
  if (s.data().ownerUid !== req.uid) { fail(res, 403, 'This website belongs to someone else.'); return null; }
  return { ref, data: s.data() };
}

/** Save the pictures of a site, then drop the ones it no longer uses. */
async function saveAssets(ref, assets) {
  const col = ref.collection('assets');
  for (const [id, data] of assets) await col.doc(id).set({ data });
}
async function dropUnused(ref, assets) {
  for (const d of await ref.collection('assets').listDocuments()) if (!assets.has(d.id)) await d.delete();
}
async function fullHtml(ref, html) {
  const ids = assetIds(html);
  if (!ids.length) return html;
  const docs = await db.getAll(...ids.map(id => ref.collection('assets').doc(id)));
  return joinAssets(html, new Map(docs.filter(d => d.exists).map(d => [d.id, d.data().data])));
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/check-slug/:slug', wrap(async (req, res) => {
  const s = req.params.slug;
  res.json({ available: validSlug(s) && !(await sites.doc(s).get()).exists });
}));

app.post('/api/sites', limit(3600_000, 30), signedIn, wrap(async (req, res) => {
  const site = cleanSite(req.body); if (site.error) return fail(res, 400, site.error);
  const slug = req.body.slug;
  if (!validSlug(slug)) return fail(res, 400, 'That link is not allowed. Use 3 to 40 small letters, numbers or dashes.');
  if ((await sites.where('ownerUid', '==', req.uid).count().get()).data().count >= MAX_SITES) return fail(res, 400, `You can publish up to ${MAX_SITES} websites. Delete one first.`);
  const { assets, ...data } = site, ref = sites.doc(slug);
  try { await ref.create({ ...data, ownerUid: req.uid, createdAt: Date.now(), updatedAt: Date.now(), reports: 0 }); }
  catch (e) {
    if (e.code !== 6) throw e;
    // Tell the owner it is their own website, so the page can offer to update it instead.
    if ((await ref.get()).data()?.ownerUid === req.uid) return res.status(409).json({ error: 'You already have a website at this link.', mine: true });
    return fail(res, 409, 'That link is already taken. Try another.');
  }
  try { await saveAssets(ref, assets); } catch (e) { await db.recursiveDelete(ref).catch(() => {}); throw e; }
  res.status(201).json({ slug });
}));

// Public. Set hidden: true on a document in the Firebase console to take a website down.
app.get('/api/sites/:slug', wrap(async (req, res) => {
  const s = validSlug(req.params.slug) && await sites.doc(req.params.slug).get();
  if (!s || !s.exists || s.data().hidden) return fail(res, 404, 'There is no website at this link.');
  res.json({ title: s.data().title, html: await fullHtml(s.ref, s.data().html) });
}));
app.get('/api/sites/:slug/manage', signedIn, wrap(async (req, res) => {
  const o = await owned(req, res); if (!o) return;
  const { title, prompt, html } = o.data; res.json({ slug: req.params.slug, title, prompt, html: await fullHtml(o.ref, html) });
}));
app.put('/api/sites/:slug', limit(3600_000, 120), signedIn, wrap(async (req, res) => {
  const o = await owned(req, res); if (!o) return;
  const site = cleanSite(req.body); if (site.error) return fail(res, 400, site.error);
  const { assets, ...data } = site;
  await saveAssets(o.ref, assets); await o.ref.update({ ...data, updatedAt: Date.now() }); await dropUnused(o.ref, assets);
  res.json({ slug: req.params.slug });
}));
app.delete('/api/sites/:slug', signedIn, wrap(async (req, res) => {
  const o = await owned(req, res); if (!o) return;
  await db.recursiveDelete(o.ref); res.json({ ok: true });
}));
app.get('/api/my/sites', signedIn, wrap(async (req, res) => {
  const snap = await sites.where('ownerUid', '==', req.uid).select('title', 'updatedAt', 'hidden').get();
  res.json({ sites: snap.docs.map(d => ({ slug: d.id, ...d.data() })).sort((a, b) => b.updatedAt - a.updatedAt) });
}));
app.post('/api/sites/:slug/report', limit(3600_000, 5), wrap(async (req, res) => {
  if (validSlug(req.params.slug)) await sites.doc(req.params.slug).update({ reports: admin.firestore.FieldValue.increment(1) }).catch(() => {});
  res.json({ ok: true });
}));

// ───── profile (kept for MakeSite only; the sign-in account itself is shared with other Make sites) ─────
const profiles = db.collection('makesite_profiles');
app.get('/api/me', signedIn, wrap(async (req, res) => res.json({ profile: (await profiles.doc(req.uid).get()).data() || null, maxSites: MAX_SITES })));
app.put('/api/me', limit(3600_000, 60), signedIn, wrap(async (req, res) => {
  const p = cleanProfile(req.body); if (p.error) return fail(res, 400, p.error);
  await profiles.doc(req.uid).set({ ...p, updatedAt: Date.now() }); res.json({ profile: p });
}));
/** Removes the person's websites and MakeSite profile. */
app.delete('/api/me', limit(3600_000, 5), signedIn, wrap(async (req, res) => {
  const snap = await sites.where('ownerUid', '==', req.uid).get();
  for (const d of snap.docs) await db.recursiveDelete(d.ref);
  await profiles.doc(req.uid).delete(); res.json({ deleted: snap.docs.length });
}));

app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') return fail(res, 413, 'This website is too large to publish.');
  if (err.type === 'entity.parse.failed') return fail(res, 400, 'Bad request.');
  console.error(err); fail(res, 500, 'Server error. Please try again.');
});
app.listen(process.env.PORT || 8787, () => console.log('MakeSite API ready'));
