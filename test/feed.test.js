// 실행: node --test
const test = require('node:test');
const assert = require('node:assert');
const { parseBlog, parseVideos, forVercel } = require('../api/_feed.js');

const BLOG = `<rss><channel><title><![CDATA[블로그]]></title>
<item><title><![CDATA[먼저 쓴 글]]></title><link><![CDATA[https://blog.naver.com/learnium/100?fromRss=true]]></link>
<description><![CDATA[짧은 글]]></description><pubDate>Mon, 21 Dec 2026 09:00:00 +0900</pubDate></item>
<item><title><![CDATA["읽기" &amp; <b>쓰기</b>]]></title><link>https://blog.naver.com/learnium/200</link>
<description><![CDATA[<img src="http://blogthumb.pstatic.net/a.jpg?type=s3" /><script>x</script>본문 앞부분......]]></description>
<pubDate>Thu, 24 Dec 2026 09:00:00 +0900</pubDate></item>
<item><title>남의 주소</title><link>https://example.com/1</link><pubDate>Thu, 24 Dec 2026 10:00:00 +0900</pubDate></item>
</channel></rss>`;
const entry = (id, date) => `<entry><yt:videoId>${id}</yt:videoId><title>A &amp; B</title><published>${date}</published></entry>`;

test('블로그: 새 글부터, 꾸밈말을 지우고, 우리 블로그 글만', () => {
    const items = parseBlog(BLOG, 3);
    assert.deepEqual(items.map((i) => i.url), ['https://blog.naver.com/learnium/200', 'https://blog.naver.com/learnium/100']);
    assert.equal(items[0].title, '"읽기" & 쓰기');
    assert.equal(items[0].image, 'https://blogthumb.pstatic.net/a.jpg?type=s3');
    assert.match(items[0].text, /본문 앞부분…$/);
    assert.equal(items[1].text, '짧은 글');
});

test('영상: 새 영상부터 정한 수만큼', () => {
    const xml = entry('aaaaaaaaaaa', '2026-12-28T00:00:00+00:00') + entry('bbbbbbbbbbb', '2026-12-30T00:00:00+00:00') + entry('나쁜값', '2026-12-31T00:00:00+00:00');
    assert.deepEqual(parseVideos(xml, 1).map((i) => [i.id, i.title]), [['bbbbbbbbbbb', 'A & B']]);
});

test('첫 주소가 안 되면 다음 주소를 쓰고, 모두 안 되면 502', async (t) => {
    t.mock.method(console, 'error', () => {});
    const run = async (urls) => {
        const out = { headers: {} };
        const res = { setHeader: (k, v) => { out.headers[k] = v; }, status: (c) => { out.code = c; return res; }, json: (b) => { out.body = b; } };
        await forVercel({ urls, parse: parseVideos })({}, res);
        return out;
    };
    t.mock.method(globalThis, 'fetch', async (url) => (url === 'good'
        ? new Response(entry('aaaaaaaaaaa', '2026-12-28T00:00:00+00:00'))
        : new Response('', { status: 500 })));
    assert.equal((await run(['bad', 'good'])).body.items.length, 1);
    const failed = await run(['bad', 'bad']);
    assert.equal(failed.code, 502);
    assert.equal(failed.headers['Cache-Control'], 'no-store');
});
