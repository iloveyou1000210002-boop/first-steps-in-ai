// 블로그 새 글과 청정브리핑 새 영상을 불러와 보여 준다.
// 불러오지 못하면 index.html에 적어 둔 내용이 그대로 남는다.
(() => {
    function make(name, className, text) {
        const node = document.createElement(name);
        if (className) node.className = className;
        if (text) node.textContent = text;
        return node;
    }

    function link(url, className) {
        const node = make('a', className);
        node.href = url;
        node.target = '_blank';
        node.rel = 'noopener noreferrer';
        return node;
    }

    function day(date) {
        const node = make('time', '', new Date(date).toLocaleDateString('ko-KR', {
            timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric',
        }));
        node.dateTime = date;
        return node;
    }

    function post(item) {
        const card = link(item.url, 'post');
        if (item.image) {
            const image = make('img');
            image.alt = '';
            image.loading = 'lazy';
            image.referrerPolicy = 'no-referrer';
            image.addEventListener('error', () => image.remove());
            image.src = item.image;
            card.append(image);
        }
        if (item.date) card.append(day(item.date));
        card.append(make('h3', '', item.title));
        if (item.text) card.append(make('p', '', item.text));
        card.append(make('span', 'post-more', '이어서 읽기'));
        return card;
    }

    function video(item) {
        const card = make('article', 'video');
        const play = make('button', 'video-play');
        play.type = 'button';
        play.setAttribute('aria-label', `${item.title} 재생`);
        const image = make('img');
        image.alt = '';
        image.loading = 'lazy';
        image.addEventListener('error', () => {
            image.src = `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`;
        }, { once: true });
        image.src = `https://i.ytimg.com/vi/${item.id}/maxresdefault.jpg`;
        play.append(image);
        play.addEventListener('click', () => {
            const frame = make('iframe', 'video-frame');
            frame.src = `https://www.youtube-nocookie.com/embed/${item.id}?autoplay=1`;
            frame.title = item.title;
            frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
            frame.referrerPolicy = 'strict-origin-when-cross-origin';
            play.replaceWith(frame);
            frame.focus();
        });
        const title = make('h3');
        const anchor = link(`https://www.youtube.com/watch?v=${item.id}`);
        anchor.textContent = item.title;
        title.append(anchor);
        card.append(play);
        if (item.date) card.append(day(item.date));
        card.append(title);
        return card;
    }

    async function fill(name, build) {
        const box = document.querySelector(`[data-feed="${name}"]`);
        try {
            const answer = await fetch(`/api/${name}`);
            if (!answer.ok) return;
            const { items } = await answer.json();
            if (items.length) box.replaceChildren(...items.map(build));
        } catch {
            // 적어 둔 내용을 그대로 둔다.
        }
    }

    fill('blog', post);
    fill('news', video);
})();
