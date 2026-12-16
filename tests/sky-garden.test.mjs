import {readFile,stat} from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';

const read = path => readFile(new URL('../'+path,import.meta.url),'utf8');
test('public and Studio pages share the shipped Sky Garden assets and palette', async () => {
  const theme = await read('assets/sky-garden.css');
  for (const token of ['#3b1d36','#ff7a2f','#fad75f','#f6e5c9','#67b8a5','v45_sky_garden.webp','fredoka_one.ttf','nunito-bold.woff2']) {
    assert.ok(theme.includes(token), 'Missing Sky Garden token or asset '+token);
  }
  for (const asset of ['v45_sky_garden.webp','bento_kitten.webp','avatar_calico.webp','crest.webp','fredoka_one.ttf','fredoka-OFL.txt','nunito-bold.woff2','nunito-OFL.txt']) {
    assert.ok((await stat(new URL('../assets/'+asset,import.meta.url))).size > 0, asset);
  }
  const garden = theme.match(/--garden:\s*url\("([^"]+)"\)/)[1];
  for (const path of ['assets/site.css','dashboard/dashboard.css']) {
    const css = await read(path);
    const stylesheet = new URL('../'+path,import.meta.url);
    const imported = css.match(/@import url\("([^"]+)"\)/)[1];
    assert.equal(new URL(imported,stylesheet).href, new URL('../assets/sky-garden.css',import.meta.url).href);
    assert.match(css,/var\(--garden\)/);
    assert.match(css,/var\(--display\)/);
    // Relative URLs in custom properties resolve from the stylesheet that uses them.
    assert.equal(new URL(garden,stylesheet).href, new URL('../assets/v45_sky_garden.webp',import.meta.url).href);
    assert.doesNotMatch(theme + css,/figma\.com\/api\/mcp\/asset/);
  }
});
test('site and Studio serve the game artwork locally, including all four mode illustrations', async () => {
  for (const page of ['index.html','dashboard/index.html']) {
    const html = await read(page);
    const pageUrl = new URL('../'+page,import.meta.url);
    assert.match(html,/class="crest"/);
    assert.match(html,/assets\/crest\.webp/);
    for (const [,src] of html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)) {
      const url = new URL(src,pageUrl);
      assert.equal(url.protocol,'file:');
      assert.ok((await stat(url)).size > 0, src);
    }
  }
  const home = await read('index.html');
  assert.equal((home.match(/<article class="world /g)||[]).length,4);
});
test('the puzzle jump and accessible board instructions point to existing controls', async () => {
  const html = await read('index.html');
  for (const [,target] of html.matchAll(/href="#([^"]+)"/g)) {
    assert.ok(html.includes('id="'+target+'"'), 'Broken anchor '+target);
  }
  for (const id of ['puzzle','puzzle-title','instructions','progress','board-number']) {
    assert.ok(html.includes('id="'+id+'"'), id);
  }
  assert.match(html,/aria-describedby="instructions"/);
  assert.match(html,/id="game-status"[^>]*role="status"/);
  assert.match(html,/href="dashboard\/"/);
  assert.match(await read('assets/site.css'),/prefers-reduced-motion:\s*reduce/);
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
