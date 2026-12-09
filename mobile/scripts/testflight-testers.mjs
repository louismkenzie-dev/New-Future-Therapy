// Puts Laura and Esther into an external TestFlight group through the
// App Store Connect API, and submits a build for Beta App Review.
//
//   node scripts/testflight-testers.mjs check   read-only report, changes nothing
//   node scripts/testflight-testers.mjs apply   makes the changes below
//
// Runs on Expo Workflows (.eas/workflows/testflight-*.yml at the repo root). Secrets come from
// Expo environment variables (production environment), never from this file:
//   ASC_KEY_ID, ASC_ISSUER_ID   App Store Connect API key (App Manager role)
//   ASC_PRIVATE_KEY             the .p8 file (file-type variable) or its text
//   REVIEW_DEMO_PASSWORD        password of the reviewer test account
//   REVIEW_CONTACT_PHONE        phone number Apple's reviewer can call
import crypto from 'node:crypto';
import fs from 'node:fs';

const CONFIG = {
  appId: '6843089425', // uk.co.newfuturetherapy.app
  buildNumber: process.env.TESTFLIGHT_BUILD_NUMBER || '17',
  groupName: 'Therapists',
  testers: [
    { firstName: 'Laura', lastName: '', email: 'Laurawest2103@gmail.com' },
    { firstName: 'Esther', lastName: '', email: 'esther@newfuturetherapy.co.uk' },
  ],
  locale: 'en-GB',
  betaDescription:
    'New Future Therapy is the companion app for the Growing Together couples programme: ' +
    'lessons, reflections, shared questions and calming exercises for partners working through the programme together.',
  feedbackEmail: process.env.BETA_FEEDBACK_EMAIL || 'hello@nullshift.co.uk',
  whatToTest:
    'Please sign in, work through a lesson, try Be curious and Together, and tell us anything that feels confusing, slow or broken.',
  review: {
    demoAccountName: 'apptest@newfuturetherapy.co.uk',
    contactFirstName: process.env.REVIEW_CONTACT_FIRST_NAME || '',
    contactLastName: process.env.REVIEW_CONTACT_LAST_NAME || '',
    contactEmail: process.env.REVIEW_CONTACT_EMAIL || '',
    notes:
      'Sign-in only app for members of the Growing Together programme. Use the demo account above; it has full access. ' +
      'There are no purchases in the app.',
  },
};

const mode = process.argv[2];
if (mode !== 'check' && mode !== 'apply') {
  console.error('Usage: node scripts/testflight-testers.mjs check|apply');
  process.exit(2);
}
const APPLY = mode === 'apply';

