// Builds one mock scene, picked by ?scene=... in the URL. See render.js.
(function () {
  const q = new URLSearchParams(location.search);
  const scene = q.get('scene');
  const W = +q.get('w'), H = +q.get('h');
  const root = document.getElementById('root');
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  const EMOJI = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 10.5A1.5 1.5 0 1 1 9.5 12 1.5 1.5 0 0 1 8 10.5zm6.5 1.5a1.5 1.5 0 1 0-1.5-1.5 1.5 1.5 0 0 0 1.5 1.5zm7.5 0A10 10 0 1 1 12 2a10 10 0 0 1 10 10zm-2 0a8 8 0 1 0-8 8 8 8 0 0 0 8-8zm-8 4a6 6 0 0 1-4.24-1.76l-1.41 1.41A8 8 0 0 0 12 18a8 8 0 0 0 5.65-2.35l-1.41-1.41A6 6 0 0 1 12 16z"/></svg>';
  const IMG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19 4H5a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3zm1 13a1 1 0 0 1-.17.53L14 10l-4 5-2-2-4 4.25V7a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1zm-5-8a2 2 0 1 0-2-2 2 2 0 0 0 2 2z"/></svg>';

  const nav = (on) => `
    <div class="nav"><div class="logo"></div><div class="search">Search</div>
      <div class="items">${['Home', 'My Network', 'Jobs', 'Messaging', 'Notifications', 'Me'].map((n) => `<div class="it ${n === on ? 'on' : ''}"><b></b>${n}</div>`).join('')}</div></div>`;

  const left = `
    <div class="card left"><div class="cover"></div><div class="me"><div class="av a1">AM</div><h4>Alex Morgan</h4><p>Product designer · Open to new roles</p></div>
      <div style="border-top:1px solid #e8e6e1;padding:10px 14px;font-size:12px;color:#666">Profile viewers <b style="float:right;color:#0a66c2">48</b><br>Post impressions <b style="float:right;color:#0a66c2">1,204</b></div></div>`;
  const right = `
    <div class="card right"><h4>Trending now</h4>
      <div class="news">Remote hiring keeps growing</div><small>2h ago · 3,410 readers</small>
      <div class="news">Design teams rethink onboarding</div><small>5h ago · 1,982 readers</small>
      <div class="news">The four-day week, one year on</div><small>1d ago · 8,775 readers</small>
      <div class="news">What recruiters read first</div><small>1d ago · 2,140 readers</small></div>`;
  const startPost = `<div class="card start"><div class="av a1">AM</div><div class="fake">Start a post</div></div>`;
  const feedPost = (av, cls, name, role, body, extra = '') => `
    <div class="card post"><div class="who"><div class="av ${cls}">${av}</div><div><h5>${name}</h5><p>${role}</p></div></div>
      <div class="body">${body}</div>
      <div class="stats">👍❤️ 214 · 38 comments</div>
      <div class="acts"><span>Like</span><span>Comment</span><span>Repost</span><span>Send</span></div>${extra}</div>`;

  function browser({ x, y, w, h, nav: on = 'Home', url = 'linkedin.com/feed/', zoom = 1 }) {
    const el = h_(`<div class="browser" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px">
      <div class="chrome"><i></i><i></i><i></i><div class="url">${url}</div><div class="ext" title="DiffStyle"></div></div>
      <div class="page" style="zoom:${zoom}">${nav(on)}<div class="cols"></div></div></div>`);
    return el;
  }
  const h_ = h;

  function stage(dark) {
    const s = h(`<div class="stage ${dark ? 'dark' : ''}" style="width:${W}px;height:${H}px"></div>`);
    root.appendChild(s);
    return s;
  }
  function headline(s, eyebrow, title, sub) {
    s.appendChild(h(`<div class="head"><div class="eyebrow">${eyebrow}</div><div class="title">${title}</div>${sub ? `<div class="sub">${sub}</div>` : ''}</div>`));
  }

  const postDialog = (html) => `
    <div class="overlay"></div>
    <div role="dialog" aria-label="Create a post">
      <div class="dhead"><div class="av a1">AM</div><div><h3>Alex Morgan</h3><p>Post to Anyone ▾</p></div><div class="x">✕</div></div>
      <div class="dpad"><div class="dbody"><div class="tiptap ProseMirror" contenteditable="true" role="textbox">${html}</div></div></div>
      <div class="dfoot"><div class="ic"></div><div class="ic"></div><div class="ic"></div><div class="post-btn">Post</div></div>
    </div>`;

  const commentBox = (text) => `
    <div class="comments-comment-box"><div class="av a1">AM</div>
      <form class="comments-comment-box__form"><div class="cbox"><div class="crow">
        <div contenteditable="true" role="textbox" aria-label="Add a comment…">${text}</div>
        <button type="button" aria-label="Open Emoji Keyboard">${EMOJI}</button><button type="button" aria-label="Add a photo">${IMG}</button>
      </div></div></form></div>`;

  const chat = (text) => `
    <div class="msgbar"><div class="av a1">AM</div>Messaging</div>
    <div class="msg-overlay-conversation-bubble">
      <div class="mhead"><div class="av a3">SR</div><div><h5>Sam Rivera</h5><p>Talent partner at Northwind Pay</p></div></div>
      <div class="mlist">
        <div class="mrow"><div class="av a3">SR</div><div><b>Sam Rivera</b><small>10:42</small><br>Hi Alex! I’m hiring a senior product designer for our payments team. Would you be open to a quick chat this week?</div></div>
      </div>
      <form class="msg-form"><div class="msg-form__msg-content-container"><div class="msg-form__contenteditable" contenteditable="true" role="textbox" aria-label="Write a message…">${text}</div></div>
        <div class="mfoot"><div class="ic"></div><div class="ic"></div><div class="ic"></div><div class="send">Send</div></div></form>
    </div>`;

  const P = {
    launch: '<p>We just shipped our biggest update of the year. 🚀</p><p><br></p><p>What changed for our customers:</p><p>• Reports load 3× faster</p><p>• Exports to every format you asked for</p><p>• A brand new onboarding flow</p><p><br></p><p>Huge thanks to the whole team for making it happen.</p>',
    lessons: '<p>Three lessons from ten years of hiring:</p><p><br></p><p>1. Hire for curiosity</p><p>2. Write the job before the job ad</p><p>3. Answer every candidate</p><p><br></p><p>Which one would you add?</p>',
  };
  const jordan = 'Remote onboarding is the most underrated part of hiring. The first week shapes how people feel about the job for months. What has worked for your team?';

  // wide: no left column, page zoomed in so the comment box reads well.
  function feed(b, centerExtra, wide) {
    const cols = b.querySelector('.cols');
    cols.innerHTML = (wide ? '' : left) + `<div class="center" ${wide ? 'style="width:600px"' : ''}>${centerExtra}</div>` + right;
    if (wide) b.querySelector('.page').style.zoom = 1.2;
  }

  const scenes = {
    post() {
      const s = stage();
      headline(s, 'Posts', 'Format LinkedIn™ posts right where you write', 'Real bold, lists and a live character count, inside the post box.');
      const b = browser({ x: 80, y: 186, w: 1120, h: 640 });
      s.appendChild(b);
      feed(b, startPost + feedPost('JL', 'a2', 'Jordan Lee', 'Head of People at Brightwave', jordan));
      b.querySelector('.page').insertAdjacentHTML('beforeend', postDialog(P.launch));
      b.querySelector('[role=dialog]').style.cssText += ';left:330px;transform:none';
    },
    comment() {
      const s = stage();
      headline(s, 'Comments', 'Bold, italic and a live counter in comments', 'LinkedIn™ only warns you once you are over 1,250. DiffStyle counts from the first word.');
      const b = browser({ x: 80, y: 196, w: 1120, h: 630 });
      s.appendChild(b);
      feed(b, feedPost('JL', 'a2', 'Jordan Lee', 'Head of People at Brightwave', jordan,
        commentBox('Great point. The first week decides everything. We pair every new hire with a buddy and a written 30-day plan, and it halved our ramp-up time.')), true);
    },
    message() {
      const s = stage();
      headline(s, 'Messages', 'Make the key line stand out in messages', 'In floating chat windows and on the Messaging page.');
      const b = browser({ x: 80, y: 186, w: 1120, h: 614, nav: 'Messaging' });
      s.appendChild(b);
      feed(b, startPost + feedPost('JL', 'a2', 'Jordan Lee', 'Head of People at Brightwave', jordan));
      b.querySelector('.page').insertAdjacentHTML('beforeend', chat('<p>Hi Sam, thanks for reaching out! Yes, I’m open to new roles in product design. Remote or hybrid would be ideal.</p>'));
    },
    warning() {
      const s = stage();
      headline(s, 'Honest by design', 'Safe styles first, stylized ones clearly marked', 'Look-alike letters can’t be found by search or read by screen readers. DiffStyle tells you.');
      const b = browser({ x: 80, y: 196, w: 1120, h: 630 });
      s.appendChild(b);
      feed(b, startPost + feedPost('JL', 'a2', 'Jordan Lee', 'Head of People at Brightwave', jordan));
      b.querySelector('.page').insertAdjacentHTML('beforeend', postDialog(P.lessons));
      b.querySelector('[role=dialog]').style.cssText += ';left:330px;transform:none';
    },
    fonts() {
      const s = stage();
      headline(s, 'More styles', 'Script, serif, monospace and more in one click', 'For a few words at a time: every stylized option is marked as search-unsafe.');
      const b = browser({ x: 80, y: 196, w: 1120, h: 630 });
      s.appendChild(b);
      feed(b, feedPost('JL', 'a2', 'Jordan Lee', 'Head of People at Brightwave', jordan,
        commentBox('Congrats on the launch! Onboarding is where it all starts.')), true);
    },
    marquee() {
      const s = stage(true);
      s.appendChild(h(`<div class="brand" style="left:70px;top:150px"><img src="/__icon128.png" width="96" height="96"><div class="nm" style="font-size:44px">DiffStyle<br><span style="font-size:30px">for LinkedIn™</span></div></div>`));
      s.appendChild(h(`<div class="tag" style="left:70px;top:300px;width:400px;font-size:21px">Bold, lists and a live character counter, right where you write on LinkedIn™.</div>`));
      s.appendChild(h(`<div class="tag" style="left:70px;top:400px;width:420px;font-size:15px;color:rgba(255,255,255,.6)">Free · Open source · Collects no data</div>`));
      const b = browser({ x: 540, y: 60, w: 1000, h: 560 });
      s.appendChild(b);
      feed(b, startPost + feedPost('JL', 'a2', 'Jordan Lee', 'Head of People at Brightwave', jordan));
      b.querySelector('.page').insertAdjacentHTML('beforeend', postDialog(P.launch));
      b.querySelector('[role=dialog]').style.cssText += ';left:40px;transform:none;width:700px;top:40px';
      b.querySelector('.cols').style.justifyContent = 'flex-start';
    },
    promo() {
      const s = stage(true);
      s.appendChild(h(`<div class="brand" style="left:26px;top:24px;gap:12px"><img src="/__icon128.png" width="52" height="52"><div class="nm" style="font-size:25px">DiffStyle <span style="font-size:17px">for LinkedIn™</span></div></div>`));
      s.appendChild(h(`<div class="tag" style="left:26px;top:84px;width:390px;font-size:15px">Format posts, comments and messages in one click.</div>`));
      // The comment box with the real toolbar, counter and Unicode bold.
      s.appendChild(h(`<div class="promo-card" style="left:22px;top:116px;width:440px">
        ${commentBox('The first week decides everything.')}</div>`));
    },
  };
  scenes[scene]();
})();
