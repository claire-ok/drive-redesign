/* Drive Handoff · Redesign Story
   Press Space (or → / PageDown) to advance, ← to go back. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

/* ---------------- engine ---------------- */
let FAST = false, TOK = 0;
const ABORT = Symbol('abort');
function wait(ms) {
  const t = TOK;
  if (FAST) return Promise.resolve().then(() => { if (t !== TOK) throw ABORT; });
  return new Promise(r => setTimeout(r, ms)).then(() => { if (t !== TOK) throw ABORT; });
}
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
function tween(el, prop, to, ms) {
  if (FAST) { el[prop] = to; return Promise.resolve(); }
  const t = TOK, from = el[prop], t0 = performance.now();
  return new Promise((res, rej) => {
    const f = now => {
      if (t !== TOK) return rej(ABORT);
      const k = Math.min(1, (now - t0) / ms);
      el[prop] = from + (to - from) * ease(k);
      k < 1 ? requestAnimationFrame(f) : res();
    };
    requestAnimationFrame(f);
  });
}
function offsetIn(el, root) { let x = 0, y = 0, n = el; while (n && n !== root) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } return { x, y, w: el.offsetWidth, h: el.offsetHeight }; }

/* ---------------- icons ---------------- */
const SPARK = `<svg class="spark" viewBox="0 0 24 24"><path fill="url(#gsp)" d="M12 1.5c.4 5.6 4.9 10.1 10.5 10.5-5.6.4-10.1 4.9-10.5 10.5C11.6 16.9 7.1 12.4 1.5 12 7.1 11.6 11.6 7.1 12 1.5z"/></svg>`;
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="gsp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4285f4"/><stop offset=".55" stop-color="#9b72cb"/><stop offset="1" stop-color="#d96570"/></linearGradient></defs></svg>`);
const ARROW = (fill = '#000', stroke = '#fff') => `<svg viewBox="0 0 28 28"><path d="M5 2.5v20.2l5.3-5 3.6 8.1 3.4-1.5-3.6-7.9h7.3z" fill="${fill}" stroke="${stroke}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const FAV = {
  drive: `<svg class="fav" viewBox="0 0 16 16"><path d="M5.3 1.5h5.4L16 10.7l-2.7 4.6z" fill="#fbbc04"/><path d="M5.3 1.5L0 10.7l2.7 4.6L8 6.1z" fill="#34a853"/><path d="M2.7 15.3h10.6L16 10.7H5.3z" fill="#4285f4"/></svg>`,
  gmail: `<svg class="fav" viewBox="0 0 16 16"><rect x="1" y="3" width="14" height="10.5" rx="1.6" fill="#fff" stroke="#ea4335" stroke-width="1.4"/><path d="M1.8 4l6.2 4.6L14.2 4" fill="none" stroke="#ea4335" stroke-width="1.6"/></svg>`,
  slack: `<svg class="fav" viewBox="0 0 16 16"><rect x="6" y="1" width="2.6" height="14" rx="1.3" fill="#36c5f0"/><rect x="1" y="6" width="14" height="2.6" rx="1.3" fill="#2eb67d"/><rect x="9.6" y="1" width="2.6" height="14" rx="1.3" fill="#ecb22e" opacity=".9"/><rect x="1" y="9.6" width="14" height="2.6" rx="1.3" fill="#e01e5a" opacity=".9"/></svg>`
};
const FOLDER = `<svg class="fold" viewBox="0 0 20 16"><path d="M1.5 2.5a1 1 0 0 1 1-1h5l2 2h8a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z" fill="none" stroke="#444746" stroke-width="1.6"/></svg>`;
const PDF = `<span class="pdf">PDF</span>`;

