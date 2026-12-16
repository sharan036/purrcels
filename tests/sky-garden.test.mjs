import {readFile,stat} from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';

const read = path => readFile(new URL('../'+path,import.meta.url),'utf8');
test('public and Studio pages share the shipped Sky Garden assets and palette', async () => {
  for (const asset of ['v45_sky_garden.webp','bento_kitten.webp','avatar_calico.webp','fredoka_one.ttf','fredoka-OFL.txt']) {
    assert.ok((await stat(new URL('../assets/'+asset,import.meta.url))).size > 0);
  }
  for (const path of ['assets/site.css','dashboard/dashboard.css']) {
    const css=await read(path);
    for (const token of ['#3b1d36','#ff7a2f','#fad75f','#f6e5c9','#67b8a5','v45_sky_garden.webp','fredoka_one.ttf']) assert.ok(css.includes(token), path+' missing '+token);
    assert.doesNotMatch(css,/figma\.com\/api\/mcp\/asset/);
  }
});
test('public landing retains playable demo, store link and rules without player data', async () => {
  const html=await read('index.html');
  for (const id of ['board','cat-tool','mark-tool','hint','reset','next','game-status','how-to','worlds']) assert.ok(html.includes('id="'+id+'"'));
  assert.match(html,/play\.google\.com\/store\/apps\/details\?id=com\.purrcels/);
  assert.match(html,/assets\/puzzle\.js/);
  assert.match(html,/This web demo does not save your board/);
});
test('Studio theme preserves login gate and existing operator navigation', async () => {
  const html=await read('dashboard/index.html');
  assert.match(html,/id="studio-shell" hidden/);
  assert.match(html,/id="login-form"/);
  assert.match(html,/connect-src https:\/\/purrcels-api\.devinnovations\.co\.in/);
  assert.match(html,/noindex,nofollow/);
  for (const view of ['overview','results','reviews','players','notifications','moderation','sources']) assert.ok(html.includes('data-view="'+view+'"'));
});
