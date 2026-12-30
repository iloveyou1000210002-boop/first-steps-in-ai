const { handler, parseBlog } = require('./_feed.js');

module.exports = handler(['https://rss.blog.naver.com/learnium.xml'], parseBlog, 3);
