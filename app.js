/* كتاب الـ 6000 جملة — full redesign */
'use strict';

const UNIT_IMGS = ['unit-chat.jpg','unit-books.jpg','unit-globe.jpg','unit-rocket.jpg','unit-audio.jpg','unit-idea.jpg'];

/* ---------- Tabs ---------- */
function initTabs() {
  const tabs = document.querySelectorAll('.tab');
  const views = document.querySelectorAll('.view');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const name = tab.dataset.tab;
      tabs.forEach(t => {
        t.classList.toggle('is-active', t.dataset.tab === name);
        t.setAttribute('aria-selected', t.dataset.tab === name ? 'true' : 'false');
      });
      views.forEach(v => v.classList.toggle('is-active', v.dataset.view === name));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

/* ---------- صوت النطق ---------- */
let voiceCache = null, voiceTried = false;
function pickVoice() {
  if (!('speechSynthesis' in window)) return;
  const vs = speechSynthesis.getVoices();
  voiceCache = vs.find(v => /^en([-_]|$)/i.test(v.lang)) || null;
  voiceTried = vs.length > 0;
}
if ('speechSynthesis' in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
function speak(text) {
  if (!('speechSynthesis' in window)) return;
  if (!voiceTried) pickVoice();
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-US';
  if (voiceCache) u.voice = voiceCache;
  const rateEl = document.getElementById('rate');
  u.rate = parseFloat(rateEl ? rateEl.value : '1');
  speechSynthesis.speak(u);
}

/* ---------- إيموجي ---------- */
const EMOJI_RULES = [
  [/\b(eat|food|apple|rice|bread|meat|fish|chicken|egg|cheese|cake|dinner|lunch|breakfast|restaurant|cook|hungry|pizza|sandwich|fruit|vegetable)\b/i, '🍽️'],
  [/\b(drink|water|coffee|tea|juice|milk|beer|wine|thirsty|cup|bottle)\b/i, '🥤'],
  [/\b(time|hour|minute|clock|o'clock|morning|evening|night|today|tomorrow|yesterday|week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday|late|early)\b/i, '⏰'],
  [/\b(family|father|mother|mom|dad|brother|sister|son|daughter|wife|husband|baby|child|children|parents|uncle|aunt|grandmother|grandfather)\b/i, '👨‍👩‍👧'],
  [/\b(work|job|office|boss|meeting|company|business|salary|employee|manager|interview)\b/i, '💼'],
  [/\b(school|study|student|teacher|class|exam|lesson|learn|university|college|book|read|write|homework|pen|pencil)\b/i, '📚'],
  [/\b(travel|trip|flight|airport|plane|hotel|ticket|passport|vacation|train|bus|station|luggage|visa)\b/i, '✈️'],
  [/\b(car|drive|taxi|bike|bicycle|road|traffic|park|ride)\b/i, '🚗'],
  [/\b(rain|sunny|weather|cold|hot|snow|wind|cloud|summer|winter|spring|autumn|storm)\b/i, '🌤️'],
  [/\b(money|price|buy|sell|pay|dollar|cheap|expensive|shop|store|market|cost|bank|cash)\b/i, '💰'],
  [/\b(doctor|hospital|sick|pain|headache|medicine|health|ill|fever|dentist)\b/i, '🏥'],
  [/\b(play|football|soccer|game|ball|sport|team|win|tennis|basketball|swim|run)\b/i, '⚽'],
  [/\b(music|song|sing|dance|guitar|piano|listen|movie|film|cinema|concert)\b/i, '🎵'],
  [/\b(dog|cat|bird|horse|animal|lion|elephant|monkey|rabbit|cow|sheep|duck)\b/i, '🐾'],
  [/\b(house|home|room|door|window|kitchen|bed|sleep|garden|roof|floor|table|chair)\b/i, '🏠'],
  [/\b(love|happy|sad|angry|afraid|scared|feel|heart|smile|cry|laugh|sorry|thank)\b/i, '❤️'],
  [/\b(phone|computer|internet|email|laptop|screen|keyboard|website|online|app|password)\b/i, '💻'],
  [/\b(tree|flower|sea|river|mountain|sun|moon|star|sky|beach|forest|rain)\b/i, '🌿'],
  [/\b(shirt|shoes|dress|wear|clothes|hat|coat|jacket|glasses|watch)\b/i, '👕'],
  [/\b(friend|friends|party|birthday|gift|invite|wedding)\b/i, '🎉'],
  [/\b(speak|talk|say|tell|ask|answer|language|word|english|arabic)\b/i, '🗣️'],
  [/\b(god|pray|church|mosque|religion|faith)\b/i, '🕌'],
  [/\b(walk|go|come|leave|arrive|move|stop|wait)\b/i, '🚶'],
  [/\b(one|two|three|four|five|six|seven|eight|nine|ten|hundred|thousand|number|first|second)\b/i, '🔢'],
  [/^(what|where|when|who|why|how|is|are|do|does|did|can|could|would|have|has)\b|\?/i, '❓'],
];
function pickEmoji(en) {
  for (const [re, e] of EMOJI_RULES) if (re.test(en)) return e;
  return '💬';
}

/* ---------- التصحيح على النطق ---------- */
function normWords(t) {
  return t.toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').split(/\s+/).filter(Boolean);
}
function diffWords(target, heard) {
  const n = target.length, m = heard.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
    dp[i][j] = target[i] === heard[j] ? dp[i+1][j+1] + 1 : Math.max(dp[i+1][j], dp[i][j+1]);
  const missing = [], extra = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (target[i] === heard[j]) { i++; j++; }
    else if (dp[i+1][j] >= dp[i][j+1]) { missing.push(target[i]); i++; }
    else { extra.push(heard[j]); j++; }
  }
  while (i < n) missing.push(target[i++]);
  while (j < m) extra.push(heard[j++]);
  return { missing, extra };
}
function talkErrorText(err) {
  if (err === 'not-allowed' || err === 'service-not-allowed') return 'المايك مرفوض. اسمح بالمايك من إعدادات المتصفح وجرب تاني.';
  if (err === 'no-speech') return 'مسمعتش حاجة. اتكلم بوضوح بعد ما تدوس الزرار.';
  if (err === 'network') return 'التعرف على الصوت محتاج نت شغال.';
  if (err === 'audio-capture') return 'مفيش مايك متاح على الجهاز ده.';
  return 'حصل خطأ في التعرف على الصوت. جرب تاني.';
}
let activeRec = null;
function startTalk(i, resEl, btn) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { resEl.className = 'tres tres-err'; resEl.textContent = 'المتصفح ده مش بيدعم التعرف على الصوت. جرب كروم على الموبايل أو الكمبيوتر.'; return; }
  if (activeRec) { try { activeRec.abort(); } catch (e) {} }
  const rec = new SR();
  activeRec = rec;
  rec.lang = 'en-US';
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  let got = false;
  btn.classList.add('listening'); btn.textContent = '🔴';
  resEl.className = 'tres tres-info'; resEl.textContent = '🎙️ بسمعك... قول الجملة دلوقتي';
  const done = () => { btn.classList.remove('listening'); btn.textContent = '🎤'; if (activeRec === rec) activeRec = null; };
  rec.onresult = (ev) => {
    got = true; done();
    const heard = String(ev.results[0][0].transcript || '');
    const tw = normWords(S[i][0]);
    const hw = normWords(heard);
    if (hw.length === 0) { resEl.className = 'tres tres-err'; resEl.textContent = talkErrorText('no-speech'); return; }
    const { missing, extra } = diffWords(tw, hw);
    if (missing.length === 0 && extra.length <= 1) {
      resEl.className = 'tres tres-ok';
      resEl.textContent = '✅ صح! نطقك مطابق للجملة. سمعتك بتقول: “' + heard + '”';
    } else {
      const okRatio = (tw.length - missing.length) / Math.max(1, tw.length);
      const why = [];
      if (missing.length) why.push('الكلمات دي ناقصة أو متنطقتش صح: ' + missing.join('، '));
      if (extra.length > 1) why.push('زودت كلمات مش في الجملة: ' + extra.join('، '));
      resEl.className = 'tres ' + (okRatio >= 0.7 ? 'tres-near' : 'tres-err');
      resEl.innerHTML = (okRatio >= 0.7 ? '🟡 قريب، بس مش مظبوطة' : '❌ غلط') +
        ' — سمعتك بتقول: “' + heard + '”<br>السبب: ' + (why.join(' — ') || 'الترتيب مختلف') +
        '.<span class="retry">اسمعها تاني من ▶ وجرب من الأول</span>';
    }
  };
  rec.onerror = (ev) => { done(); if (!got) { resEl.className = 'tres tres-err'; resEl.textContent = talkErrorText(String(ev.error || '')); } };
  rec.onend = () => { done(); if (!got && resEl.textContent.includes('بسمعك')) { resEl.className = 'tres tres-err'; resEl.textContent = talkErrorText('no-speech'); } };
  try { rec.start(); } catch (e) { done(); resEl.className = 'tres tres-err'; resEl.textContent = 'المتصفح ده مش بيدعم التعرف على الصوت. جرب كروم.'; }
}

/* ---------- التقدم ---------- */
let doneBits = '';
try { doneBits = localStorage.getItem('progress.v1') || ''; } catch (e) {}
const doneSet = new Set();
for (let i = 0; i < doneBits.length; i++) if (doneBits[i] === '1') doneSet.add(i);

function saveProgress() {
  const arr = [];
  for (let i = 0; i < S.length; i++) arr.push(doneSet.has(i) ? '1' : '0');
  try { localStorage.setItem('progress.v1', arr.join('')); } catch (e) {}
  updateProg();
}

function updateProg() {
  const el = document.getElementById('prog');
  if (el) el.textContent = doneSet.size + ' / 6000';
}

/* ---------- صف الجملة (بطاقة) ---------- */
function sentenceRow(i) {
  const wrap = document.createElement('div');
  wrap.className = 'roww' + (doneSet.has(i) ? ' done' : '');

  const row = document.createElement('div');
  row.className = 'row';

  const meta = document.createElement('div');
  meta.className = 'row-meta';
  meta.innerHTML = '<span class="num">' + (i + 1) + '</span><span class="emoji" aria-hidden="true">' + pickEmoji(S[i][0]) + '</span>';

  const txt = document.createElement('div');
  txt.className = 'text';
  txt.innerHTML = '<div class="en" dir="ltr"></div><div class="ar"></div>';
  txt.querySelector('.en').textContent = S[i][0];
  txt.querySelector('.ar').textContent = S[i][1];

  const actions = document.createElement('div');
  actions.className = 'row-actions';

  const play = document.createElement('button');
  play.type = 'button'; play.className = 'play'; play.setAttribute('aria-label', 'اسمع الجملة'); play.textContent = '▶';
  play.onclick = (e) => { e.stopPropagation(); speak(S[i][0]); };

  const talk = document.createElement('button');
  talk.type = 'button'; talk.className = 'talk'; talk.setAttribute('aria-label', 'قول الجملة'); talk.textContent = '🎤';

  actions.appendChild(play);
  actions.appendChild(talk);

  row.appendChild(meta);
  row.appendChild(txt);
  row.appendChild(actions);

  const res = document.createElement('div');
  res.style.display = 'none';

  talk.onclick = (e) => {
    e.stopPropagation();
    res.style.display = '';
    startTalk(i, res, talk);
  };

  row.onclick = () => {
    if (doneSet.has(i)) doneSet.delete(i);
    else doneSet.add(i);
    wrap.classList.toggle('done', doneSet.has(i));
    saveProgress();
  };

  wrap.appendChild(row);
  wrap.appendChild(res);
  return wrap;
}

/* ---------- الوحدات ---------- */
function buildUnits() {
  const host = document.getElementById('units');
  if (!host) return;
  const count = Math.ceil(S.length / 100);
  for (let u = 0; u < count; u++) {
    const det = document.createElement('details');
    det.className = 'unit p' + (u % 6);
    const start = u * 100, end = Math.min(start + 100, S.length);
    const sum = document.createElement('summary');
    sum.innerHTML = '<img class="uthumb" src="' + UNIT_IMGS[u % UNIT_IMGS.length] + '" alt="">' +
      '<span class="utitle">الوحدة ' + (u + 1) + '<small>جملة ' + (start + 1) + ' – ' + end + '</small></span>';
    det.appendChild(sum);
    let built = false;
    det.addEventListener('toggle', () => {
      if (det.open && !built) {
        built = true;
        const frag = document.createDocumentFragment();
        for (let i = start; i < end; i++) frag.appendChild(sentenceRow(i));
        det.appendChild(frag);
      }
    });
    host.appendChild(det);
  }
}

/* ---------- الجرامر ---------- */
function grammarBody(g) {
  const body = document.createElement('div');
  body.className = 'gbody';
  const p = document.createElement('p');
  p.textContent = g.e;
  body.appendChild(p);

  const lab = document.createElement('p');
  lab.className = 'glabel';
  lab.textContent = 'أمثلة';
  body.appendChild(lab);

  g.x.forEach(ex => {
    const d = document.createElement('div');
    d.className = 'gx';
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'play'; b.textContent = '▶'; b.setAttribute('aria-label', 'اسمع المثال');
    b.onclick = (e) => { e.stopPropagation(); speak(ex[0]); };
    const t = document.createElement('div');
    t.className = 'text';
    t.innerHTML = '<div class="en" dir="ltr"></div><div class="ar"></div>';
    t.querySelector('.en').textContent = ex[0];
    t.querySelector('.ar').textContent = ex[1];
    d.appendChild(b);
    d.appendChild(t);
    body.appendChild(d);
  });

  const quiz = document.createElement('div');
  quiz.className = 'quiz';
  const qb = document.createElement('b');
  qb.textContent = 'تمرين';
  quiz.appendChild(qb);
  const ul = document.createElement('ul');
  g.q.forEach(q => {
    const li = document.createElement('li');
    li.textContent = q;
    ul.appendChild(li);
  });
  quiz.appendChild(ul);
  body.appendChild(quiz);
  return body;
}

function buildGrammar() {
  const host = document.getElementById('grammar');
  if (!host) return;
  G.forEach(g => {
    const det = document.createElement('details');
    det.className = 'unit pg';
    const sum = document.createElement('summary');
    const sp = document.createElement('span');
    sp.className = 'gt';
    sp.textContent = g.t;
    sum.appendChild(sp);
    det.appendChild(sum);
    let built = false;
    det.addEventListener('toggle', () => {
      if (det.open && !built) {
        built = true;
        det.appendChild(grammarBody(g));
      }
    });
    host.appendChild(det);
  });
}

/* ---------- الخطة ---------- */
const PLAN_KEY = 'plan.v1';
let months = 12;
try {
  const v = parseInt(localStorage.getItem(PLAN_KEY) || '12', 10);
  if (v >= 1 && v <= 36) months = v;
} catch (e) {}
let curWeek = 1;

function weeksFor(mo) { return Math.max(1, Math.round(mo * 13 / 3)); }

function planFor(mo) {
  const weeks = weeksFor(mo);
  const studyDays = weeks * 6;
  const perDay = Math.ceil(S.length / studyDays);
  const weekTopics = Array.from({ length: weeks }, () => []);
  for (let i = 0; i < G.length; i++) {
    weekTopics[Math.min(weeks - 1, Math.floor(i * weeks / G.length))].push(i);
  }
  const topicDay = new Map();
  weekTopics.forEach(topics => {
    const tw = topics.length;
    topics.forEach((ti, k) => topicDay.set(ti, Math.min(6, Math.round((k + 1) * 6 / (tw + 1)))));
  });
  return { weeks, studyDays, perDay, weekTopics, topicDay };
}

function dayRange(gsd, perDay) {
  const start = (gsd - 1) * perDay;
  if (start >= S.length) return null;
  return [start + 1, Math.min(start + perDay, S.length)];
}

function renderPlan() {
  const plan = planFor(months);
  if (curWeek > plan.weeks) curWeek = plan.weeks;

  // chips
  const chips = document.getElementById('chips');
  if (!chips) return;
  chips.innerHTML = '';
  [3, 6, 9, 12].forEach(m => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip' + (months === m ? ' chip-on' : '');
    b.textContent = m + ' شهور';
    b.onclick = () => setMonths(m);
    chips.appendChild(b);
  });

  const cust = document.createElement('span');
  cust.className = 'custom';
  const inp = document.createElement('input');
  inp.type = 'number'; inp.min = '1'; inp.max = '36'; inp.placeholder = 'مخصص';
  inp.setAttribute('aria-label', 'عدد شهور مخصص');
  const cb = document.createElement('button');
  cb.type = 'button';
  cb.className = 'chip' + (![3,6,9,12].includes(months) ? ' chip-on' : '');
  cb.textContent = 'قسّم';
  const apply = () => {
    const v = parseInt(inp.value, 10);
    if (v >= 1 && v <= 36) setMonths(v);
  };
  cb.onclick = apply;
  inp.onkeydown = (e) => { if (e.key === 'Enter') apply(); };
  cust.appendChild(inp);
  cust.appendChild(cb);
  chips.appendChild(cust);

  // summary
  const sum = document.getElementById('plsum');
  if (sum) {
    sum.innerHTML =
      '<span><b>' + plan.weeks + '</b> أسبوع</span>' +
      '<span><b>' + plan.studyDays + '</b> يوم مذاكرة</span>' +
      '<span><b>' + plan.perDay + '</b> جملة / يوم</span>' +
      '<span><b>' + (plan.weekTopics[0].length || 1) + '</b> قاعدة / أسبوع تقريباً</span>';
  }

  // week select
  const sel = document.getElementById('wsel');
  if (sel) {
    sel.innerHTML = '';
    for (let w = 1; w <= plan.weeks; w++) {
      const o = document.createElement('option');
      o.value = String(w);
      o.textContent = 'الأسبوع ' + w;
      sel.appendChild(o);
    }
    sel.value = String(curWeek);
  }

  const wprev = document.getElementById('wprev');
  const wnext = document.getElementById('wnext');
  if (wprev) wprev.disabled = curWeek <= 1;
  if (wnext) wnext.disabled = curWeek >= plan.weeks;

  // days
  const days = document.getElementById('days');
  if (!days) return;
  days.innerHTML = '';
  const topicsThisWeek = plan.weekTopics[curWeek - 1] || [];

  for (let d = 0; d < 7; d++) {
    const card = document.createElement('div');

    if (d === 6) {
      card.className = 'day rest';
      card.innerHTML =
        '<div class="day-head"><span class="day-num">اليوم 7</span><span class="day-tag">راحة</span></div>' +
        '<p class="rest-msg">راجع اللي فات لو حابب · استريح</p>';
      days.appendChild(card);
      continue;
    }

    card.className = 'day';
    const gsd = (curWeek - 1) * 6 + d + 1;
    const range = dayRange(gsd, plan.perDay);

    const head = document.createElement('div');
    head.className = 'day-head';
    head.innerHTML = '<span class="day-num">اليوم ' + (d + 1) + '</span><span class="day-tag">مذاكرة</span>';
    card.appendChild(head);

    if (range) {
      const det = document.createElement('details');
      det.className = 'dsents';
      const sm = document.createElement('summary');
      sm.className = 'dsent';
      sm.innerHTML = 'الجمل ' + range[0] + ' – ' + range[1] +
        ' <small>(' + (range[1] - range[0] + 1) + ' جملة)</small>';
      det.appendChild(sm);

      let sBuilt = false;
      det.addEventListener('toggle', () => {
        if (det.open && !sBuilt) {
          sBuilt = true;
          const box = document.createElement('div');
          box.className = 'day-sents';
          const frag = document.createDocumentFragment();
          for (let i = range[0] - 1; i < range[1]; i++) frag.appendChild(sentenceRow(i));
          box.appendChild(frag);
          det.appendChild(box);
        }
      });
      card.appendChild(det);
    } else {
      const s = document.createElement('p');
      s.className = 'dsent';
      s.style.margin = '0';
      s.textContent = 'مراجعة عامة — خلصت الجمل';
      card.appendChild(s);
    }

    topicsThisWeek.filter(ti => plan.topicDay.get(ti) === d + 1).forEach(ti => {
      const det = document.createElement('details');
      det.className = 'dgram';
      const sm = document.createElement('summary');
      sm.textContent = G[ti].t;
      det.appendChild(sm);
      let built = false;
      det.addEventListener('toggle', () => {
        if (det.open && !built) {
          built = true;
          det.appendChild(grammarBody(G[ti]));
        }
      });
      card.appendChild(det);
    });

    days.appendChild(card);
  }
}

function setMonths(m) {
  months = m;
  curWeek = 1;
  try { localStorage.setItem(PLAN_KEY, String(m)); } catch (e) {}
  renderPlan();
}

/* ---------- البحث ---------- */
function buildSearch() {
  const inp = document.getElementById('search');
  const host = document.getElementById('results');
  if (!inp || !host) return;
  let timer = null;
  inp.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const v = inp.value.trim().toLowerCase();
      host.innerHTML = '';
      if (v.length < 2) return;
      const out = [];
      for (let i = 0; i < S.length && out.length < 50; i++) {
        if (S[i][0].toLowerCase().includes(v) || S[i][1].includes(v)) out.push(i);
      }
      const h = document.createElement('div');
      h.className = 'results-title';
      h.textContent = out.length ? 'نتائج البحث (' + out.length + ')' : 'مفيش نتائج';
      host.appendChild(h);
      if (!out.length) return;
      const box = document.createElement('div');
      box.className = 'unit';
      const frag = document.createDocumentFragment();
      out.forEach(i => frag.appendChild(sentenceRow(i)));
      box.appendChild(frag);
      host.appendChild(box);
    }, 200);
  });
}

/* ---------- تشغيل ---------- */
document.getElementById('wprev').onclick = () => {
  if (curWeek > 1) { curWeek--; renderPlan(); }
};
document.getElementById('wnext').onclick = () => {
  const p = planFor(months);
  if (curWeek < p.weeks) { curWeek++; renderPlan(); }
};
document.getElementById('wsel').onchange = (e) => {
  curWeek = parseInt(e.target.value, 10);
  renderPlan();
};

initTabs();
buildUnits();
buildGrammar();
buildSearch();
renderPlan();
updateProg();
