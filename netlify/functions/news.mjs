import feed from '../../api/_feed.js';

export default feed.forNetlify(feed.news);
export const config = { path: '/api/news' };