/* ---------------- Gemini content ---------------- */
const CHAT = [
  { u: "I'm presenting my Google Drive redesign. Can you sum up what my research covered?",
    b: `<p>Sure. Your research followed one question: <b>what happens after a file is shared?</b> Here's the scope at a glance.</p>
    <div class="ig">
      <div class="lab">Research at a glance</div>
      <div class="grid4">
        <div class="stat-c"><b>4</b><span>people interviewed</span></div>
        <div class="stat-c bg-peach"><b>3</b><span>people in lo-fi test</span></div>
        <div class="stat-c bg-mint"><b>3</b><span>people in mid-fi test</span></div>
        <div class="stat-c"><b>3</b><span>apps audited</span><small>Google Drive · Dropbox · OneDrive</small></div>
      </div>
      <div class="grid2 mt">
        <div class="box"><div class="lab">Target user</div><h4>Small-team collaborators</h4><p>Students and early-career professionals who share and receive project files through Google Drive. Client handoffs are the hardest case.</p></div>
        <div class="box"><div class="lab">Out of scope</div><ul><li>Deleting duplicate files</li><li>Redesigning all of Google Drive</li><li>A working Drive integration (prototype only)</li></ul></div>
      </div>
    </div>` },
  { u: "What did the interviews tell me?",
    b: `<p>Four people who share and receive project files in small teams. <b>Every one of them confirmed the missing context lived outside Drive.</b></p>
    <div class="ig">
      <div class="lab">User interviews · 4 people</div>
      <div class="grid4">
        <div class="person bg-blue"><div class="role">Junior UI/UX Designer</div><div class="typ">PDF files handoff</div><q>It is sometimes confusing which is new between majority of files got shared earlier.</q><div class="pain">Couldn't tell newly shared PDFs from earlier ones.</div></div>
        <div class="person bg-peach"><div class="role">Graduate Student · Freelancer</div><div class="typ">Design files, PDF handoff</div><q>Only thing that I can recognize the file is the name and date to organize versions.</q><div class="pain">Feedback arrived as a separate text.</div></div>
        <div class="person bg-mint"><div class="role">Project Manager</div><div class="typ">PDF files handoff</div><q>The biggest issue is when the receiving team doesn't know that something has changed after approval.</q><div class="pain">Missed changes after approval.</div></div>
        <div class="person bg-pink"><div class="role">Brand Designer · small team</div><div class="typ">Multiple formats, client handoffs</div><q>We often have a lot of duplicated files, which we cannot delete because we're not sure.</q><div class="pain">Clients emailed to find assets.</div></div>
      </div>
      <div class="lab mt">Where the handoff slows down</div>
      <div class="flow"><span class="n">Open the shared files</span><span class="arr">→</span><span class="n">Check filenames, dates and versions</span><span class="arr">→</span><span class="n">Do I know which file to use?</span><span class="no">NO →</span><span class="n bad">Ask the sender in Slack or email</span><span class="arr">→</span><span class="n bad2">Return to Drive with the reply</span><span class="loop">↻</span></div>
    </div>` },
  { u: "Doesn't Drive already have features for this?",
    b: `<p>It does. <b>Drive already holds the right information</b> — the gap is where it lives: inside each file, so a recipient has to open every file to find it.</p>
    <div class="ig">
      <div class="lab">Existing features vs. this concept</div>
      <div class="grid3">
        <div class="feat"><div class="t">Comments &amp; @mentions</div>Threads and assigned tasks inside a file.<div class="gap">Gap for a handoff</div>Visible only after opening each file.</div>
        <div class="feat"><div class="t">File approvals</div>Formal approval workflows in eligible plans.<div class="gap">Gap for a handoff</div>No sign in the list that a file changed after approval.</div>
        <div class="feat"><div class="t">Version history</div>Review previous versions and activity.<div class="gap">Gap for a handoff</div>You must already suspect a change to go looking.</div>
        <div class="feat"><div class="t">Sharing notifications</div>Email when files are shared, with an optional message.<div class="gap">Gap for a handoff</div>The message stays in the inbox, apart from the files.</div>
        <div class="feat"><div class="t">Shared with me</div>Files shared by others, with owners and dates.<div class="gap">Gap for a handoff</div>Shows who and when — not why, what changed or what's next.</div>
        <div class="feat hi"><div class="t">This concept</div><b>Where it lives:</b> in the list, on the group of files.<br><b>What changes:</b> tags, deadline, note and what changed are readable before any file is opened.</div>
      </div>
      <div class="lab mt">Competitor audit · Google Drive, Dropbox, OneDrive</div>
      <h4>Sharing differs between the three. Receiving does not.</h4>
      <div class="flow" style="margin-top:8px"><span class="n">Open the shared files</span><span class="arr">→</span><span class="n">Check filenames, dates and versions</span><span class="arr">→</span><span class="n">Still unsure</span><span class="arr">→</span><span class="n bad">Ask the sender in Slack or email</span></div>
    </div>` },
  { u: "So how did I define the problem?",
    b: `<p>Your problem statement got sharper after the interviews.</p>
    <div class="ig">
      <div class="lab">Problem definition</div>
      <div class="v1"><b>v1</b> · Successfully sharing a file does not necessarily mean the recipient understands which document to use, its current status, or what actions to take next.</div>
      <div class="v2"><div class="lab blue">v2 · after interviews</div>When several files arrive together, small-team recipients can't tell which file needs them, what changed, or what to do next without opening each file or asking the sender in another app.</div>
    </div>
    <div class="ig">
      <div class="hmw"><b>How might we</b> help recipients find the right files, understand why they were shared, and see what changed?</div>
      <div class="grid3">
        <div class="col box"><h5>File identification</h5><p>Checked dates and asked teammates to confirm versions.</p><div class="arrow">↓</div><div class="sol">Group files by task</div><p>Files shared together stay together, under who sent them and why.</p></div>
        <div class="col box"><h5>Handoff communication</h5><p>Requests and review notes lived in Slack, away from the files.</p><div class="arrow">↓</div><div class="sol">Keep instructions with the files</div><p>One short note for the group; a note on one file only when it differs.</p></div>
        <div class="col box"><h5>Status awareness</h5><p>Recipients missed changes after approval.</p><div class="arrow">↓</div><div class="sol">Show what needs another look</div><p>Tags that tell <i>Edited after approval</i> apart from <i>Review requested</i>.</p></div>
      </div>
    </div>` },
  { u: "And what did testing change?",
    b: `<p>Each session counted what people <b>did and asked</b>, not only which option they preferred. Two behaviours showed up in every session.</p>
    <div class="ig">
      <div class="lab">Usability tests · lo-fi and mid-fi · 3 people each</div>
      <div class="shots">
        <figure><img src="img/midfi-sender-note.png" alt="Mid-fi sender: note with mentions and checklist"><figcaption>Sender · note and checklist</figcaption></figure>
        <figure><img src="img/midfi-receiver-list.png" alt="Mid-fi receiver: shared file list"><figcaption>Receiver · file list</figcaption></figure>
        <figure><img src="img/midfi-receiver-panel.png" alt="Mid-fi receiver: file panel with note"><figcaption>Receiver · file panel</figcaption></figure>
      </div>
      <div class="shots-cap">Mid-fi prototype used in testing · Nov. 25–29, 2026</div>
      <table class="tbl">
        <tr><th>Behaviour</th><th>Lo-fi</th><th>Mid-fi</th><th>Hi-fi change</th></tr>
        <tr><td>Asked where a tag came from</td><td class="c">3 of 3</td><td class="c">3 of 3</td><td>Tags are typed by the sender in the share dialog; the panel shows who they're from.</td></tr>
        <tr><td>Asked how a sender adds and keeps tags</td><td class="c">3 of 3</td><td class="c">3 of 3</td><td>A Notion-style tag field beside Deadline: type a word, or pick an existing tag.</td></tr>
      </table>
      <div class="grid3 mt">
        <div class="box ins"><div class="lab">Insight 1 · Trust</div><h4>A tag is only useful when you know who left it.</h4></div>
        <div class="box ins"><div class="lab">Insight 2 · Control</div><h4>People want their own done state, but not a risky one.</h4></div>
        <div class="box ins"><div class="lab">Insight 3 · Granularity</div><h4>Instructions belong to the group, exceptions to the file.</h4></div>
      </div>
    </div>` },
  { u: "What did I change after the mid-fi test?",
    b: `<p>Each piece of mid-fi feedback pointed to a decision. Here's what the hi-fi design finally did.</p>
    <div class="ig">
      <div class="lab">Mid-fi feedback → hi-fi decisions</div>
      <div class="grid3 dec">
        <div><q>The toggle may get clicked by mistake.</q><div class="from"><span class="tiny">At mid-fi</span>Remove the toggle</div><div class="to"><span class="tiny">Final in hi-fi</span><b>Keep it, inside the open panel</b></div></div>
        <div><q>The note has a checklist, so no toggle needed.</q><div class="from"><span class="tiny">At mid-fi</span>Read-only “1/2 done”</div><div class="to"><span class="tiny">Final in hi-fi</span><b>No progress in the list</b></div></div>
        <div><q>The note says it all, hide access.</q><div class="from" style="background:#c9f1dc"><span class="tiny">At mid-fi</span>Keep, make it quieter</div><div class="to"><span class="tiny">Final in hi-fi</span><b>Grey text with an icon</b></div></div>
      </div>
    </div>` },
  { u: "Great. Can you show me the redesign?",
    b: `<p>Here's the hi-fi prototype. It starts with how a handoff works in Drive today, then walks through the redesign — sender first, then the receiver.</p>
    <div class="linkcard" id="protoLink">
      <div class="lc-ico">${FAV.drive.replace('class="fav"', 'style="width:26px;height:26px"')}</div>
      <div><div class="lc-t">Drive handoff · Hi-fi prototype</div><div class="lc-s">Desktop walkthrough · Mobile screens</div></div>
      <div class="lc-go">Open prototype ↗</div>
    </div>` }
];

