import feed from '../../api/_feed.js';

export default feed.forNetlify(feed.blog);
export const config = { path: '/api/blog' };
