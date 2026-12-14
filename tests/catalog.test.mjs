import test from 'node:test';
import assert from 'node:assert/strict';
import { getChannelVideos } from '../src/data/videos.js';

test('video catalogue uses the server and keeps local covers and tags', async t => {
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url,'https://europe-west1-sipario-aperto-online.cloudfunctions.net/youtubeCatalog');
    return Response.json({videos:[{
      id:'sample',title:'Amleto',description:'Shakespeare',thumbnail:'https://example.org/thumbnail.jpg',
    }]});
  });
  const [video] = await getChannelVideos();
  assert.equal(video.cover,'covers/amleto.jpg');
  assert.deepEqual(video.tags,['tragedia']);
});