function chatReset() {
  const log = $('#gLog');
  $$('.msg', log).forEach(m => m.remove());
  $('#gHello').classList.remove('gone');
  $('#gScroll').scrollTop = 0;
  $('#gemini').className = 'scene on';
}
async function chatTurn(i) {
  const c = CHAT[i], log = $('#gLog'), sc = $('#gScroll');
  $('#gHello').classList.add('gone');
  const u = h(`<div class="msg user"><div class="bubble">${c.u}</div></div>`);
  log.appendChild(u);
  if (!FAST) u.getBoundingClientRect();
  u.classList.add('in');
  const target = () => Math.max(0, u.offsetTop - 12);
  await tween(sc, 'scrollTop', target(), 700);
  await wait(250);
  const b = h(`<div class="msg bot thinking">${SPARK}<div class="bot-body"><span class="thinktxt">Thinking…</span></div></div>`);
  log.appendChild(b);
  if (!FAST) b.getBoundingClientRect();
  b.classList.add('in');
  await wait(900);
  b.classList.remove('thinking');
  const body = $('.bot-body', b);
  body.innerHTML = c.b;
  body.style.opacity = FAST ? 1 : 0;
  body.style.transition = 'opacity .5s ease';
  if (!FAST) { body.getBoundingClientRect(); body.style.opacity = 1; }
  const fit = b.offsetTop + b.offsetHeight - (sc.clientHeight - 150);
  await tween(sc, 'scrollTop', Math.max(target(), fit), FAST ? 0 : 900);
}

/* ---------------- Mac device ---------------- */
function buildMac(id, tabs) {
  const mac = h(`<div class="mac hidden-up" id="${id}">
    <div class="lid"><div class="notch"></div><div class="screen">
      <div class="menubar"><b>Chrome</b><span>File</span><span>Edit</span><span>View</span><span>History</span><span>Bookmarks</span><span>Profiles</span><span>Tab</span><span>Window</span><span>Help</span>
        <div class="r"><span class="dot"></span><span>Mon Dec 15</span><span>9:41 AM</span></div></div>
      <div class="chrome">
        <div class="tabs"><div class="lights"><i></i><i></i><i></i></div>${tabs.map(t => `<div class="tab" data-k="${t.k}">${FAV[t.fav]}<span class="tt">${t.title}</span><span class="x">✕</span></div>`).join('')}</div>
        <div class="toolbar">
          <svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg><svg viewBox="0 0 24 24" style="opacity:.4"><path d="M9 6l6 6-6 6"/></svg><svg viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.1-5M19 4v4h-4"/></svg>
          <div class="omni"><svg viewBox="0 0 24 24" style="width:16px;height:16px"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/></svg><span class="host"></span><span class="path"></span></div>
          <svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z"/></svg><div class="tbav">Y</div>
        </div>
        <div class="viewport"></div>
      </div>
      <div class="cursor">${ARROW()}</div>
    </div></div>
    <div class="base"></div>
  </div>`);
  mac._tabs = tabs;
  return mac;
}
const TAB_Y = 24 + 22;
const tabX = (mac, k) => 86 + mac._tabs.findIndex(t => t.k === k) * 230 + 110;
const CY = 24 + 97; // content top inside screen

function setTab(mac, k) {
  const t = mac._tabs.find(t => t.k === k);
  $$('.tab', mac).forEach(e => e.classList.toggle('active', e.dataset.k === k));
  $$('.viewport > .app', mac).forEach(a => a.classList.toggle('on', a.dataset.k === k));
  $('.omni .host', mac).textContent = t.host; $('.omni .path', mac).textContent = t.path;
}
function setTabTitle(mac, k, title, path) {
  $(`.tab[data-k="${k}"] .tt`, mac).textContent = title;
  const t = mac._tabs.find(t => t.k === k); if (path) t.path = path;
  if ($(`.tab[data-k="${k}"]`, mac).classList.contains('active')) $('.omni .path', mac).textContent = t.path;
}
function cursorTo(mac, x, y, ms = 750) {
  const c = $('.cursor', mac);
  c.classList.add('on');
  c.style.transitionDuration = FAST ? '0s' : ms + 'ms, .3s';
  c.style.transform = `translate(${x - 5}px, ${y - 3}px)`;
  c._x = x; c._y = y;
  return wait(ms + 40);
}
async function click(mac, x, y, ms) {
  await cursorTo(mac, x, y, ms);
  if (!FAST) { const r = h(`<div class="ripple" style="left:${x}px;top:${y}px"></div>`); $('.screen', mac).appendChild(r); setTimeout(() => r.remove(), 700); }
  await wait(180);
}
function hideCursor(mac) { $('.cursor', mac).classList.remove('on'); }

function setMacScale() {
  const wrap = $('#macWrap'); if (!wrap) return;
  const W = innerWidth * 0.93, H = wrap.clientHeight - 6;
  const ms = Math.min(W / 1740, H / 1076);
  $$('.mac', wrap).forEach(m => { m.style.setProperty('--ms', ms); m.style.top = Math.max(0, (H - 1076 * ms) / 2) + 'px'; });
}
addEventListener('resize', setMacScale);
function macState(mac, s) { mac.classList.remove('hidden-up', 'show', 'recede', 'hidden-over', 'away'); mac.classList.add(s); }

