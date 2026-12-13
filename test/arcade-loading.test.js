const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

test('arcade only hands complete sprites to the canvas cache and retries failed requests', () => {
  const requests = [];
  let now = 0;
  class Image {
    set src(url) { this.url = url; requests.push(this); }
  }
  const window = {};
  const document = {
    getElementById: () => ({ getContext: () => ({}) }),
    fonts: { load: async () => {} },
  };
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/arcade-drawing.js'), 'utf8'),
    { window, document, Image, performance: { now: () => now } });
  const { load } = window.ArcadeDraw;
  assert.equal(load('foes'), null);
  const first = requests[0];
  Object.assign(first, { naturalWidth: 1254, naturalHeight: 1254, complete: false });
  assert.equal(load('/assets/story/ink/foes.webp'), null);
  first.complete = true;
  assert.equal(load('foes'), first);
  assert.equal(requests.length, 1);

  assert.equal(load('king'), null);
  requests[1].onerror();
  now = 999;
  assert.equal(load('king'), null);
  assert.equal(requests.length, 2);
  now = 1000;
  assert.equal(load('king'), null);
  assert.equal(requests[2].url, requests[1].url);
  Object.assign(requests[2], { naturalWidth: 1448, naturalHeight: 1448, complete: true });
  assert.equal(load('king'), requests[2]);
});
