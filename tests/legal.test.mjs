import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read = file => readFile(new URL('../'+file, import.meta.url),'utf8');

test('app privacy notice covers live data processors, ads, and cloud services', async () => {
  const privacy = await read('privacy.html');
  for (const expected of ['com.purrcels','Google AdMob','Firebase Analytics','Firebase Crashlytics','Firebase Authentication','Firebase Cloud Messaging','Google Play Billing','Google Play Integrity','Firebase App Check','PostgreSQL','purchase-token hashes','leaderboard','public rankings']) {
    assert.ok(privacy.includes(expected), 'Missing disclosure: '+expected);
  }
  assert.doesNotMatch(privacy,/neither[^<]*mobile app embeds third-party ads|stored only locally[^<]*not sent to external servers|Google Play Games Saved Games \/ Cloud Sync/i);
});

test('public account deletion pathway and support contact are prominent and consistent', async () => {
  const privacy = await read('privacy.html');
  const terms = await read('terms.html');
  assert.match(privacy,/href="#account-deletion">request account deletion/);
  assert.match(privacy,/id="account-deletion"/);
  assert.match(privacy,/mailto:dev\.labs036@gmail\.com\?subject=Purrcels%20account%20deletion%20request/);
  assert.match(privacy,/support-assisted request, not instant automated deletion/);
  assert.match(privacy,/does <strong>not<\/strong> by itself delete records from our game server/);
  assert.match(terms,/href="privacy\.html#account-deletion"/);
  for (const page of [privacy,terms]) {
    assert.match(page,/href="mailto:dev\.labs036@gmail\.com">dev\.labs036@gmail\.com<\/a>/);
    assert.doesNotMatch(page,/info@purrcels\.com/);
    assert.match(page,/November 29, 2026/);
  }
});

test('terms protect purchase rights, explain verified rewards, and link to privacy', async () => {
  const terms = await read('terms.html');
  for (const expected of ['Google Play Billing','server wallet','Cozy Cat Pack','refunded, revoked or charged back','Google Play\'s refund help','statutory purchase or consumer remedies','privacy.html#account-deletion','server-verified rules']) {
    assert.ok(terms.includes(expected), 'Missing term: '+expected);
  }
  assert.doesNotMatch(terms,/all purchases are final|no refunds under any circumstances/i);
});