/* ---------- Mac 1 apps: today's Drive, Gmail, Slack ---------- */
const OLD_ROWS = [
  { sec: 'Earlier this week' },
  { id: 'q4a', ic: PDF, n: 'Q4 report.pdf', who: ['ja', 'JA', 'Jane A.'], d: 'Dec 9, 2026', s: '1.2 MB' },
  { id: 'bud', ic: PDF, n: 'Budget 2027.pdf', who: ['ja', 'JA', 'Jane A.'], d: 'Dec 9, 2026', s: '48 KB' },
  { ic: PDF, n: 'Brand guide.pdf', who: ['ay', 'AY', 'Ami Y.'], d: 'Dec 9, 2026', s: '3.4 MB' },
  { ic: FOLDER, n: 'Logo pack', who: ['ay', 'AY', 'Ami Y.'], d: 'Dec 9, 2026', s: '—' },
  { sec: 'Last week' },
  { id: 'q4b', ic: PDF, n: 'Q4 report.pdf', who: ['ja', 'JA', 'Jane A.'], d: 'Dec 6, 2026', s: '1.1 MB' },
  { ic: PDF, n: 'Budget 2027 (draft).pdf', who: ['ja', 'JA', 'Jane A.'], d: 'Dec 6, 2026', s: '46 KB' },
  { ic: FOLDER, n: 'Design reviews', who: ['lk', 'LK', 'Leo K.'], d: 'Dec 3, 2026', s: '—' },
  { ic: PDF, n: 'Q4 report_v2.pdf', who: ['lk', 'LK', 'Leo K.'], d: 'Dec 2, 2026', s: '1.1 MB' },
];
function oldDrive() {
  return `<div class="app" data-k="drive"><img src="img/R1.png" alt="" style="position:absolute;left:0;top:0;width:1512px;height:861px" draggable="false">
    <div class="od">
      <div class="od-chips"><span class="od-chip">Type</span><span class="od-chip">People</span><span class="od-chip">Modified</span><span class="od-chip">Source</span></div>
      <div class="od-head"><span>Name</span><span>Shared by</span><span id="odDateH">Date shared ↓</span><span>File size</span><span></span></div>
      ${OLD_ROWS.map(r => r.sec ? `<div class="od-sec">${r.sec}</div>` :
        `<div class="od-row" ${r.id ? `id="od-${r.id}"` : ''}><span class="nm">${r.ic}${r.n}</span><span class="who"><span class="av ${r.who[0]}">${r.who[1][0]}</span>${r.who[2]}</span><span class="d">${r.d}</span><span class="s">${r.s}</span><span class="kebab">⋮</span></div>`).join('')}
    </div></div>`;
}
const GM_ROWS = [
  ['Calendar', 'Invitation: Q4 review sync @ Thu Dec 18', '10:00am – 10:30am (EST) · Jane A., Leo K., Ami Y.', '9:12 AM', 1],
  ['Leo K.', 'Re: Design reviews', 'Added my comments on board 2, can we go over them…', '8:40 AM', 1],
  ['Team Digest', 'Your weekly summary', '12 updates in Studio this week', 'Dec 14', 0],
  ['Ami Y.', 'Client call moved to Thursday', 'FYI, they asked to push the call by a day…', 'Dec 14', 0],
  ['Jane A.', 'Lunch Friday?', 'Booking a table for the team, let me know…', 'Dec 13', 0],
  ['Calendar', 'Updated invitation: Brand sync', 'This event has been changed', 'Dec 13', 0],
  ['Leo K.', 'Slides for design review', 'Draft is in the shared folder, take a look when…', 'Dec 12', 0],
  ['Studio Ops', 'Invoice #2041', 'Your invoice for December is ready', 'Dec 12', 0],
  ['Ami Y.', 'Re: Client feedback round 2', 'They liked option B but want the logo bigger…', 'Dec 11', 0],
  ['Team Digest', 'Your weekly summary', '9 updates in Studio this week', 'Dec 10', 0],
  ['Leo K.', 'Q4 numbers?', 'Did the totals change after approval? I can’t tell from the file…', 'Dec 10', 0],
  ['Calendar', 'Invitation: Budget check', 'Fri Dec 12 · 2pm – 2:30pm', 'Dec 10', 0],
  ['Jane A. (via Google Drive)', 'Q4 report.pdf', 'Jane A. shared a document with you — “Updated version, please check 🙏”', 'Dec 9', 0, 'gmA'],
  ['Jane A. (via Google Drive)', 'Budget 2027.pdf', 'Jane A. shared a file with you', 'Dec 9', 0],
  ['Ami Y. (via Google Drive)', 'Brand guide.pdf and 1 more', 'Ami Y. shared 2 items with you', 'Dec 9', 0],
  ['Leo K.', 'Re: Summary tab', 'I’ll take the summary tab once the numbers are final', 'Dec 8', 0],
  ['Studio Ops', 'Holiday schedule', 'The office will be closed Dec 24 – Jan 1', 'Dec 8', 0],
  ['Team Digest', 'Your weekly summary', '15 updates in Studio this week', 'Dec 7', 0],
  ['Jane A. (via Google Drive)', 'Q4 report.pdf', 'Jane A. shared a document with you — “Here’s the approved version”', 'Dec 6', 0, 'gmB'],
  ['Jane A. (via Google Drive)', 'Budget 2027 (draft).pdf', 'Jane A. shared a file with you', 'Dec 6', 0],
  ['Ami Y.', 'Logo options', 'Three directions attached, which one should we…', 'Dec 5', 0],
  ['Leo K. (via Google Drive)', 'Design reviews', 'Leo K. shared a folder with you', 'Dec 3', 0],
  ['Leo K. (via Google Drive)', 'Q4 report_v2.pdf', 'Leo K. shared a document with you', 'Dec 2', 0],
  ['Calendar', 'Invitation: Kickoff', 'Mon Dec 1 · 10am', 'Dec 1', 0],
  ['Team Digest', 'Your weekly summary', '11 updates in Studio this week', 'Nov 30', 0],
  ['Ami Y.', 'Moodboard', 'Pulled some references for the client…', 'Nov 28', 0],
  ['Studio Ops', 'Welcome to the Studio workspace', 'Here’s everything you need to get started', 'Nov 24', 0],
  ['Leo K.', 'Hello!', 'Excited to work together on this…', 'Nov 24', 0],
  ['Jane A.', 'Project brief', 'Attaching the brief for Q4…', 'Nov 21', 0],
  ['Calendar', 'Invitation: Weekly sync', 'Every Monday · 9:30am', 'Nov 20', 0],
];
function gmail() {
  return `<div class="app" data-k="gmail"><div class="gm">
    <div class="gm-top"><span style="font-size:22px;color:#444746;width:24px">☰</span><div class="gm-logo">${FAV.gmail.replace('class="fav"', 'style="width:30px;height:30px"')}<span>Gmail</span></div>
      <div class="gm-search"><svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:none;stroke:#444746;stroke-width:2"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>Search mail</div>
      <div class="r"><span class="tbav" style="width:32px;height:32px">Y</span></div></div>
    <div class="gm-side">
      <div class="gm-compose">✎ <span>Compose</span></div>
      <div class="gm-nav on">▣ <span>Inbox</span><span class="c">2</span></div>
      <div class="gm-nav">☆ <span>Starred</span></div><div class="gm-nav">◷ <span>Snoozed</span></div><div class="gm-nav">➤ <span>Sent</span></div><div class="gm-nav">▢ <span>Drafts</span><span class="c" style="font-weight:400">3</span></div><div class="gm-nav">⌄ <span>More</span></div>
    </div>
    <div class="gm-main">
      <div class="gm-tool"><span>☐ ▾</span><span>↻</span><span>⋮</span><span class="r">1–50 of 1,284 &nbsp; ‹ &nbsp; ›</span></div>
      <div class="gm-cats"><div class="gm-cat on">▣ Primary</div><div class="gm-cat">◈ Promotions</div><div class="gm-cat">◎ Social</div></div>
      <div class="gm-list">${GM_ROWS.map(r => `<div class="gm-row ${r[4] ? 'unread' : 'read'}" ${r[5] ? `id="${r[5]}"` : ''}><span class="chk">☐☆</span><span class="snd">${r[0]}</span><span class="sn"><span class="sub">${r[1]}</span> – ${r[2]}</span><span class="dt">${r[3]}</span></div>`).join('')}</div>
      <div class="gm-open" id="gmOpen">
        <div class="gm-subj">Q4 report.pdf <span class="lbl">Inbox ×</span></div>
        <div class="gm-from"><span class="av ja">J</span><div><b>Jane A. (via Google Drive)</b> <small>&lt;drive-shares-noreply&gt;</small><br><small>to me ▾</small></div><span class="when">Tue, Dec 9, 3:41 PM (6 days ago)</span></div>
        <div class="share-card">
          <div class="hd"><span class="av ja" style="width:32px;height:32px">J</span><span>Jane A. shared a document</span></div>
          <div class="note" id="gmNote">Updated version, please check 🙏</div>
          <div class="file">${PDF} Q4 report.pdf</div><br>
          <span class="btn">Open</span>
          <div class="foot">You have received this email because Jane A. shared a document with you from Google Drive.</div>
        </div>
      </div>
    </div></div></div>`;
}
const P = { ja: ['JA', '#2e7d32', 'Jane A.'], lk: ['LK', '#e8710a', 'Leo K.'], ay: ['AY', '#8e44ad', 'Ami Y.'], me: ['Y', '#0b57d0', 'You'] };
const skMsg = (p, time, text, extra = '', id = '') => `<div class="sk-m" ${id ? `id="${id}"` : ''}><div class="ava" style="background:${P[p][1]}">${P[p][0]}</div><div><span class="nm">${P[p][2]}</span><span class="tm">${time}</span><div class="tx">${text}</div>${extra}</div></div>`;
const skDiv = t => `<div class="sk-div"><span>${t}</span></div>`;
const CHANNEL = [
  skDiv('Monday, December 8'),
  skMsg('lk', '10:12 AM', 'Morning! Budget totals look a little off, will take another look later.'),
  skMsg('ay', '11:30 AM', 'Brand guide is up in Drive now.'),
  skDiv('Tuesday, December 9'),
  skMsg('ja', '3:42 PM', 'Uploaded a new Q4 report to Drive — only rows 12–20 changed after approval. <span class="men">@You</span> can you check those rows? Also please confirm the Budget 2027 totals by Sunday 🙏', '', 'skTarget'),
  skMsg('lk', '3:50 PM', 'I’ll update the summary tab.'),
  skMsg('ay', '4:05 PM', 'Logo pack is done too', `<div class="att">${FOLDER} logo-pack-final.zip</div>`),
  skDiv('Wednesday, December 10'),
  skMsg('lk', '9:20 AM', 'Anyone free for lunch?'),
  skMsg('ay', '9:31 AM', 'Client moved the call to Thursday.'),
  skMsg('ja', '1:05 PM', 'Reminder: design review slides by Friday.'),
  skDiv('Thursday, December 11'),
  skMsg('lk', '10:44 AM', 'Uploaded Q4 report_v2 to my folder, just in case.'),
  skMsg('ay', '11:02 AM', 'Which brand guide should I send, the Dec 5 one or the Dec 9 one?'),
  skMsg('ja', '11:15 AM', 'Dec 9 👍'),
  skDiv('Friday, December 12'),
  skMsg('lk', '4:30 PM', 'Have a good weekend everyone!'),
  skMsg('ay', '4:41 PM', '🎉'),
  skDiv('Today'),
  skMsg('ja', '9:02 AM', 'Morning all ☀️'),
  skMsg('lk', '9:15 AM', 'Summary tab updated.'),
].join('');
function slack(kind) {
  const side = `<div class="sk-side"><div class="sk-wsname">Studio ▾</div>
    <div class="sk-sec">▾ Channels</div>
    <div class="sk-item"><span class="hash">#</span>general</div>
    <div class="sk-item ${kind === 'old' ? 'on' : ''}" data-v="ch"><span class="hash">#</span>q4-review</div>
    <div class="sk-item"><span class="hash">#</span>brand</div>
    <div class="sk-item"><span class="hash">#</span>random</div>
    <div class="sk-sec">▾ Direct messages</div>
    <div class="sk-item ${kind === 'new' ? 'on' : ''}" data-v="dm"><span class="ava" style="background:${P.ja[1]}">J</span>Jane A.${kind === 'new' ? '' : ''}</div>
    <div class="sk-item"><span class="ava" style="background:${P.lk[1]}">L</span>Leo K.</div>
    <div class="sk-item"><span class="ava" style="background:${P.ay[1]}">A</span>Ami Y.</div></div>`;
  const comp = (ph) => `<div class="sk-comp"><div class="sk-fmt"><b>B</b><i>I</i><s>S</s><span>🔗</span><span>☰</span><span>≡</span><span>&lt;/&gt;</span></div><div class="sk-in"><span class="ph">${ph}</span></div><div class="sk-act"><span>＋</span><span>Aa</span><span>☺</span><span>@</span><span class="sk-send"><svg viewBox="0 0 16 16"><path d="M1 14.5L15 8 1 1.5l1.6 5.4L10 8l-7.4 1.1z"/></svg></span></div></div>`;
  const dmHist = kind === 'old'
    ? skDiv('Saturday, December 6') + skMsg('ja', '2:10 PM', 'Here’s the approved Q4 report, thanks for the quick turnaround!') + skMsg('me', '2:14 PM', 'Got it 👍')
    : skDiv('Saturday, December 6') + skMsg('ja', '2:10 PM', 'Q4 report is approved 🎉') + skMsg('me', '2:14 PM', 'Great!') + skDiv('Today');
  return `<div class="app" data-k="slack"><div class="sk">
    <div class="sk-top"><span style="opacity:.8">‹ ›</span><div class="sk-search">⌕ Search Studio</div></div>
    <div class="sk-rail"><div class="sk-ws">S</div>
      <div class="sk-ri on"><svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7v9H3z"/></svg></div>
      <div class="sk-ri"><svg viewBox="0 0 24 24"><path d="M4 5h16v11H8l-4 4z"/></svg></div>
      <div class="sk-ri"><svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/></svg></div></div>
    <div class="sk-body">${side}
      <div class="sk-main">
        <div class="sk-view ${kind === 'old' ? 'on' : ''}" data-v="ch"><div class="sk-head"><b># q4-review</b><span class="mem">👥 4</span></div>
          <div class="sk-msgs"><div class="sk-inner">${kind === 'old' ? CHANNEL : ''}</div></div>${comp('Message #q4-review')}</div>
        <div class="sk-view ${kind === 'new' ? 'on' : ''}" data-v="dm"><div class="sk-head"><span class="ava" style="width:24px;height:24px;border-radius:6px;background:${P.ja[1]};color:#fff;font:900 12px Lato;display:grid;place-items:center">J</span><b>Jane A.</b></div>
          <div class="sk-msgs"><div class="sk-inner">${dmHist}</div></div><div class="sk-typing">Jane A. is typing…</div>${comp('Message Jane A.')}</div>
      </div></div></div></div>`;
}
function skScrollEl(mac, v) { return $(`.sk-view[data-v="${v}"] .sk-msgs`, mac); }
function skToBottom(mac, v) { const m = skScrollEl(mac, v); m.style.overflow = 'hidden'; m.scrollTop = m.scrollHeight; }
function skView(mac, v) {
  $$('.sk-view', mac).forEach(e => e.classList.toggle('on', e.dataset.v === v));
  $$('.sk-item[data-v]', mac).forEach(e => e.classList.toggle('on', e.dataset.v === v));
}