function need(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing Expo environment variable ${name}`);
  return v;
}

function privateKey() {
  const raw = need('ASC_PRIVATE_KEY');
  if (raw.includes('BEGIN PRIVATE KEY')) return raw.replace(/\\n/g, '\n');
  if (fs.existsSync(raw)) return fs.readFileSync(raw, 'utf8');
  throw new Error('ASC_PRIVATE_KEY is neither the .p8 text nor a path to it');
}

function token() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'ES256', kid: need('ASC_KEY_ID'), typ: 'JWT' });
  const body = b64({ iss: need('ASC_ISSUER_ID'), iat: now, exp: now + 15 * 60, aud: 'appstoreconnect-v1' });
  const sig = crypto
    .sign('sha256', Buffer.from(`${head}.${body}`), { key: privateKey(), dsaEncoding: 'ieee-p1363' })
    .toString('base64url');
  return `${head}.${body}.${sig}`;
}

let JWT;
async function asc(method, path, body) {
  JWT ??= token();
  const res = await fetch(`https://api.appstoreconnect.apple.com${path}`, {
    method,
    headers: { Authorization: `Bearer ${JWT}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) {
    const detail = (json.errors || []).map((e) => `${e.title}: ${e.detail}`).join('; ');
    throw new Error(`${method} ${path} -> ${res.status} ${detail || text}`);
  }
  return json;
}

const log = (...a) => console.log(...a);
const todo = (what) => log(`${APPLY ? 'DOING' : 'WOULD DO'}: ${what}`);

async function main() {
  const app = await asc('GET', `/v1/apps/${CONFIG.appId}`);
  log(`App: ${app.data.attributes.name} (${app.data.attributes.bundleId})`);

  // Build
  const builds = await asc(
    'GET',
    `/v1/builds?filter[app]=${CONFIG.appId}&filter[version]=${CONFIG.buildNumber}&include=buildBetaDetail&limit=5`,
  );
  const build = builds.data[0];
  if (!build) throw new Error(`Build ${CONFIG.buildNumber} not found in App Store Connect`);
  const detail = (builds.included || []).find((i) => i.type === 'buildBetaDetails');
  log(
    `Build ${CONFIG.buildNumber}: processing=${build.attributes.processingState}, expired=${build.attributes.expired}, ` +
      `external=${detail?.attributes.externalBuildState}, internal=${detail?.attributes.internalBuildState}`,
  );

  // Groups
  const groups = await asc('GET', `/v1/apps/${CONFIG.appId}/betaGroups?limit=50`);
  for (const g of groups.data)
    log(`Group: "${g.attributes.name}" ${g.attributes.isInternalGroup ? 'internal' : 'external'}`);
  let group = groups.data.find((g) => g.attributes.name === CONFIG.groupName && !g.attributes.isInternalGroup);
  if (!group) {
    todo(`create external group "${CONFIG.groupName}"`);
    if (APPLY)
      group = (
        await asc('POST', '/v1/betaGroups', {
          data: {
            type: 'betaGroups',
            attributes: { name: CONFIG.groupName, publicLinkEnabled: false, feedbackEnabled: true },
            relationships: { app: { data: { type: 'apps', id: CONFIG.appId } } },
          },
        })
      ).data;
  }

  // Test information: beta description + feedback email
  const locs = await asc('GET', `/v1/apps/${CONFIG.appId}/betaAppLocalizations`);
  for (const l of locs.data)
    log(`Test info (${l.attributes.locale}): description=${l.attributes.description ? 'set' : 'EMPTY'}, feedbackEmail=${l.attributes.feedbackEmail || 'EMPTY'}`);
  const loc = locs.data[0];
  const locAttrs = {};
  if (!loc?.attributes.description) locAttrs.description = CONFIG.betaDescription;
  if (!loc?.attributes.feedbackEmail) {
    if (CONFIG.feedbackEmail) locAttrs.feedbackEmail = CONFIG.feedbackEmail;
    else if (APPLY) throw new Error('Set BETA_FEEDBACK_EMAIL: test info has no feedback email');
    else log('MISSING: BETA_FEEDBACK_EMAIL (test info has no feedback email)');
  }
  if (Object.keys(locAttrs).length) {
    todo(`fill test information: ${Object.keys(locAttrs).join(', ')}`);
    if (APPLY) {
      if (loc)
        await asc('PATCH', `/v1/betaAppLocalizations/${loc.id}`, {
          data: { type: 'betaAppLocalizations', id: loc.id, attributes: locAttrs },
        });
      else
        await asc('POST', '/v1/betaAppLocalizations', {
          data: {
            type: 'betaAppLocalizations',
            attributes: { locale: CONFIG.locale, ...locAttrs },
            relationships: { app: { data: { type: 'apps', id: CONFIG.appId } } },
          },
        });
    }
  }

  // Beta App Review details (sign-in for Apple's reviewer)
  const rd = (await asc('GET', `/v1/apps/${CONFIG.appId}/betaAppReviewDetail`)).data;
  const ra = rd.attributes;
  log(
    `Review details: contact=${ra.contactFirstName || 'EMPTY'} ${ra.contactLastName || ''} <${ra.contactEmail || 'EMPTY'}>, ` +
      `phone=${ra.contactPhone ? 'set' : 'EMPTY'}, demoAccount=${ra.demoAccountName || 'EMPTY'}, demoRequired=${ra.demoAccountRequired}`,
  );
  const want = {
    contactFirstName: CONFIG.review.contactFirstName,
    contactLastName: CONFIG.review.contactLastName,
    contactEmail: CONFIG.review.contactEmail,
    contactPhone: process.env.REVIEW_CONTACT_PHONE || '',
    demoAccountName: CONFIG.review.demoAccountName,
    demoAccountPassword: process.env.REVIEW_DEMO_PASSWORD || '',
    notes: CONFIG.review.notes,
  };
  const rdAttrs = {};
  for (const [k, v] of Object.entries(want)) if (!ra[k] && v) rdAttrs[k] = v;
  if (!ra.demoAccountRequired) rdAttrs.demoAccountRequired = true;
  const missing = ['contactFirstName', 'contactLastName', 'contactEmail', 'contactPhone', 'demoAccountName'].filter(
    (k) => !ra[k] && !want[k],
  );
  if (!ra.demoAccountPassword && !want.demoAccountPassword) missing.push('demoAccountPassword');
  if (missing.length) log(`Review details still missing: ${missing.join(', ')} (set the matching Expo variables)`);
  if (Object.keys(rdAttrs).length) {
    todo(`fill review details: ${Object.keys(rdAttrs).filter((k) => k !== 'demoAccountPassword').join(', ')}${rdAttrs.demoAccountPassword ? ', demoAccountPassword' : ''}`);
    if (APPLY)
      await asc('PATCH', `/v1/betaAppReviewDetails/${rd.id}`, {
        data: { type: 'betaAppReviewDetails', id: rd.id, attributes: rdAttrs },
      });
  }
  if (APPLY && missing.length) throw new Error('Stopping before review: review details incomplete');

  // What to test, on the build
  const bl = await asc('GET', `/v1/builds/${build.id}/betaBuildLocalizations`);
  if (!bl.data.some((l) => l.attributes.whatsNew)) {
    todo('set "What to Test" on the build');
    if (APPLY) {
      const existing = bl.data[0];
      if (existing)
        await asc('PATCH', `/v1/betaBuildLocalizations/${existing.id}`, {
          data: { type: 'betaBuildLocalizations', id: existing.id, attributes: { whatsNew: CONFIG.whatToTest } },
        });
      else
        await asc('POST', '/v1/betaBuildLocalizations', {
          data: {
            type: 'betaBuildLocalizations',
            attributes: { locale: CONFIG.locale, whatsNew: CONFIG.whatToTest },
            relationships: { build: { data: { type: 'builds', id: build.id } } },
          },
        });
    }
  }

  // Build in group
  if (group) {
    const gb = await asc('GET', `/v1/betaGroups/${group.id}/builds?limit=50`);
    if (!gb.data.some((b) => b.id === build.id)) {
      todo(`add build ${CONFIG.buildNumber} to "${CONFIG.groupName}"`);
      if (APPLY)
        await asc('POST', `/v1/betaGroups/${group.id}/relationships/builds`, {
          data: [{ type: 'builds', id: build.id }],
        });
    } else log(`Build ${CONFIG.buildNumber} already in "${CONFIG.groupName}"`);

    const gt = await asc('GET', `/v1/betaGroups/${group.id}/betaTesters?limit=200`);
    for (const t of CONFIG.testers) {
      const has = gt.data.find((x) => (x.attributes.email || '').toLowerCase() === t.email.toLowerCase());
      if (has) {
        log(`Tester ${t.firstName} already in group (state ${has.attributes.state})`);
        continue;
      }
      todo(`add tester ${t.firstName} <${t.email}>`);
      if (APPLY)
        await asc('POST', '/v1/betaTesters', {
          data: {
            type: 'betaTesters',
            attributes: { email: t.email, firstName: t.firstName, lastName: t.lastName },
            relationships: { betaGroups: { data: [{ type: 'betaGroups', id: group.id }] } },
          },
        });
    }
  } else {
    for (const t of CONFIG.testers) todo(`add tester ${t.firstName} <${t.email}>`);
    todo(`add build ${CONFIG.buildNumber} to "${CONFIG.groupName}"`);
  }

  // Beta App Review
  const ext = detail?.attributes.externalBuildState;
  if (['WAITING_FOR_BETA_REVIEW', 'IN_BETA_REVIEW', 'BETA_APPROVED', 'IN_BETA_TESTING'].includes(ext)) {
    log(`Beta App Review: already ${ext}`);
  } else {
    todo(`submit build ${CONFIG.buildNumber} for Beta App Review`);
    if (APPLY)
      await asc('POST', '/v1/betaAppReviewSubmissions', {
        data: { type: 'betaAppReviewSubmissions', relationships: { build: { data: { type: 'builds', id: build.id } } } },
      });
  }
  log(APPLY ? 'Done.' : 'Check finished. Nothing was changed.');
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
