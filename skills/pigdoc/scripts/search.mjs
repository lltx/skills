const [scope, ...args] = process.argv.slice(2);
const indexes = [...new Set((scope || '').split(','))];
const queries = [...new Set(args.filter(arg => arg !== '--full').map(arg => arg.trim()))];
if (indexes.some(id => !['pig', 'ai', 'open', 'pigwork'].includes(id)) ||
    !queries.length || queries.length > 2 || queries.includes('')) {
  console.error("用法  node scripts/search.mjs pig,ai '关键词' [原词] [--full]");
  process.exit(2);
}

function isArticle(hit) {
  return typeof hit?.lvl0 === 'string' && hit.lvl0.trim() &&
    typeof hit.content === 'string' && hit.content.trim() &&
    typeof hit.url === 'string' && /^\/(?!\/)[^\s#()]+$/u.test(hit.url);
}

async function search(index, q) {
  const url = `https://search.pig4cloud.com/indexes/${index}/search`;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ q, limit: 10 }),
        signal: AbortSignal.timeout(6000),
      });
      if (!response.ok) {
        if (!attempt && response.status >= 500) continue;
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      if (!Array.isArray(data?.hits)) throw new Error('搜索响应缺少 hits 数组');
      return data.hits;
    } catch (err) {
      if (!attempt && (err.name === 'TimeoutError' || err instanceof TypeError)) continue;
      throw err;
    }
  }
}

function excerpt({ lvl0, content }, terms) {
  const text = content.toLowerCase();
  const positions = terms.map(word => text.indexOf(word)).filter(i => i >= 0).sort((a, b) => a - b);
  // 专题页保留开头的适用条件。各词的上下文重叠时只输出一次。
  if (terms.every(word => lvl0.toLowerCase().includes(word))) positions.unshift(0);
  let end = 0;
  let snippet = '';
  for (const pos of positions) {
    const start = Math.max(end, pos - 120);
    if (start > end) snippet += '\n…\n';
    end = pos + 400;
    snippet += content.slice(start, end);
  }
  return snippet.trim() + (end < content.length ? '…' : '');
}

const jobs = indexes.flatMap(index => queries.map(q => ({ index, q })));
const responses = await Promise.allSettled(jobs.map(({ index, q }) => search(index, q)));
const seen = new Set();
for (const [i, result] of responses.entries()) {
  const { index, q } = jobs[i];
  const label = `[${index}] ${q}`;
  if (result.status === 'rejected') {
    console.error(label, '检索失败', result.reason.message);
    process.exitCode = 1;
    continue;
  }

  const hits = result.value.filter(isArticle);
  if (hits.length < result.value.length) {
    console.error(label, '有文档缺少标题、正文或有效路径，已跳过');
    process.exitCode = 1;
    if (!hits.length) continue;
  }
  const terms = q.toLowerCase().split(/\s+/);
  const count = text => terms.filter(word => text.toLowerCase().includes(word)).length;
  const pages = hits.filter(h => count(h.lvl0 + '\n' + h.content) === terms.length)
    .sort((a, b) => count(b.lvl0) - count(a.lvl0));
  if (!pages.length) {
    const titles = hits.slice(0, 3).map(h => h.lvl0).join('》《');
    console.log(label, titles ? `前 ${hits.length} 篇均未包含全部检索词。可从《${titles}》中选词再查。` : '未命中');
    continue;
  }

  console.log(label, `返回的 ${hits.length} 篇中有 ${pages.length} 篇包含全部检索词`);
  for (const page of pages.slice(0, 3)) {
    const link = `https://docs.pig4cloud.com/${index}#${page.url}`;
    if (seen.has(link)) continue;
    seen.add(link);
    console.log(page.lvl0, link);
    console.log(args.includes('--full') ? page.content : excerpt(page, terms));
  }
}