/* annotations */
function addAnn(mac, id, el, opts = {}) {
  const vp = $('.viewport', mac), o = offsetIn(el, vp), pad = opts.pad ?? 4;
  const a = h(`<div class="ann ${opts.soft ? 'soft' : ''}" data-g="${id}" style="left:${o.x - pad + (opts.dx || 0)}px;top:${o.y + CY - pad}px;width:${(opts.w || o.w) + pad * 2}px;height:${o.h + pad * 2}px">${opts.tag ? `<div class="tag" style="${opts.tagPos}">${opts.num ? `<i>${opts.num}</i>` : ''}${opts.tag}</div>` : ''}</div>`);
  $('.screen', mac).appendChild(a);
  return a;
}
function showAnn(mac, g, on = true) { $$(`.ann[data-g="${g}"]`, mac).forEach(a => a.classList.toggle('on', on)); }
function clearAnn(mac) { $$('.ann', mac).forEach(a => a.classList.remove('on')); }

/* ---------- Mac 2: redesign frames ---------- */
const FRAMES = ['S1', 'S2', 'S2b', 'S3', 'S4', 'R1', 'R2', 'R2b', 'R3', 'R4', 'R5', 'R5b', 'R5d', 'R6'];
function newDrive() {
  return `<div class="app" data-k="drive">${FRAMES.map(f => `<div class="frame" data-f="${f}"><img src="img/${f}.png" alt="${f}" draggable="false"></div>`).join('')}</div>`;
}
let ZF = 1;
const frEl = (mac, f) => $(`.frame[data-f="${f}"]`, mac);
/* show frame f; o.setup(fr) adds masks before it appears; o.rise = [x,y,w,h] slides that region in */
async function frame(mac, f, o = {}) {
  const cur = $$('.frame.on', mac), nx = frEl(mac, f), app = nx.parentElement;
  if (o.setup) o.setup(nx);
  let r = null;
  if (o.rise && !FAST) {
    const [x, y, w, hh] = o.rise;
    r = h(`<div class="rise" style="left:${x}px;top:${y}px;width:${w}px;height:${hh}px;opacity:0;transform:translate(${o.dx || 0}px,${o.dy || 0}px) scale(${o.s || 1})"><img src="img/${f}.png" alt="" style="left:${-x}px;top:${-y}px"></div>`);
    app.appendChild(r); r.getBoundingClientRect();
    r.style.opacity = 1; r.style.transform = 'none';
  }
  nx.style.zIndex = ++ZF; nx.classList.add('on');
  await wait(r ? 620 : 460);
  cur.forEach(c => c !== nx && c.classList.remove('on'));
  if (r) r.remove();
}
/* white (or borrowed-from-another-frame) patch that hides part of a frame */
function mk(fr, x1, y1, x2, y2, src) {
  const bg = src ? `background:url(img/${src}.png) ${-x1}px ${-y1}px/1512px 861px no-repeat` : 'background:#fff';
  const d = h(`<div class="mk" style="left:${x1}px;top:${y1}px;width:${x2 - x1}px;height:${y2 - y1}px;${bg}"></div>`);
  fr.appendChild(d); return d;
}
/* typed text layer; (x, capTop) = where the text's capitals start in the frame */
function tx(fr, x, capTop, cls = '') {
  const d = h(`<div class="tx ${cls}" style="left:${x}px;top:${capTop - 5}px"><span class="t"></span><span class="car"></span></div>`);
  fr.appendChild(d); return d;
}
async function typeText(el, text, cps = 22, onChar) {
  const t = $('.t', el);
  if (FAST) { t.textContent = text; onChar && onChar(el); return; }
  for (let i = 1; i <= text.length; i++) {
    t.textContent = text.slice(0, i); onChar && onChar(el);
    await wait(1000 / cps * (text[i - 1] === ' ' ? 1.6 : 1) * (0.75 + Math.random() * 0.5));
  }
}
function noCaret(el) { const c = $('.car', el); c && c.remove(); }
function fade(...els) {
  els.forEach(e => { if (!e) return; if (FAST) return e.remove(); e.classList.add('gone'); setTimeout(() => e.remove(), 400); });
}

