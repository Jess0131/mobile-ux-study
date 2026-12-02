(function () {
  'use strict';
  const D = DATA;
  const VARIANT = window.__VARIANT__;
  const Q_INDEX = { a: 3, c: 2 }[VARIANT];
  const CATS = D.CATEGORIES;
  const catById = (id) => CATS.find((c) => c.id === id);
  const REQUIRED = CATS.filter((c) => c.required);
  const OPTIONAL = CATS.filter((c) => !c.required);
  const VISIBLE_OPTIONS = 12, INITIAL_CARDS = 5, UPDATE_MS = 600;
  const REQ = { title: 'Session requirements', desc: 'We only show counsellors who speak at least one language you select.', cats: ['language'] };
  const PREF = { title: 'What matters to you', desc: "These preferences help us prioritize counsellors. You may still see someone who doesn't match every selection.",
    groups: [{ title: 'Your sessions', cats: ['format', 'availability'] }, { title: 'Areas of support', cats: ['specialty', 'diagnosis'] },
      { title: 'Approach to care', cats: ['approach'] }, { title: 'About your counsellor', cats: ['gender', 'race', 'lived', 'religion', 'designation'] }] };
  const PREF_ORDER = PREF.groups.flatMap((g) => g.cats);
  const PROMPTS = { availability: 'Times that usually work for you', specialty: "Concerns you'd like support with", diagnosis: "A diagnosis you'd like them to have experience with",
    approach: 'A way of working you prefer', gender: "If you'd prefer a counsellor of a particular gender identity", race: "If you'd prefer a counsellor of a particular racial or ethnic background",
    lived: 'If shared lived experience matters to you', religion: 'If faith or spirituality matters to you', designation: "If you'd prefer a particular professional designation" };
  const T = { none: 'No changes yet.', changed: 'Changes not applied yet.' };

  const clone = (s) => JSON.parse(JSON.stringify(s));
  const sameList = (a, b) => a.length === b.length && a.every((v) => b.includes(v));
  const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const byId = (id) => D.COUNSELLORS.find((c) => c.id === id);

  const ui = { view: 'directory', applied: clone(D.INITIAL_STATE), draft: null, sort: 'best', open: false, updating: false, accOpen: null,
    query: {}, more: {}, sumOpen: false, favs: [], visible: INITIAL_CARDS, profileId: null, matchId: null, dirScroll: 0, confirmFrom: null, returnFocus: null };

  /* ---- icons ---- */
  const svg = (p, cls, extra) => '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + (extra || '') + '</svg>';
  const IC = {
    back: svg('<path d="M19 12H5M12 19l-7-7 7-7"/>'), heart: svg('<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1l1.7 1.7L12 21.5l7.1-7.1 1.7-1.7a5 5 0 0 0 0-7.1z"/>'),
    sliders: svg('<path d="M4 6h10M18 6h2M4 18h2M10 18h10"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="18" r="2"/>', 'ic--sm'),
    down: svg('<path d="m6 9 6 6 6-6"/>', 'acc__chev acc__chev--down'), up: svg('<path d="m18 15-6-6-6 6"/>', 'acc__chev acc__chev--up'),
    chevD: svg('<path d="m6 9 6 6 6-6"/>', 'ic--sm'), right: svg('<path d="m9 6 6 6-6 6"/>'),
    cal: svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 11h18"/>'),
    check: svg('<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'), map: svg('<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>'),
    info: svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>', 'ic--sm'), arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 'ic--sm'),
    ok: svg('<path d="m5 12 5 5 9-10"/>'),
  };

  function announce(msg) { const el = $('#announcer'); el.textContent = ''; window.setTimeout(() => { el.textContent = msg; }, 30); }
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.hidden = false;
    window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => { el.hidden = true; }, 2600);
  }

  /* ---- data helpers ---- */
  const optionalCount = () => OPTIONAL.reduce((n, c) => n + ui.applied[c.id].length, 0);
  function chipLabels() {
    const order = ['language', 'format'].concat(PREF_ORDER.filter((id) => id !== 'format'));
    return order.flatMap((id) => ui.applied[id]);
  }
  const changedCount = () => CATS.filter((c) => !sameList(ui.draft[c.id], ui.applied[c.id])).length;

  /* ---- cards ---- */
  function cardHtml(r) {
    const c = r.c, fav = ui.favs.includes(c.id);
    const desig = c.designations.map((d) => D.DESIGNATION_DISPLAY[d] || d);
    return '<li class="card" data-id="' + c.id + '"><div class="card__top"><div class="card__photo"><img src="' + D.avatarSvg(c.avatar) + '" alt="" width="96" height="123">' +
      '<button type="button" class="fav" data-fav="' + c.id + '" aria-pressed="' + fav + '" aria-label="' + (fav ? 'Remove ' : 'Add ') + esc(c.name) + (fav ? ' from favourites' : ' to favourites') + '"><span class="fav__dot">' + IC.heart + '</span></button></div>' +
      '<div class="card__info"><h3 class="card__name">' + esc(c.name) + '</h3><p class="card__meta">' + esc(c.pronouns) + '</p><p class="card__meta">' + esc(c.gender.join(', ')) + '</p><p class="card__meta">' + esc(c.languages.join(', ')) + '</p></div></div>' +
      (r.meets ? '<p class="badge">' + IC.check + 'Meets ' + r.meets + (r.meets === 1 ? ' preference' : ' preferences') + '</p>' : '') +
      '<p class="avail">' + IC.cal + '<span>Next availability: ' + esc(D.nextLabel(c.next)) + '</span></p>' +
      '<p class="lbl">Designations</p><ul class="bul">' + desig.map((d) => '<li>' + esc(d) + '</li>').join('') + '</ul>' +
      '<p class="lbl">Specialities</p><ul class="bul">' + c.specialties.slice(0, 3).map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>' +
      '<p class="hint">Select View profile to learn more about this counsellor</p>' +
      '<div class="cbtns"><button type="button" class="btn btn--primary" data-match="' + c.id + '" aria-label="Match with ' + esc(c.name) + '">Match with Counsellor</button>' +
      '<button type="button" class="btn" data-profile="' + c.id + '" aria-label="View profile for ' + esc(c.name) + '">View Profile</button></div></li>';
  }
  const qCardHtml = () => '<li class="qcard"><span aria-hidden="true">' + IC.map + '</span><div><h3 class="qcard__t">Need help finding the right fit?</h3>' +
    '<p class="qcard__d">Answer a few matching questions to help us understand your needs.</p></div><button type="button" class="btn" data-questionnaire>Answer matching questions ' + IC.arrow + '</button></li>';
  const qRowHtml = () => '<button type="button" class="qrow" data-questionnaire><span aria-hidden="true">' + IC.map + '</span><span class="qrow__t"><b>Want more personalized recommendations?</b><u>Answer matching questions</u></span><span aria-hidden="true">' + IC.right + '</span></button>';

  const topHtml = (title, backAct, withFav) => '<header class="top"><button type="button" class="iconbtn" data-act="' + backAct + '" aria-label="Back">' + IC.back + '</button><p class="top__title">' + esc(title) + '</p>' +
    (withFav ? '<button type="button" class="iconbtn iconbtn--ring" data-act="favourites" aria-label="Favourites' + (ui.favs.length ? ', ' + ui.favs.length + ' saved' : '') + '">' + IC.heart + '</button>' : '<span></span>') + '</header>';

  function directoryHtml() {
    const rows = D.computeResults(ui.applied, ui.sort);
    const shown = rows.slice(0, ui.visible);
    let items = shown.map(cardHtml);
    if (VARIANT !== 'b') items.splice(Math.min(Q_INDEX, items.length), 0, qCardHtml());
    const list = ui.updating
      ? '<p class="busy" role="status">Updating your recommendations…</p><div class="skel" aria-hidden="true"><div class="skel__c"></div><div class="skel__c"></div><div class="skel__c"></div></div>'
      : rows.length ? '<ul class="cards">' + items.join('') + '</ul>' + (rows.length > ui.visible ? '<button type="button" class="more" id="showMore">Show More Counsellors</button>' : '')
        : '<div class="empty"><p><strong>No counsellors speak the selected languages.</strong></p><p>Choose another language in Personalize my matches.</p></div>' + (VARIANT !== 'b' ? '<ul class="cards" style="margin-top:16px">' + qCardHtml() + '</ul>' : '');
    const n = optionalCount();
    return topHtml('Select a Counsellor', 'back', true) +
      '<main class="page" id="main" tabindex="-1"><p class="eyebrow">Individual Counselling</p><h1 class="h1" id="h1">Match with a Counsellor</h1>' +
      '<p class="lede">Counsellors are recommended based on your preferences and other matching factors.</p>' +
      '<div class="tool"><button type="button" class="pbtn" id="personalize" aria-haspopup="dialog">' + IC.sliders + '<span>Personalize my matches</span>' + (n ? '<span class="pbtn__n" aria-label="' + n + ' preferences applied">' + n + '</span>' : '') + '</button>' +
      '<label class="sortc"><span class="sortc__face">Sort by ' + IC.chevD + '</span><select id="sortSel" aria-label="Sort by"' + (ui.updating ? ' disabled' : '') + '>' +
      '<option value="best"' + (ui.sort === 'best' ? ' selected' : '') + '>Best fit</option><option value="next"' + (ui.sort === 'next' ? ' selected' : '') + '>Next availability</option></select></label></div>' +
      '<div class="sum" id="sum" aria-label="Applied preferences"><ul class="sr-only"></ul>' + chipLabels().map((l) => '<span class="sum__chip">' + esc(l) + '</span>').join('') + '<button type="button" class="sum__more" id="sumMore" hidden aria-expanded="false"></button></div>' +
      '<button type="button" class="dcode" data-act="dcode"><span class="dcode__t">Enter Direct Code</span>' + IC.info + '</button>' +
      '<hr class="rule">' + (VARIANT === 'b' ? qRowHtml() : '') +
      '<h2 class="h2" id="resultsH" tabindex="-1">Recommended counsellors</h2>' + list + '</main>';
  }

  function profileHtml() {
    const c = byId(ui.profileId), fav = ui.favs.includes(c.id);
    const desig = c.designations.map((d) => D.DESIGNATION_DISPLAY[d] || d);
    const first = c.name.split(' ')[0];
    return topHtml('Counsellor profile', 'dirback', false) + '<main class="sub" id="main" tabindex="-1"><div class="prof"><img src="' + D.avatarSvg(c.avatar) + '" alt="" width="112" height="144"><div>' +
      '<h1 class="prof__n" id="h1">' + esc(c.name) + '</h1><p class="card__meta">' + esc(c.pronouns) + '</p><p class="card__meta">' + esc(c.gender.join(', ')) + '</p></div></div>' +
      '<p class="avail" style="margin-top:16px">' + IC.cal + '<span>Next availability: ' + esc(D.nextLabel(c.next)) + '</span></p>' +
      '<section class="sec"><h2>About ' + esc(first) + '</h2><p>' + esc(first) + ' offers support in ' + esc(c.specialties.slice(0, 3).join(', ').toLowerCase()) + '. Sessions are available by ' + esc(c.format.join(' or ').toLowerCase()) + '.</p></section>' +
      '<section class="sec"><h2>Languages</h2><p>' + esc(c.languages.join(', ')) + '</p></section>' +
      '<section class="sec"><h2>Designations</h2><ul class="bul">' + desig.map((d) => '<li>' + esc(d) + '</li>').join('') + '</ul></section>' +
      '<section class="sec"><h2>Specialities</h2><ul class="bul">' + c.specialties.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul></section>' +
      '<button type="button" class="btn btn--primary" data-match="' + c.id + '">Match with Counsellor</button>' +
      '<button type="button" class="btn" data-fav="' + c.id + '" aria-pressed="' + fav + '">' + (fav ? 'Remove from favourites' : 'Add to favourites') + '</button>' +
      '<button type="button" class="btn" data-act="dirback">Back to counsellors</button></main>';
  }

  function favouritesHtml() {
    const rows = ui.favs.map(byId);
    return topHtml('Favourites', 'dirback', false) + '<main class="sub" id="main" tabindex="-1"><h1 class="h1" id="h1">Favourites</h1>' +
      (rows.length ? '<ul class="favlist">' + rows.map((c) => '<li class="favrow"><img src="' + D.avatarSvg(c.avatar) + '" alt="" width="56" height="72"><div class="favrow__t"><b>' + esc(c.name) + '</b><span>' + esc(c.languages.join(', ')) + '</span></div>' +
        '<button type="button" class="btn" data-profile="' + c.id + '" aria-label="View profile for ' + esc(c.name) + '">View</button><button type="button" class="fav" style="position:static" data-fav="' + c.id + '" aria-pressed="true" aria-label="Remove ' + esc(c.name) + ' from favourites"><span class="fav__dot">' + IC.heart + '</span></button></li>').join('') + '</ul>'
        : '<p style="margin-top:12px">You have not added any favourites yet.</p>') +
      '<button type="button" class="btn" data-act="dirback">Back to counsellors</button></main>';
  }

  const questionnaireHtml = () => topHtml('Matching questions', 'dirback', false) + '<main class="sub" id="main" tabindex="-1"><p class="eyebrow">Individual Counselling</p><h1 class="h1" id="h1">Matching questions</h1>' +
    '<p>Answer a few matching questions to help us recommend counsellors who may be a better fit for you.</p>' +
    '<p>The questionnaire is not part of this prototype.</p><button type="button" class="btn" data-act="dirback">Back to counsellors</button></main>';

  function matchHtml() {
    const c = byId(ui.matchId);
    return topHtml('Match with a Counsellor', 'dirback', false) + '<main class="sub" id="main" tabindex="-1"><div class="okmark" aria-hidden="true">' + IC.ok + '</div><h1 class="h1" id="h1">You chose ' + esc(c.name) + '</h1>' +
      '<p>This is a simulated confirmation. No appointment was booked and no one was contacted.</p><button type="button" class="btn btn--primary" data-act="dirback">Back to counsellors</button></main>';
  }

  /* ---- render + navigation ---- */
  function render(opts) {
    const o = opts || {};
    const html = { directory: directoryHtml, profile: profileHtml, favourites: favouritesHtml, questionnaire: questionnaireHtml, match: matchHtml }[ui.view]();
    const y = window.scrollY;
    $('#app').innerHTML = html;
    document.title = { directory: 'Match with a Counsellor', profile: 'Counsellor profile', favourites: 'Favourites', questionnaire: 'Matching questions', match: 'Match confirmation' }[ui.view];
    if (ui.view === 'directory') { fitSummary(); if (o.keepScroll) window.scrollTo(0, y); }
  }
  function go(view, params, noPush) {
    if (ui.view === 'directory') ui.dirScroll = window.scrollY;
    Object.assign(ui, params || {});
    ui.view = view;
    if (!noPush) { try { history.pushState({ view, profileId: ui.profileId, matchId: ui.matchId }, '', location.href); } catch (e) { /* file origin */ } }
    render();
    if (view === 'directory') { window.scrollTo(0, ui.dirScroll); } else window.scrollTo(0, 0);
    const h = $('#h1'); if (h && view !== 'directory') { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  }
  function backToDirectory() { if (history.state && history.state.view && history.state.view !== 'directory') { history.back(); } else go('directory', {}, true); }
  window.addEventListener('popstate', (e) => {
    const s = e.state;
    if (ui.open) closePanel({ silent: true, noFocus: true });
    closeSheet();
    if (s && s.view) { ui.profileId = s.profileId; ui.matchId = s.matchId; ui.view = s.view; render(); window.scrollTo(0, s.view === 'directory' ? ui.dirScroll : 0); }
    else { ui.view = 'directory'; render(); window.scrollTo(0, ui.dirScroll); }
  });

  /* ---- applied summary: one line, progressive disclosure ---- */
  function fitSummary() {
    const box = $('#sum'); if (!box) return;
    const chips = $$('.sum__chip', box), more = $('#sumMore'); if (!chips.length) return;
    chips.forEach((c) => { c.hidden = false; });
    if (ui.sumOpen) { more.hidden = false; more.textContent = 'Show less'; more.setAttribute('aria-expanded', 'true'); return; }
    more.hidden = false; more.textContent = '+' + chips.length + ' more'; more.setAttribute('aria-expanded', 'false');
    const top = chips[0].offsetTop;
    let hidden = 0;
    for (let i = chips.length - 1; i > 0; i--) { if (chips[i].offsetTop > top + 2) { chips[i].hidden = true; hidden++; } else break; }
    if (!hidden) { more.hidden = true; return; }
    more.textContent = '+' + hidden + ' more';
    let i = chips.length - hidden - 1;
    while (i > 0 && more.offsetTop > top + 2) { chips[i].hidden = true; hidden++; more.textContent = '+' + hidden + ' more'; i--; }
  }
  window.addEventListener('resize', () => { if (ui.view === 'directory') fitSummary(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (ui.view === 'directory') fitSummary(); });

  /* ---- preferences modal (mobile accordion) ---- */
  function mSummary(cat, values) {
    if (!values.length) return cat.required ? 'Choose at least one' : 'No preference';
    const joined = values.join(', ');
    if (values.length <= 2 && joined.length <= 32) return joined;
    return values[0] + ' +' + (values.length - 1) + ' more';
  }
  function visibleOptions(cat) {
    const q = (ui.query[cat.id] || '').trim().toLowerCase();
    if (q) return { list: cat.options.filter((o) => o.toLowerCase().includes(q)), hidden: 0 };
    if (ui.more[cat.id] || cat.options.length <= VISIBLE_OPTIONS) return { list: cat.options, hidden: 0 };
    const extra = cat.options.slice(VISIBLE_OPTIONS).filter((o) => ui.draft[cat.id].includes(o));
    const list = cat.options.slice(0, VISIBLE_OPTIONS).concat(extra);
    return { list, hidden: cat.options.length - list.length };
  }
  function optionsHtml(cat) {
    const { list, hidden } = visibleOptions(cat);
    const sel = ui.draft[cat.id];
    const items = list.map((o) => { const id = 'opt-' + cat.id + '-' + cat.options.indexOf(o);
      return '<li><input class="opt__input" type="checkbox" id="' + id + '" data-cat="' + cat.id + '" value="' + esc(o) + '"' + (sel.includes(o) ? ' checked' : '') + '><label class="opt" for="' + id + '">' + esc(o) + '</label></li>'; }).join('');
    return '<ul class="opts">' + (list.length ? items : '<li class="opts__none">No options match your search.</li>') + '</ul>' +
      (hidden ? '<button type="button" class="link" data-more="' + cat.id + '">Show ' + hidden + ' more</button>' : '') +
      (ui.more[cat.id] && cat.options.length > VISIBLE_OPTIONS && !(ui.query[cat.id] || '').trim() ? '<button type="button" class="link" data-less="' + cat.id + '">Show less</button>' : '');
  }
  function accSelHtml(cat) {
    const sel = ui.draft[cat.id];
    const clear = !cat.required && sel.length ? '<button type="button" class="link" data-clear="' + cat.id + '">Clear selection</button>' : '';
    const echo = sel.length ? '<ul class="sel__chips">' + cat.options.filter((o) => sel.includes(o)).map((o) => '<li class="sel__chip">' + esc(o) + '</li>').join('') + '</ul>' : '';
    return '<div class="sel__row"><h5 class="sel__h" id="selh-' + cat.id + '" tabindex="-1">Your selections (' + sel.length + ')</h5>' + clear + '</div>' + echo;
  }
  function accPanelHtml(cat) {
    const desc = cat.required ? cat.helper : PROMPTS[cat.id];
    const search = cat.search ? '<div class="search"><label class="sr-only" for="q-' + cat.id + '">' + esc(cat.search) + '</label><input type="search" id="q-' + cat.id + '" data-q="' + cat.id + '" placeholder="' + esc(cat.search) + '" value="' + esc(ui.query[cat.id] || '') + '" autocomplete="off"></div>' : '';
    const sel = '<div class="sel sel--top" data-selblock="' + cat.id + '">' + accSelHtml(cat) + '</div>';   // one shared "Your selections" component for every category
    return '<div class="acc__panel" id="acc-panel-' + cat.id + '" role="region" aria-labelledby="acc-btn-' + cat.id + '"' + (ui.accOpen === cat.id ? '' : ' hidden') + '>' +
      (desc ? '<p class="help">' + esc(desc) + '</p>' : '') + '<p class="guard" data-guard="' + cat.id + '" role="status" hidden></p>' + search + sel +
      '<div data-opts="' + cat.id + '">' + optionsHtml(cat) + '</div></div>';
  }
  function accItemHtml(cat) {
    const open = ui.accOpen === cat.id;
    return '<li class="acc__item' + (open ? ' is-open' : '') + '"><h4 class="acc__h"><button type="button" class="acc__btn" id="acc-btn-' + cat.id + '" data-acc="' + cat.id + '" aria-expanded="' + open + '" aria-controls="acc-panel-' + cat.id + '">' +
      '<span class="acc__txt"><span class="acc__label">' + esc(cat.label) + (cat.required ? ' <span class="tag tag--req">Required</span>' : '') + '</span><span class="acc__sum" data-sum="' + cat.id + '"></span></span>' + IC.down + IC.up + '</button></h4>' + accPanelHtml(cat) + '</li>';
  }
  function accHtml() {
    const list = (ids) => '<ul class="acc">' + ids.map((id) => accItemHtml(catById(id))).join('') + '</ul>';
    return '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlgTitle"><div class="dialog__head"><h2 id="dlgTitle" tabindex="-1">Personalize your matches</h2>' +
      '<button type="button" class="icon-x" data-act="cancel" aria-label="Close without updating your matches"><span aria-hidden="true">&times;</span></button></div>' +
      '<div class="dialog__body"><div class="acc-scroll" id="accScroll"><section class="sec2" aria-labelledby="sec-req"><h3 class="sec__h" id="sec-req">' + REQ.title + '</h3><p class="sec__d">' + esc(REQ.desc) + '</p>' + list(REQ.cats) + '</section>' +
      '<section class="sec2" aria-labelledby="sec-pref"><h3 class="sec__h" id="sec-pref">' + PREF.title + '</h3><p class="sec__d">' + esc(PREF.desc) + '</p>' +
      PREF.groups.map((g) => '<p class="sgroup__h">' + esc(g.title) + '</p>' + list(g.cats)).join('') + '</section></div></div>' +
      '<div class="dialog__foot"><p class="foot__count" id="changeCount" aria-live="polite"></p><div class="dialog__actions"><button type="button" class="btn" data-act="cancel">Cancel</button><button type="button" class="btn btn--primary" data-act="submit">Update my matches</button></div></div></div>';
  }
  function refreshMeta() {
    if (!ui.draft) return;
    CATS.forEach((cat) => {
      const v = ui.draft[cat.id];
      $$('[data-sum="' + cat.id + '"]').forEach((el) => { el.textContent = mSummary(cat, v); el.classList.toggle('is-empty', !v.length); });
      $$('[data-selblock="' + cat.id + '"]').forEach((el) => {
        const sig = v.join('|'); if (el.dataset.sig === sig) return;
        const old = $('.sel__chips', el), keep = old ? old.scrollTop : 0;   // keep the chips' own scroll position across re-render
        el.innerHTML = accSelHtml(cat); el.dataset.sig = sig;
        const now = $('.sel__chips', el); if (now) { now.scrollTop = keep; markScrollable(now); }
      });
    });
    const c = $('#changeCount'); if (c) c.textContent = changedCount() ? T.changed : T.none;
  }
  // Only when the chips overflow their 96px box: make the box keyboard-scrollable (Safari does not do this by default).
  function markScrollable(ul) {
    if (ul.scrollHeight > ul.clientHeight + 1) { ul.setAttribute('tabindex', '0'); ul.setAttribute('role', 'group'); ul.setAttribute('aria-label', 'Selected options, scrollable'); }
    else { ul.removeAttribute('tabindex'); ul.removeAttribute('role'); ul.removeAttribute('aria-label'); }
  }
  const markAllScrollable = () => $$('.sel__chips').forEach(markScrollable);
  window.addEventListener('resize', markAllScrollable);
  function syncAcc() {
    CATS.forEach((c) => { const b = $('#acc-btn-' + c.id), p = $('#acc-panel-' + c.id); if (!b || !p) return; const open = ui.accOpen === c.id;
      b.setAttribute('aria-expanded', String(open)); p.hidden = !open; b.closest('.acc__item').classList.toggle('is-open', open); });
    markAllScrollable();
  }
  function toggleAcc(id) {
    const btn = $('#acc-btn-' + id), sc = $('#accScroll'), before = btn.getBoundingClientRect().top;
    ui.accOpen = ui.accOpen === id ? null : id; syncAcc(); sc.scrollTop += btn.getBoundingClientRect().top - before;
    announce(catById(id).label + (ui.accOpen === id ? ' expanded.' : ' collapsed.'));
  }
  function clearCat(id) {
    const cat = catById(id); if (!cat || cat.required) return;
    ui.draft[id] = []; $('[data-opts="' + id + '"]').innerHTML = optionsHtml(cat); refreshMeta();
    const h = $('#selh-' + id); if (h) h.focus({ preventScroll: true }); announce(cat.label + ' selection cleared.');
  }
  function showGuard(id) {
    const el = $('[data-guard="' + id + '"]'); if (!el) return;
    el.textContent = id === 'format' ? 'Keep at least one: Video or Voice.' : 'Keep at least one: English or French.'; el.hidden = false; announce(el.textContent);
  }
  const setBehindInert = (on) => ['.dialog__head', '.dialog__body', '.dialog__foot'].forEach((sel) => { const el = $(sel, $('#dialogRoot')); if (el) { if (on) el.setAttribute('inert', ''); else el.removeAttribute('inert'); } });
  function openConfirm() {
    const dlg = $('#dialogRoot .dialog'); if (!dlg || $('.confirm', dlg)) return;
    ui.confirmFrom = document.activeElement;
    const el = document.createElement('div'); el.className = 'confirm';
    el.innerHTML = '<div class="confirm__card" role="alertdialog" aria-modal="true" aria-labelledby="cfTitle" aria-describedby="cfBody"><h3 id="cfTitle">Discard changes?</h3><p id="cfBody">Your changes haven\'t been applied to your matches.</p>' +
      '<div class="confirm__actions"><button type="button" class="btn btn--primary" data-act="keep">Keep editing</button><button type="button" class="btn btn--danger" data-act="discard">Discard changes</button></div></div>';
    dlg.appendChild(el); setBehindInert(true); $('[data-act="keep"]', el).focus();
  }
  function closeConfirm() {
    const el = $('#dialogRoot .confirm'); if (!el) return; el.remove(); setBehindInert(false);
    const back = ui.confirmFrom; ui.confirmFrom = null; if (back && document.contains(back)) back.focus();
  }
  const requestClose = () => { if (ui.draft && changedCount() > 0) openConfirm(); else closePanel(); };
  function setInert(on) { $('#app').toggleAttribute('inert', on); document.body.classList.toggle('has-dialog', on); $('#scrim').hidden = !on; }
  function fitViewport() {
    const vv = window.visualViewport, d = $('#dialogRoot .dialog'); if (!vv || !d) return;
    d.style.height = vv.height + 'px'; d.style.top = vv.offsetTop + 'px'; d.style.bottom = 'auto';
  }
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', fitViewport); window.visualViewport.addEventListener('scroll', fitViewport); }
  function openPanel(trigger) {
    ui.returnFocus = trigger || null; ui.open = true; ui.draft = clone(ui.applied); ui.accOpen = null; ui.query = {}; ui.more = {};
    $('#dialogRoot').innerHTML = accHtml(); refreshMeta(); setInert(true); fitViewport(); $('#dlgTitle').focus();
  }
  function closePanel(opts) {
    const o = opts || {}; ui.open = false; ui.draft = null; $('#dialogRoot').innerHTML = ''; setInert(false);
    if (!o.silent) announce('Closed. Your matches were not updated.');
    if (!o.noFocus) { const t = ui.returnFocus && document.contains(ui.returnFocus) ? ui.returnFocus : $('#personalize'); if (t) t.focus(); }
  }
  function submit() {
    const errs = REQUIRED.filter((c) => D.categoryDraftError(c.id, ui.draft));
    if (errs.length) { ui.accOpen = errs[0].id; syncAcc(); showGuard(errs[0].id); return; }
    ui.applied = clone(ui.draft); ui.visible = INITIAL_CARDS; ui.sumOpen = false;
    closePanel({ silent: true, noFocus: true });
    ui.updating = true; render(); announce('Updating your recommendations.');
    window.setTimeout(() => { ui.updating = false; render(); const h = $('#resultsH'); if (h) h.focus({ preventScroll: true }); toast('Your matches are updated.'); announce('Your matches are updated.'); }, UPDATE_MS);
  }

  /* ---- direct code sheet ---- */
  function openSheet() {
    ui.returnFocus = document.activeElement;
    $('#dialogRoot').innerHTML = '<div class="dialog sheet" id="sheet" role="dialog" aria-modal="true" aria-labelledby="shT"><h2 id="shT" tabindex="-1">Enter Direct Code</h2><p>If a counsellor gave you a direct code, enter it here.</p>' +
      '<div class="field"><label for="dcIn">Direct code</label><input id="dcIn" type="text" autocomplete="off" autocapitalize="characters" aria-describedby="dcMsg"><p class="msg" id="dcMsg" role="status" hidden></p></div>' +
      '<div class="dialog__actions"><button type="button" class="btn" data-act="sheetcancel">Cancel</button><button type="button" class="btn btn--primary" data-act="sheetgo">Continue</button></div></div>';
    setInert(true); $('#dcIn').focus();
  }
  function closeSheet() { if (!$('#sheet')) return; $('#dialogRoot').innerHTML = ''; setInert(false); const r = ui.returnFocus; if (r && document.contains(r)) r.focus(); }

  /* ---- events ---- */
  document.addEventListener('click', (e) => {
    const t = e.target;
    const fav = t.closest('[data-fav]');
    if (fav) { const id = fav.dataset.fav; const i = ui.favs.indexOf(id); if (i < 0) ui.favs.push(id); else ui.favs.splice(i, 1);
      announce((i < 0 ? 'Added ' : 'Removed ') + byId(id).name + (i < 0 ? ' to favourites.' : ' from favourites.')); const keep = ui.view === 'favourites' ? 'favourites' : null; render({ keepScroll: true });
      const again = $('[data-fav="' + id + '"]'); if (again && !keep) again.focus({ preventScroll: true }); else if (keep) { const h = $('#h1'); if (h) h.focus(); } return; }
    if (t.closest('#personalize')) { openPanel(t.closest('button')); return; }
    if (t.closest('#showMore')) { const before = ui.visible; ui.visible = 999; render({ keepScroll: true }); const cards = $$('.card'); const first = cards[before] || cards[cards.length - 1]; if (first) { const n = $('.card__name', first); n.setAttribute('tabindex', '-1'); n.focus({ preventScroll: true }); } return; }
    if (t.closest('#sumMore')) { ui.sumOpen = !ui.sumOpen; fitSummary(); return; }
    const prof = t.closest('[data-profile]'); if (prof) { go('profile', { profileId: prof.dataset.profile }); return; }
    const match = t.closest('[data-match]'); if (match) { go('match', { matchId: match.dataset.match }); return; }
    if (t.closest('[data-questionnaire]')) { go('questionnaire'); return; }
    if (t === $('#scrim')) { if (ui.open) requestClose(); else closeSheet(); return; }
    const acc = t.closest('[data-acc]'); if (acc) { toggleAcc(acc.dataset.acc); return; }
    const clr = t.closest('[data-clear]'); if (clr) { clearCat(clr.dataset.clear); return; }
    const more = t.closest('[data-more]');
    if (more) { const id = more.dataset.more; const before = $$('[data-opts="' + id + '"] input').length; ui.more[id] = true; $('[data-opts="' + id + '"]').innerHTML = optionsHtml(catById(id)); const inp = $$('[data-opts="' + id + '"] input'); (inp[before] || inp[0]).focus(); return; }
    const less = t.closest('[data-less]');
    if (less) { const id = less.dataset.less; ui.more[id] = false; $('[data-opts="' + id + '"]').innerHTML = optionsHtml(catById(id)); const h = $('#acc-btn-' + id); if (h) h.focus(); return; }
    const act = t.closest('[data-act]'); if (!act) return;
    const a = act.dataset.act;
    if (a === 'submit') submit(); else if (a === 'cancel') requestClose(); else if (a === 'keep') closeConfirm();
    else if (a === 'discard') { ui.confirmFrom = null; closePanel(); }
    else if (a === 'back') toast('Back is not part of this prototype.');
    else if (a === 'dirback') backToDirectory();
    else if (a === 'favourites') go('favourites');
    else if (a === 'dcode') openSheet();
    else if (a === 'sheetcancel') closeSheet();
    else if (a === 'sheetgo') { const v = $('#dcIn').value.trim(); const m = $('#dcMsg'); m.hidden = false; m.textContent = v ? "We couldn't find a counsellor for that code." : 'Enter a code to continue.'; $('#dcIn').setAttribute('aria-invalid', 'true'); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.matches('input[type="checkbox"][data-cat]') && ui.draft) {
      const id = t.dataset.cat, guard = $('[data-guard="' + id + '"]');
      if (!t.checked) { const next = Object.assign({}, ui.draft, { [id]: ui.draft[id].filter((x) => x !== t.value) }); if (D.categoryDraftError(id, next)) { t.checked = true; showGuard(id); return; } }
      if (guard) guard.hidden = true;
      if (t.checked && !ui.draft[id].includes(t.value)) ui.draft[id].push(t.value);
      if (!t.checked) ui.draft[id] = ui.draft[id].filter((x) => x !== t.value);
      refreshMeta();
    }
    if (t.id === 'sortSel') { ui.sort = t.value; ui.visible = INITIAL_CARDS; render(); $('#sortSel').focus(); announce('Sorted by ' + (ui.sort === 'next' ? 'next availability' : 'best fit') + '.'); }
  });
  document.addEventListener('input', (e) => {
    const t = e.target; if (!t.matches('[data-q]')) return;
    ui.query[t.dataset.q] = t.value; $('[data-opts="' + t.dataset.q + '"]').innerHTML = optionsHtml(catById(t.dataset.q));
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if (ui.open) { e.preventDefault(); if ($('#dialogRoot .confirm')) closeConfirm(); else requestClose(); } else if ($('#sheet')) { e.preventDefault(); closeSheet(); } return; }
    const hdr = e.target.closest && e.target.closest('.acc__btn');
    if (hdr && ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) { const all = $$('.acc__btn'); const i = all.indexOf(hdr);
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? all.length - 1 : e.key === 'ArrowDown' ? Math.min(i + 1, all.length - 1) : Math.max(i - 1, 0); e.preventDefault(); all[next].focus(); return; }
    const dlg = $('#dialogRoot .confirm') || $('#dialogRoot .dialog'); if (!dlg || e.key !== 'Tab') return;
    const f = $$('button, input', dlg).filter((el) => !el.disabled && el.offsetParent !== null); if (!f.length) return;
    if (e.shiftKey && (document.activeElement === f[0] || /^(dlgTitle|shT)$/.test(document.activeElement.id))) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });

  try { history.replaceState({ view: 'directory' }, '', location.pathname + location.search); } catch (e) { /* file origin */ }
  render();
})();
