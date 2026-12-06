(function () {
  'use strict';

  const heroRoot = document.getElementById('homeHero');
  const railsRoot = document.getElementById('homeRails');
  if (!heroRoot || !railsRoot) return;

  const S = window.ComicsShared;
  const GENRES = [
    ['korean', 'catKorean'],
    ['japanese', 'catJapanese'],
    ['school', 'catSchool'],
    ['bl', 'catBl'],
    ['fantasy', 'catFantasy'],
    ['romance', 'catRomance'],
    ['action', 'catAction'],
    ['sci-fi', 'catSciFi'],
    ['comedy', 'catComedy'],
    ['slice', 'catSlice'],
  ];
  const PALETTES = [
    ['#4a1d2e', '#e11d48'],
    ['#1a2744', '#3b82f6'],
    ['#2a2114', '#d4a054'],
    ['#14261e', '#34d399'],
    ['#2a1840', '#a78bfa'],
    ['#3b1d14', '#f97316'],
    ['#1c2430', '#94a3b8'],
    ['#3a1520', '#fb7185'],
  ];

  let featuredId = '';

  function tt(key, fallback) {
    if (window.ComicsI18n && typeof window.ComicsI18n.t === 'function') {
      const val = window.ComicsI18n.t(key);
      if (val) return val;
    }
    if (S && typeof S.t === 'function') {
      const val = S.t(key, fallback);
      if (val && val !== key) return val;
    }
    return fallback != null ? fallback : key;
  }

  function esc(text) {
    if (S && S.escapeHtml) return S.escapeHtml(text);
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/"/g, '&quot;');
  }

  function palette(id) {
    let hash = 0;
    const raw = String(id || '');
    for (let i = 0; i < raw.length; i += 1) hash = (hash * 33 + raw.charCodeAt(i)) >>> 0;
    return PALETTES[hash % PALETTES.length];
  }

  function catalogOf(kind) {
    if (!S) return [];
    if (kind === 'novel') return S.NOVELS || [];
    if (kind === 'anime') return S.ANIMATIONS || [];
    return S.COMICS || [];
  }

  function findWork(kind, id) {
    return catalogOf(kind).find((item) => item.id === id) || null;
  }

  function titleOf(item) {
    if (!item) return '';
    return S && S.localizedTitle ? S.localizedTitle(item) : (item.title || '');
  }

  function epOf(item, kind) {
    if (!item || !S || !S.localizedEp) return (item && item.ep) || '';
    return S.localizedEp(item.ep, kind === 'novel' ? 'novel' : 'comic');
  }

  function epNumLabel(n, kind) {
    const num = Math.max(1, parseInt(n, 10) || 1);
    if (S && S.epLabel) return S.epLabel(num, kind === 'novel' ? 'novel' : 'comic');
    return kind === 'novel' ? `第${num}章` : `第${num}集`;
  }

  function kindLabel(kind) {
    if (kind === 'novel') return tt('homeKindNovel', '小说');
    if (kind === 'anime') return tt('homeKindAnime', '动画');
    return tt('homeKindComic', '漫画');
  }

  function detailHref(kind, id) {
    const safe = encodeURIComponent(id);
    if (kind === 'novel') return `novel-detail.html?id=${safe}`;
    if (kind === 'anime') return `anime-watch.html?id=${safe}`;
    return `comic.html?id=${safe}`;
  }

  function readHref(item) {
    const hist = historyRows().find((row) => row.kind === 'comic' && row.id === item.id);
    const ep = hist ? hist.ep : 1;
    if (S && S.historyHref) return S.historyHref('comic', item.id, ep);
    return `reader.html?id=${encodeURIComponent(item.id)}&ep=${ep}`;
  }

  function historyRows() {
    if (!S || !S.loadHistory) return [];
    return S.loadHistory();
  }

  function historyItems() {
    return historyRows().map((row) => {
      const item = findWork(row.kind, row.id);
      if (!item) return null;
      const ep = epNumLabel(row.ep, row.kind);
      const href = S.historyHref
        ? S.historyHref(row.kind, row.id, row.ep)
        : detailHref(row.kind, row.id);
      return { row, item, ep, href, list: catalogOf(row.kind) };
    }).filter(Boolean).slice(0, 8);
  }

  function picks() {
    const comics = catalogOf('comic');
    if (!S || !S.sortCatalogList) return comics.slice(0, 4);
    const featured = S.sortCatalogList(comics.filter((item) => item.featured), 'views');
    const rest = S.sortCatalogList(comics.filter((item) => !item.featured), 'views');
    const out = [];
    const seen = new Set();
    [...featured, ...rest].forEach((item) => {
      if (!item || seen.has(item.id)) return;
      seen.add(item.id);
      out.push(item);
    });
    return out.slice(0, 4);
  }

  function blurbOf(item) {
    if (item.id === 'bully' && S && S.pickLang) {
      return S.pickLang({
        zh: '校园里的恶霸与平凡少年，因一次意外结缘。在欢笑与误会中，两人逐渐走近。',
        en: 'A school bully and an ordinary boy are thrown together by accident, and grow close through laughs and mix-ups.',
        pt: 'Um valentão da escola e um garoto comum se cruzam por acaso e se aproximam entre risos e mal-entendidos.',
      });
    }
    const tags = (item.categories || []).slice(0, 2).map((key) => (S.catLabel ? S.catLabel(key) : key)).join(' / ');
    const ep = epOf(item, 'comic');
    const key = item.status === 'ended' ? 'detailsEndedTpl' : 'detailsUpdatingTpl';
    const tpl = tt(key, '');
    if (!tpl) return tags;
    return tpl.replace('{title}', titleOf(item)).replace('{ep}', ep).replace('{tags}', tags);
  }

  function plate(item, list, named) {
    const colors = palette(item.id);
    const src = S && S.coverOf ? S.coverOf(item, list) : '';
    const title = titleOf(item);
    const mark = title ? `<span class="home-plate-mark" aria-hidden="true">${esc(title.slice(0, 1))}</span>` : '';
    const heading = named
      ? `<span class="home-plate-title" aria-hidden="true">${esc(title)}</span>`
      : '';
    return `
      <div class="home-plate" style="--cover-a:${colors[0]};--cover-b:${colors[1]}">
        <img data-cover src="${esc(src)}" alt="">
        ${mark}
        ${heading}
      </div>
    `;
  }

  function badges(item) {
    const parts = [];
    if (item.isNew) parts.push('<span class="category-new-badge">NEW</span>');
    if (!item.free) parts.push('<span class="manga-vip-badge">VIP</span>');
    return parts.join('');
  }

  function hotMark(item) {
    return item.hot && S && S.badgeUpHtml ? S.badgeUpHtml() : '';
  }

  function card(item, href, list, extra) {
    extra = extra || {};
    const title = titleOf(item);
    const meta = extra.meta || epOf(item, extra.kind || 'comic');
    const rank = extra.rank
      ? `<span class="rank-num">${extra.rank}</span>`
      : '';
    return `
      <a href="${href}" class="comic-card">
        <div class="comic-thumb">
          ${plate(item, list, true)}
          ${rank}
          ${badges(item)}
        </div>
        <div class="comic-info">
          <div class="comic-title-row">
            <span class="comic-title">${esc(title)}</span>
            ${hotMark(item)}
          </div>
          <div class="comic-meta"><span class="ep">${esc(meta)}</span></div>
        </div>
      </a>
    `;
  }

  function emptyBox(message, actionHref, actionLabel, hint) {
    const action = actionHref
      ? `<a class="home-empty-go" href="${actionHref}">${esc(actionLabel || '')}</a>`
      : '';
    const hintHtml = hint ? `<p class="home-empty-hint">${esc(hint)}</p>` : '';
    return `<div class="home-empty"><p>${esc(message)}</p>${hintHtml}${action}</div>`;
  }

  function sectionHead(id, title, href, linkLabel) {
    const link = href
      ? `<a class="see-all" href="${href}">${esc(linkLabel || tt('homeSeeAll', '查看全部'))}</a>`
      : '';
    return `
      <h2 class="section-header">
        <span class="section-title" id="${id}">${esc(title)}</span>
        ${link}
      </h2>
    `;
  }

  function bindCovers(scope) {
    scope.querySelectorAll('img[data-cover]').forEach((img) => {
      const drop = () => img.remove();
      img.addEventListener('error', drop);
      if (img.complete && img.naturalWidth === 0) drop();
    });
  }

  function renderHero() {
    if (!S) {
      heroRoot.innerHTML = emptyBox(tt('homeLoadFail', '作品列表加载失败，请刷新页面。'), 'manga.html', tt('homeContinueGo', '去漫画看看'));
      return;
    }
    const list = picks();
    if (!list.length) {
      heroRoot.innerHTML = emptyBox(tt('homeEmptyWorks', '暂无作品'), 'manga.html', tt('homeContinueGo', '去漫画看看'));
      return;
    }
    if (!list.some((item) => item.id === featuredId)) featuredId = list[0].id;
    const item = list.find((entry) => entry.id === featuredId) || list[0];
    const comics = catalogOf('comic');
    const title = titleOf(item);
    const author = S.localizedPhrase ? S.localizedPhrase(item.author || '') : (item.author || '');
    const status = item.status === 'ended' ? tt('tabEnded', '已完结') : tt('tabUpdating', '连载中');
    const access = item.free ? tt('tabFree', '免费') : 'VIP';
    const hist = historyRows().find((row) => row.kind === 'comic' && row.id === item.id);
    const readText = hist
      ? tt('homeResume', '继续{ep}').replace('{ep}', epNumLabel(hist.ep, 'comic'))
      : tt('homeStart', '开始阅读');
    const tags = (item.categories || []).slice(0, 3).map((key) => {
      const label = S.catLabel ? S.catLabel(key) : key;
      return `<a class="home-tag" href="manga.html?category=${encodeURIComponent(key)}">#${esc(label)}</a>`;
    }).join('');
    const pickButtons = list.map((entry) => {
      const on = entry.id === item.id;
      return `
        <button type="button" class="home-pick${on ? ' is-active' : ''}" role="tab" data-home-pick="${esc(entry.id)}" aria-selected="${on}" aria-label="${esc(titleOf(entry))}">
          <span class="home-pick-cover">${plate(entry, comics, false)}</span>
          <span class="home-pick-name">${esc(titleOf(entry))}</span>
        </button>
      `;
    }).join('');

    heroRoot.innerHTML = `
      <article class="home-hero-card">
        <a class="home-hero-cover" href="${detailHref('comic', item.id)}" aria-label="${esc(title)}">
          ${plate(item, comics, true)}
          <span class="home-hero-status">${esc(status)}</span>
        </a>
        <div class="home-hero-copy">
          <p class="home-kicker">${esc(tt('homeFeatured', '本周主打'))}</p>
          <h1 class="home-hero-title">${esc(title)}</h1>
          <p class="home-hero-meta">${esc(author)} · ${esc(status)} · ${esc(access)} · ${esc(epOf(item, 'comic'))} · ${esc(item.views || '')} ${esc(tt('viewsTimes', '次观看'))}</p>
          <div class="home-tags">${tags}</div>
          <p class="home-hero-blurb">${esc(blurbOf(item))}</p>
          <div class="home-actions">
            <a class="home-btn home-btn-primary" href="${readHref(item)}">${esc(readText)}</a>
            <a class="home-btn home-btn-ghost" href="${detailHref('comic', item.id)}">${esc(tt('homeDetail', '作品详情'))}</a>
          </div>
          <div class="home-picks" role="tablist" aria-label="${esc(tt('homePick', '换一部主打'))}">
            ${pickButtons}
          </div>
        </div>
      </article>
    `;
    bindCovers(heroRoot);
  }

  function renderRails() {
    if (!S) {
      railsRoot.innerHTML = '';
      return;
    }
    const comics = catalogOf('comic');
    const popular = S.sortCatalogList ? S.sortCatalogList(comics, 'views').slice(0, 6) : comics.slice(0, 6);
    const fresh = S.sortCatalogList
      ? S.sortCatalogList(comics.filter((item) => item.isNew), 'latest').slice(0, 6)
      : comics.filter((item) => item.isNew).slice(0, 6);
    const continued = historyItems();

    const continueBody = continued.length
      ? `<div class="home-rail">${continued.map((entry) => card(
        entry.item,
        entry.href,
        entry.list,
        {
          kind: entry.row.kind,
          meta: `${kindLabel(entry.row.kind)} · ${tt('homeSeen', '看到{ep}').replace('{ep}', entry.ep)}`,
        }
      )).join('')}</div>`
      : emptyBox(
        tt('homeContinueEmpty', '还没有阅读记录'),
        'manga.html',
        tt('homeContinueGo', '去漫画看看'),
        tt('homeContinueHint', '打开一部作品，读到的进度会出现在这里。')
      );

    const genreLinks = [`<a class="home-genre" href="manga.html">${esc(tt('catAll', '全部'))}</a>`]
      .concat(GENRES.map(([key, labelKey]) => (
        `<a class="home-genre" href="manga.html?category=${encodeURIComponent(key)}">${esc(tt(labelKey, key))}</a>`
      ))).join('');

    const popularBody = popular.length
      ? `<div class="comic-grid-6">${popular.map((item, index) => card(item, detailHref('comic', item.id), comics, { rank: index + 1 })).join('')}</div>`
      : emptyBox(tt('emptyManga', '暂无漫画'), 'manga.html', tt('homeContinueGo', '去漫画看看'));

    const freshBody = fresh.length
      ? `<div class="comic-grid-6">${fresh.map((item) => card(item, detailHref('comic', item.id), comics)).join('')}</div>`
      : emptyBox(tt('homeEmptyNew', '暂无新作'), 'manga.html', tt('homeContinueGo', '去漫画看看'));

    railsRoot.innerHTML = `
      <section class="comic-section home-block" aria-labelledby="homeContinueTitle">
        ${sectionHead('homeContinueTitle', tt('homeContinue', '继续阅读'), 'bookshelf.html', tt('homeShelf', '我的书架'))}
        ${continueBody}
      </section>
      <section class="comic-section home-block" aria-labelledby="homeGenreTitle">
        ${sectionHead('homeGenreTitle', tt('homeGenres', '按类型找'), 'manga.html')}
        <div class="home-genres">${genreLinks}</div>
      </section>
      <section class="comic-section home-block" aria-labelledby="homePopularTitle">
        ${sectionHead('homePopularTitle', tt('homePopular', '人气漫画'), 'ranking.html?type=manga')}
        ${popularBody}
      </section>
      <section class="comic-section home-block" aria-labelledby="homeNewTitle">
        ${sectionHead('homeNewTitle', tt('homeNew', '新作上架'), 'manga.html')}
        ${freshBody}
      </section>
    `;
    bindCovers(railsRoot);
  }

  function render() {
    renderHero();
    renderRails();
  }

  heroRoot.addEventListener('click', (event) => {
    const pick = event.target.closest('[data-home-pick]');
    if (!pick || !heroRoot.contains(pick)) return;
    featuredId = pick.getAttribute('data-home-pick') || '';
    renderHero();
  });

  render();
  window.addEventListener('comicsn:langchange', render);
})();
