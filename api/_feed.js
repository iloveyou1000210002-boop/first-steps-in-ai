// 블로그와 유튜브의 공개 RSS를 읽어 화면에 쓸 값만 골라낸다. 키나 가입이 필요 없다.
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(text) {
    return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
        if (code[0] !== '#') return NAMED[code.toLowerCase()] ?? whole;
        const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
    });
}

function tag(xml, name) {
    const found = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`));
    if (!found) return '';
    const cdata = found[1].match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
    return cdata ? cdata[1] : decode(found[1]);
}

function plain(html) {
    return decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function shorten(text, max) {
    const clean = text.replace(/[.…\s]+$/, '');
    if (clean === text && text.length <= max) return text;
    return `${clean.slice(0, max).trim()}…`;
}

function isoDate(text) {
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function newestFirst(items) {
    return items.sort((a, b) => b.date.localeCompare(a.date));
}

function blogImage(html) {
    const src = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (!src) return '';
    try {
        const url = new URL(decode(src[1]));
        if (!url.hostname.endsWith('.pstatic.net')) return '';
        url.protocol = 'https:';
        return url.href;
    } catch {
        return '';
    }
}

function parseBlog(xml, count) {
    const items = (xml.match(/<item>[\s\S]*?<\/item>/g) || []).map((item) => {
        const body = tag(item, 'description');
        const id = tag(item, 'link').match(/blog\.naver\.com\/learnium\/(\d+)/);
        return {
            title: plain(tag(item, 'title')),
            url: id ? `https://blog.naver.com/learnium/${id[1]}` : '',
            date: isoDate(tag(item, 'pubDate')),
            image: blogImage(body),
            text: shorten(plain(body), 160),
        };
    });
    return newestFirst(items.filter((item) => item.title && item.url)).slice(0, count);
}

function parseVideos(xml, count) {
    const items = (xml.match(/<entry>[\s\S]*?<\/entry>/g) || []).map((entry) => ({
        id: (tag(entry, 'yt:videoId').match(/^[\w-]{11}$/) || [''])[0],
        title: plain(tag(entry, 'title')),
        date: isoDate(tag(entry, 'published')),
    }));
    return newestFirst(items.filter((item) => item.id && item.title)).slice(0, count);
}

async function read(url) {
    const answer = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
    return answer.text();
}

// 주소를 차례로 읽어 글이 나오는 첫 결과를 보낸다. 10분 동안은 저장해 둔 답을 쓴다.
// 모두 실패하면 502를 보내고, 화면은 미리 넣어 둔 내용을 그대로 보여 준다.
function handler(urls, parse, count) {
    return async (req, res) => {
        for (const url of urls) {
            try {
                const items = parse(await read(url), count);
                if (items.length) {
                    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=600, stale-while-revalidate=86400');
                    return res.status(200).json({ items });
                }
                console.error(`${url}: 읽었지만 글이 없음`);
            } catch (error) {
                console.error(`${url}: ${error.message}`);
            }
        }
        res.setHeader('Cache-Control', 'no-store');
        return res.status(502).json({ items: [] });
    };
}

module.exports = { parseBlog, parseVideos, handler };
