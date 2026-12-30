const { handler, parseVideos } = require('./_feed.js');

// 앞의 주소는 쇼츠를 뺀 목록, 뒤는 앞의 것이 안 될 때 쓰는 채널 전체 목록이다.
module.exports = handler([
    'https://www.youtube.com/feeds/videos.xml?playlist_id=UULFCHQq173PwZ8KrTSMiS9SFg',
    'https://www.youtube.com/feeds/videos.xml?channel_id=UCCHQq173PwZ8KrTSMiS9SFg',
], parseVideos, 3);