/* ---------- stage UI ---------- */
async function caption(text, phase, isNew) {
  const c = $('#caption');
  if (phase !== undefined) { $('#phaseChip').textContent = phase; $('#phaseChip').classList.toggle('new', !!isNew); }
  if (c.textContent === text) return;
  c.classList.add('fade'); await wait(220);
  c.textContent = text; c.classList.remove('fade');
}
function stats(on) { $('#stats').classList.toggle('on', on); }
function countTo(id, v) {
  const el = $('#' + id), from = +el.textContent;
  if (FAST || from === v) { el.textContent = v; return; }
  const p = el.parentElement; p.classList.add('bump'); setTimeout(() => p.classList.remove('bump'), 900);
  const t0 = performance.now(), d = 500;
  const f = now => { const k = Math.min(1, (now - t0) / d); el.textContent = Math.round(from + (v - from) * ease(k)); if (k < 1) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
async function typeInto(el, text, cps = 38) {
  const ph = $('.ph', el); if (ph) ph.remove();
  el.innerHTML = '<span class="t"></span><span class="car"></span>';
  const t = $('.t', el);
  if (FAST) { t.textContent = text; return; }
  for (let i = 1; i <= text.length; i++) { t.textContent = text.slice(0, i); await wait(1000 / cps); }
}

/* ---------------- build / reset ---------------- */
let M1, M2;
const TABS1 = [
  { k: 'drive', fav: 'drive', title: 'Shared with me - Google Drive', host: 'drive.google.com', path: '/drive/shared-with-me' },
  { k: 'gmail', fav: 'gmail', title: 'Inbox (2) - you@example.com', host: 'mail.google.com', path: '/mail/u/0/#inbox' },
  { k: 'slack', fav: 'slack', title: 'q4-review (Channel) - Studio', host: 'app.slack.com', path: '/client/T01/q4-review' },
];
const TABS2 = [
  { k: 'drive', fav: 'drive', title: 'My Drive - Google Drive', host: 'drive.google.com', path: '/drive/my-drive' },
  { k: 'slack', fav: 'slack', title: 'Jane A. (DM) - Studio', host: 'app.slack.com', path: '/client/T01/D-jane' },
];
function resetAll() {
  chatReset();
  const st = $('#stage'); st.className = 'scene';
  const wrap = $('#macWrap'); wrap.innerHTML = '';
  M1 = buildMac('mac1', TABS1); M2 = buildMac('mac2', TABS2);
  $('.viewport', M1).innerHTML = oldDrive() + gmail() + slack('old');
  $('.viewport', M2).innerHTML = newDrive() + slack('new');
  M2.classList.replace('hidden-up', 'hidden-over');
  wrap.append(M1, M2);
  setTab(M1, 'drive'); setTab(M2, 'drive');
  frEl(M2, 'S1').classList.add('on');
  setMacScale();
  $('#mobile').classList.remove('on');
  $('#caption').textContent = ''; $('#phaseChip').textContent = 'Today'; $('#phaseChip').classList.remove('new');
  $('#statSwitch').textContent = 0; $('#statMsg').textContent = 0; stats(false);
  // annotations for today's Drive (positions need layout)
  requestAnimationFrame(() => {});
  buildAnns();
  skToBottom(M1, 'ch'); skToBottom(M1, 'dm'); skToBottom(M2, 'dm');
}
function buildAnns() {
  const q4a = $('#od-q4a', M1), q4b = $('#od-q4b', M1), bud = $('#od-bud', M1), dh = $('#odDateH', M1);
  addAnn(M1, 'g1', q4a, { pad: 3 });
  addAnn(M1, 'g1', q4b, { pad: 3, num: 1, tag: 'Same name — which one is new?', tagPos: 'right:14px;bottom:-22px' });
  addAnn(M1, 'g2', bud, { pad: 3, num: 2, tag: 'Why was this shared? What do I do?', tagPos: 'right:220px;bottom:-22px' });
  addAnn(M1, 'g3', dh, { pad: 6, num: 3, tag: 'Edited after approval? The list never says.', tagPos: 'left:0;top:-42px', w: 150 });
  addAnn(M1, 'gm', $('#gmA', M1), { pad: 0, soft: true });
  addAnn(M1, 'gm', $('#gmB', M1), { pad: 0, soft: true, num: '!', tag: 'Two share emails for the same file name', tagPos: 'right:14px;bottom:-22px' });
  addAnn(M1, 'note', $('#gmNote', M1), { pad: 6, soft: true, tag: 'Which part changed? Is any of it for me?', tagPos: 'left:calc(100% + 16px);top:8px' });
}
/* gmail annotations move with list scroll → we position them after scrolling */
function fixGmAnns(scroll) {
  $$('.ann[data-g="gm"]', M1).forEach((a, i) => {
    const el = $(i ? '#gmB' : '#gmA', M1), vp = $('.viewport', M1), o = offsetIn(el, vp);
    a.style.top = (o.y + CY - scroll) + 'px';
  });
}

/* ---------------- steps ---------------- */
const S = [];
S.push(async () => {}); // 0 · Gemini greeting
CHAT.forEach((_, i) => S.push(() => chatTurn(i))); // 1–6
S.push(async () => { // 7 · open prototype → today's Drive
  const l = $('#protoLink'); l && l.classList.add('pressed');
  await wait(450);
  $('#gemini').classList.add('leave'); $('#gemini').classList.remove('on');
  $('#stage').classList.add('on');
  caption('Five files arrive from three people. Nothing says which one needs me.', 'Today');
  await wait(250); macState(M1, 'show'); await wait(900);
});
S.push(async () => { // 8 gaps
  await caption('Three gaps the research found, right in the list.');
  showAnn(M1, 'g1'); await wait(500); showAnn(M1, 'g2'); await wait(500); showAnn(M1, 'g3'); await wait(400);
});
S.push(async () => { // 9 → Gmail
  clearAnn(M1);
  await caption('The context isn’t in Drive, so I check my email.');
  stats(true);
  await click(M1, tabX(M1, 'gmail'), TAB_Y); setTab(M1, 'gmail'); countTo('statSwitch', 1); await wait(400);
});
S.push(async () => { // 10 scroll inbox
  await caption('Scrolling back through the inbox for the share emails…');
  const list = $('.gm-list', M1);
  await cursorTo(M1, 900, CY + 500, 500);
  await tween(list, 'scrollTop', 360, 1600);
  fixGmAnns(360);
  $('#gmA', M1).classList.add('hl'); $('#gmB', M1).classList.add('hl'); showAnn(M1, 'gm');
  await caption('Two share emails for the same file name, three days apart.');
});
S.push(async () => { // 11 open email
  const a = $('#gmA', M1), o = offsetIn(a, $('.viewport', M1));
  showAnn(M1, 'gm', false);
  await click(M1, 640, o.y + CY - 360 + 20);
  $('#gmOpen', M1).classList.add('on'); setTabTitle(M1, 'gmail', 'Q4 report.pdf - you@example.com', '/mail/u/0/#inbox/FMfcgz');
  await caption('The sender’s message stays in the inbox, apart from the files.');
  await wait(300); showAnn(M1, 'note');
});
S.push(async () => { // 12 → Slack
  clearAnn(M1);
  await caption('Maybe the team channel has more.');
  await click(M1, tabX(M1, 'slack'), TAB_Y); setTab(M1, 'slack'); countTo('statSwitch', 2); await wait(300);
});
S.push(async () => { // 13 scroll Slack up
  await caption('Scrolling back… the real request is buried in last week’s thread.');
  const m = skScrollEl(M1, 'ch'), t = $('#skTarget', M1);
  await cursorTo(M1, 1000, CY + 420, 500);
  await tween(m, 'scrollTop', Math.max(0, t.offsetTop - 90), 2200);
  t.classList.add('hl');
});
S.push(async () => { // 14 → Drive again
  await caption('Back in Drive — still two Q4 report.pdf files. Which one?');
  await click(M1, tabX(M1, 'drive'), TAB_Y); setTab(M1, 'drive'); countTo('statSwitch', 3);
  await wait(300); showAnn(M1, 'g1');
});
S.push(async () => { // 15 → Slack DM double-check
  showAnn(M1, 'g1', false);
  await caption('So I ask the sender to double-check. The handoff loops back.');
  await click(M1, tabX(M1, 'slack'), TAB_Y); setTab(M1, 'slack'); countTo('statSwitch', 4);
  await wait(300);
  const dm = $('.sk-item[data-v="dm"]', M1), o = offsetIn(dm, $('.viewport', M1));
  await click(M1, o.x + 70, o.y + CY + 14, 600);
  skView(M1, 'dm'); setTabTitle(M1, 'slack', 'Jane A. (DM) - Studio', '/client/T01/D-jane');
  const view = $('.sk-view[data-v="dm"]', M1), comp = $('.sk-comp', view), inp = $('.sk-in', comp);
  const co = offsetIn(comp, $('.viewport', M1));
  await click(M1, co.x + 200, co.y + CY + 55, 500);
  comp.classList.add('focus');
  const text = 'Hi Jane! Quick double-check before I start 🙏 Which Q4 report.pdf is the latest, Dec 6 or Dec 9? And am I the one checking rows 12–20 and confirming the Budget 2027 totals?';
  await typeInto(inp, text);
  $('.sk-send', comp).classList.add('ready');
  await wait(250);
  const so = offsetIn($('.sk-send', comp), $('.viewport', M1));
  await click(M1, so.x + 16, so.y + CY + 14, 500);
  inp.innerHTML = '<span class="ph">Message Jane A.</span>'; $('.sk-send', comp).classList.remove('ready');
  $('.sk-inner', view).insertAdjacentHTML('beforeend', skDiv('Today') + skMsg('me', '9:48 AM', text));
  skToBottom(M1, 'dm'); countTo('statMsg', 1);
  await wait(500); $('.sk-typing', view).classList.add('on');
});
S.push(async () => { // 16 · transition to redesign (sender)
  hideCursor(M1);
  macState(M1, 'recede');
  await wait(350);
  stats(false);
  caption('The sender picks the files to hand off.', 'Redesign · Sender', true);
  macState(M2, 'show');
  await wait(1000);
  $('#statSwitch').textContent = 0; $('#statMsg').textContent = 0;
});
const fx = (x, y) => [x, y + CY];
S.push(async () => { // 17 S2 · dialog, type tag + note, open mention list
  await caption('Tags for everyone, an @mention for each person.');
  await click(M2, ...fx(426, 162));
  const fr = frEl(M2, 'S2'); let m;
  await frame(M2, 'S2', { setup: fr => { m = [mk(fr, 762, 376, 802, 399), mk(fr, 539, 455, 800, 482), mk(fr, 535, 508, 643, 563), mk(fr, 535, 563, 643, 604, 'S3')]; } });
  await cursorTo(M2, ...fx(800, 387), 500);
  const t1 = tx(fr, 765, 382); await typeText(t1, 'Urg', 9); noCaret(t1);
  await click(M2, ...fx(700, 468), 500);
  const t2 = tx(fr, 543, 462); await typeText(t2, 'Finish by each deadlines are priority!'); noCaret(t2);
  await click(M2, ...fx(588, 588), 550);
  fade(...m, t1, t2); await wait(350);
});
S.push(async () => { // 18 S2b · pick Ami, then add a checkbox
  await caption('Mention Ami, then add a checklist item for her.');
  let cb;
  await click(M2, ...fx(584, 523));
  await frame(M2, 'S2b', { setup: fr => { cb = mk(fr, 539, 509, 561, 531); } });
  await click(M2, ...fx(698, 588), 650);
  fade(cb); await wait(300);
});
S.push(async () => { // 19 S3 · type the tasks, turn the deadline on
  await caption('Tasks written, then the deadline turned on.');
  const fr = frEl(M2, 'S3'); let m1, m2a, m2b, m3;
  await frame(M2, 'S3', { setup: fr => { m1 = mk(fr, 562, 506, 706, 529); m2a = mk(fr, 539, 530, 561, 552); m2b = mk(fr, 562, 529, 746, 552); m3 = mk(fr, 858, 343, 992, 406, 'S2'); } });
  await cursorTo(M2, ...fx(700, 518), 450);
  const t1 = tx(fr, 566, 512); await typeText(t1, 'Check rows 12–20'); noCaret(t1);
  await wait(200); fade(m2a); await wait(150);
  const t2 = tx(fr, 566, 533); await typeText(t2, 'Update the summary tab'); noCaret(t2);
  fade(m1, m2b, t1, t2); await wait(250);
  await click(M2, ...fx(968, 355), 650);
  fade(m3); await wait(350);
});
S.push(async () => { // 20 S4
  await caption('Shared — the context travels with the files.');
  await click(M2, ...fx(958, 790)); await frame(M2, 'S4', { rise: [15, 793, 190, 52], dy: 24 });
});
S.push(async () => { // 21 receiver gets one Slack message
  hideCursor(M2);
  await caption('One message. No follow-up needed.', 'Redesign · Receiver', true);
  stats(true);
  setTab(M2, 'slack');
  await wait(500);
  const view = $('.sk-view[data-v="dm"]', M2);
  const msg = h(skMsg('ja', '9:20 AM', 'Hi! I shared the Q4 review files in Drive. Your tasks, the deadline and notes are all on the files — just check them there and go ahead 🙌',
    `<div class="unfurl">${FAV.drive.replace('class="fav"', 'style="width:16px;height:16px;display:inline-block;vertical-align:-3px;margin-right:6px"')}<b>Q4 review</b><small>2 files · shared with you · due Dec 14</small></div>`));
  msg.classList.add('msg'); $('.sk-inner', view).appendChild(msg);
  skToBottom(M2, 'dm');
  if (!FAST) msg.getBoundingClientRect();
  msg.classList.add('in');
  await wait(500);
});
S.push(async () => { // 22 R1
  $$('.frame', M2).forEach(f => f.classList.remove('on')); frEl(M2, 'R1').classList.add('on');
  setTabTitle(M2, 'drive', 'Shared with me - Google Drive', '/drive/shared-with-me');
  await caption('Status, tags and deadline are readable before opening anything.');
  await click(M2, tabX(M2, 'drive'), TAB_Y); setTab(M2, 'drive'); countTo('statSwitch', 1);
});
const R = [
  ['R2', 798, 163, 'My tasks only — just what needs me.'],
  ['R2b', 360, 259, 'The group panel: the note, my tasks and progress in one place.', { rise: [857, 143, 575, 685], dx: 48 }],
  ['R3', 1347, 269, 'Show everyone — Leo has already finished his part.'],
  ['R4', 410, 315, 'The file panel shows what changed after approval.'],
  ['R5', 894, 476, 'Checking my task turns on Mark as done and offers to tell Jane.', { rise: [872, 724, 545, 48], dy: 14 }],
  ['R5b', 1348, 581, 'Back to the group summary.'],
];
R.forEach(([f, x, y, c, o]) => S.push(async () => { await caption(c); await click(M2, ...fx(x, y)); await frame(M2, f, o); }));
function mateAt(x, y, ms) {
  const mate = $('.mate', M2);
  mate.style.transitionDuration = FAST ? '0s' : `${ms}ms, .3s`;
  mate.style.transform = `translate(${x}px, ${y}px)`;
}
S.push(async () => { // R5c · Jane types a new task live
  await caption('Jane adds a new task for Leo — live.');
  hideCursor(M2);
  let mate = $('.mate', M2);
  if (!mate) { mate = h(`<div class="mate">${ARROW('#188038', '#fff')}<span>Jane A.</span></div>`); $('.screen', M2).appendChild(mate); }
  mateAt(1240, CY + 700, 0); mate.getBoundingClientRect(); mate.classList.add('on');
  const fr = frEl(M2, 'R5d');
  await frame(M2, 'R5d', { setup: fr => { fr._m = mk(fr, 914, 510, 1126, 534); } });
  mateAt(922, CY + 522, 800); await wait(820);
  const t = tx(fr, 918, 516, 'hl'); fr._t = t;
  await typeText(t, 'Confirm the template of this file', 20, el => mateAt(918 + $('.t', el).offsetWidth + 4, CY + 522, 90));
});
S.push(async () => { // R5d · added
  await caption('Added — everyone sees the same checklist.');
  const fr = frEl(M2, 'R5d'); fr._t && noCaret(fr._t);
  fade(fr._m, fr._t);
  mateAt(1250, CY + 610, 900); await wait(700);
});
S.push(async () => { // R6
  const mate = $('.mate', M2); mate && mate.classList.remove('on');
  await caption('All tasks done. The loop closes inside Drive.');
  await click(M2, ...fx(899, 434)); await frame(M2, 'R6', { rise: [872, 760, 545, 54], dy: 14 });
});
S.push(async () => { // mobile
  hideCursor(M2); stats(false);
  caption('The same receiver flow, designed for mobile.', 'Mobile', true);
  macState(M2, 'away'); await wait(500);
  $('#mobile').classList.add('on'); await wait(800);
});

/* ---------------- navigation ---------------- */
let cur = 0, busy = false;
function progress() { $('#progBar').style.width = (cur / (S.length - 1) * 100) + '%'; }
async function rebuild(n) {
  TOK++; FAST = true; document.body.classList.add('no-anim');
  resetAll();
  try { for (let i = 0; i <= n; i++) await S[i](); } catch (e) { if (e !== ABORT) console.error(e); }
  document.body.getBoundingClientRect();
  FAST = false; document.body.classList.remove('no-anim');
  cur = n; busy = false; progress();
}
async function next() {
  if (cur >= S.length - 1) return;
  if (busy) return rebuild(cur + 1);
  cur++; busy = true; progress();
  const my = ++TOK;
  try { await S[cur](); } catch (e) { if (e !== ABORT) console.error(e); }
  if (my === TOK) busy = false;
}
function prev() { if (cur > 0) rebuild(cur - 1); }
addEventListener('keydown', e => {
  if (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === 'Enter') { e.preventDefault(); $('#hint').classList.add('dim'); next(); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || e.key === 'Backspace') { e.preventDefault(); prev(); }
  else if (e.key === 'Home') { e.preventDefault(); rebuild(0); }
});
window.__story = { goto: n => rebuild(n), get step() { return cur; }, total: S.length, next };

resetAll(); progress();
const start = parseInt((location.hash.match(/step=(\d+)/) || [])[1]);
if (start) rebuild(Math.min(start, S.length - 1));
})();
