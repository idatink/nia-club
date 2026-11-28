/*
 * NIA CLUB — invite a friend (referral.js) v2
 * Loaded at the end of index.html, after dc.js:
 *   <script src="referral.js" defer></script>
 *
 * Builds on the page's own referral code: the page sends referred_by (from ?ref=)
 * and member_share_code in every Web3Forms email; this script uses the same code
 * (localStorage "nia_ref").
 *
 * All UI lives outside #dc-root (the page redraws that every few seconds), so
 * nothing here flickers.
 *  - Invited friend: a welcome card with the £50 gift, "Claim my invite" jumps to
 *    the join form, then it shrinks to an "Invite applied" chip.
 *  - After joining: the share panel ("Give £50, get £50") with a preview of what
 *    the friend sees, WhatsApp, copy link, email, how it works and terms.
 *  - Returning members: a small "Give £50, get £50" button to reopen the panel.
 * No cookies, no tracking pixels, no personal data in the link.
 */
(function () {
  'use strict';

  /* ---------- Settings ---------- */
  var CONFIG = {
    points: 5000,         // at the site's rate of 100 points = £1
    value: '£50',
    maxFriends: 5,
    maxShare: '25%',      // most of any one booking that points can pay for
    site: 'https://niaclub.net/',
    card: 'https://niaclub.net/images/invite-card.jpg',
    company: 'NIA CLUB'
  };

  var PTS = CONFIG.points.toLocaleString('en-GB');
  var ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }

  function newCode() {
    var out = '', n = new Uint32Array(6);
    (window.crypto || window.msCrypto).getRandomValues(n);
    for (var i = 0; i < 6; i++) out += ALPHABET[n[i] % ALPHABET.length];
    return out;
  }
  function clean(c) { return (c || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12); }

  var params = new URLSearchParams(location.search);
  var refFromUrl = clean(params.get('ref'));

  var myCode = clean(get('nia_ref'));
  if (!myCode) { myCode = newCode(); set('nia_ref', myCode); }

  var invited = !!refFromUrl && refFromUrl !== myCode;
  var member = get('nia_member') === '1';

  function inviteLink() { return CONFIG.site + 'invite/?ref=' + myCode + '&utm_source=friend'; }

  // WhatsApp shows *text* in bold; email gets the same message without the stars.
  function shareText(plain) {
    var b = plain ? '' : '*';
    return b + 'You’re invited to NIA CLUB' + b + '\n\n' +
      'I’ve joined as a founding member: one longevity membership for saunas, clinics, testing and recovery in the Chilterns, with points you can spend anywhere in the network.\n\n' +
      '→ Free to join\n' +
      '→ We both get ' + b + CONFIG.value + ' in NIA points' + b + ' once you make your first booking\n\n' +
      inviteLink();
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- Flower mark (seven circles) ---------- */
  function flower(size, stroke, width) {
    var r = 6, c = 18, s = '';
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3 - Math.PI / 2;
      s += '<circle cx="' + (c + r * Math.cos(a)).toFixed(2) + '" cy="' + (c + r * Math.sin(a)).toFixed(2) + '" r="' + r + '"/>';
    }
    return '<svg aria-hidden="true" width="' + size + '" height="' + size + '" viewBox="0 0 36 36" fill="none" stroke="' + stroke +
      '" stroke-width="' + (width || 1) + '"><circle cx="18" cy="18" r="6"/>' + s + '</svg>';
  }

  /* ---------- Styles ---------- */
  var css = [
    ':root{--nia-ink:#1C2321;--nia-bg:#F7F6F2;--nia-act:#B8410E;--nia-mint:#8FD8B4;--nia-grey:#4A524C}',
    '.nia-ui,.nia-ui *{box-sizing:border-box}',
    '.nia-ui{font-family:"Schibsted Grotesk",system-ui,sans-serif;color:var(--nia-ink);-webkit-font-smoothing:antialiased}',
    '.nia-ui button{font:inherit;cursor:pointer}',
    '.nia-ui .nia-h{font-family:Italiana,serif;font-weight:400;-webkit-text-stroke:.016em currentColor;margin:0}',
    '.nia-ui .nia-lab{font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:600;margin:0;display:flex;align-items:center;gap:8px}',
    '.nia-ui .nia-dot{width:7px;height:7px;border-radius:50%;background:var(--nia-mint);flex:none}',
    '.nia-ui .nia-btn{border:0;border-radius:999px;min-height:48px;padding:12px 22px!important;font-size:16px;font-weight:500;line-height:1.2;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-decoration:none}',
    '.nia-ui .nia-act{background:var(--nia-act);color:#fff}',
    '.nia-ui .nia-ink{background:var(--nia-ink);color:#fff}',
    '.nia-ui .nia-ghost{background:transparent;color:var(--nia-ink);box-shadow:inset 0 0 0 1px rgba(28,35,33,.22)}',
    '.nia-ui .nia-x{position:absolute;top:10px;right:10px;width:40px;height:40px;border:0;border-radius:50%;background:transparent;color:var(--nia-grey);font-size:22px;line-height:1;display:flex;align-items:center;justify-content:center}',
    '.nia-ui .nia-x:hover{background:rgba(28,35,33,.06)}',
    '.nia-ui :focus-visible{outline:2px solid #1AA7B8;outline-offset:2px}',
    /* gift tile */
    '.nia-gift{position:relative;overflow:hidden;border-radius:20px;padding:18px 20px;color:#fff;background:linear-gradient(135deg,#0F2E1E 0%,#0F2A2C 55%,#0D1E3A 100%)}',
    '.nia-gift:before{content:"";position:absolute;width:220px;height:220px;right:-60px;top:-80px;border-radius:50%;background:radial-gradient(rgba(143,216,180,.45),rgba(143,216,180,0) 70%)}',
    '.nia-gift:after{content:"";position:absolute;width:200px;height:200px;right:20px;bottom:-120px;border-radius:50%;background:radial-gradient(rgba(244,165,138,.3),rgba(244,165,138,0) 70%)}',
    '.nia-gift svg{position:absolute;right:14px;top:50%;transform:translateY(-50%);opacity:.7}',
    '.nia-gift .nia-amt{font-family:Italiana,serif;font-size:54px;line-height:1;position:relative}',
    '.nia-gift .nia-amt small{font-family:"Schibsted Grotesk",sans-serif;font-size:15px;font-weight:500;margin-left:8px;letter-spacing:0;-webkit-text-stroke:0}',
    '.nia-gift .nia-sub{position:relative;font-size:13px;opacity:.8;margin-top:6px}',
    /* welcome card (invited friend) */
    '.nia-welcome{position:fixed;z-index:9990;left:24px;bottom:24px;width:340px;max-width:calc(100% - 32px);background:var(--nia-bg);border-radius:26px;padding:22px;box-shadow:0 24px 60px -20px rgba(13,30,58,.45);transition:opacity .3s,transform .3s}',
    '.nia-welcome .nia-h{font-size:30px;line-height:1.1;margin:14px 0 8px}',
    '.nia-welcome p.nia-txt{margin:0 0 16px;font-size:15px;line-height:1.5;color:var(--nia-grey)}',
    '.nia-welcome .nia-btn{width:100%}',
    '.nia-welcome .nia-fine{margin:10px 0 0;font-size:13px;color:var(--nia-grey);text-align:center}',
    '.nia-welcome.nia-hide{opacity:0;transform:translateY(16px);pointer-events:none}',
    /* chip */
    '.nia-chip{position:fixed;z-index:9989;left:24px;bottom:24px;display:flex;align-items:center;gap:10px;border:0;border-radius:999px;padding:8px 18px 8px 8px!important;min-height:48px;background:var(--nia-ink);color:#fff;font-size:15px;font-weight:500;box-shadow:0 14px 34px -14px rgba(13,30,58,.6);transition:opacity .3s,transform .3s}',
    '.nia-chip .nia-ic{width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.1);display:flex;align-items:center;justify-content:center;flex:none}',
    '.nia-chip.nia-hide{opacity:0;transform:translateY(16px);pointer-events:none}',
    '.nia-chip b{font-weight:600;color:var(--nia-mint)}',
    /* share panel */
    '.nia-back{position:fixed;inset:0;z-index:9998;background:rgba(15,46,30,.5);opacity:0;transition:opacity .25s}',
    '.nia-panel{position:fixed;z-index:9999;left:50%;top:50%;transform:translate(-50%,-46%);width:min(480px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;background:var(--nia-bg);border-radius:28px;padding:26px 24px 20px;box-shadow:0 30px 80px -20px rgba(13,30,58,.5);opacity:0;transition:opacity .25s,transform .25s}',
    '.nia-back.on{opacity:1}.nia-panel.on{opacity:1;transform:translate(-50%,-50%)}',
    '.nia-panel .nia-h{font-size:34px;line-height:1.08;margin:10px 40px 8px 0}',
    '.nia-panel p.nia-txt{margin:0 0 16px;font-size:15px;line-height:1.5;color:var(--nia-grey)}',
    '.nia-prev{margin:0 0 16px;border-radius:18px;overflow:hidden;background:#fff;box-shadow:0 1px 0 rgba(28,35,33,.08),0 10px 30px -18px rgba(13,30,58,.4)}',
    '.nia-prev img{display:block;width:100%;height:auto;aspect-ratio:1200/630}',
    '.nia-prev .nia-cap{padding:10px 14px;font-size:13px;line-height:1.4;color:var(--nia-grey)}',
    '.nia-prev .nia-cap b{display:block;color:var(--nia-ink);font-weight:600;font-size:14px}',
    '.nia-panel .nia-wa{width:100%;margin-bottom:10px}',
    '.nia-row{display:flex;gap:8px;margin-bottom:10px}',
    '.nia-row .nia-btn{flex:1}',
    '.nia-link{display:flex;align-items:center;gap:6px;background:#fff;border-radius:999px;padding:4px 4px 4px 16px;box-shadow:inset 0 0 0 1px rgba(28,35,33,.14);margin-bottom:10px}',
    '.nia-link input{flex:1;min-width:0;border:0;background:transparent;font:inherit;font-size:14px;color:var(--nia-ink);padding:8px 0;outline:none}',
    '.nia-link .nia-btn{min-height:40px;padding:8px 16px!important;font-size:14px}',
    '.nia-steps{list-style:none;margin:18px 0 6px;padding:16px 0 0;border-top:1px solid rgba(28,35,33,.1);display:grid;gap:10px}',
    '.nia-steps li{display:flex;gap:12px;align-items:flex-start;font-size:14px;line-height:1.45;color:var(--nia-grey)}',
    '.nia-steps .nia-n{flex:none;width:24px;height:24px;border-radius:50%;background:rgba(143,216,180,.35);color:var(--nia-ink);font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center}',
    '.nia-steps b{color:var(--nia-ink);font-weight:600}',
    '.nia-panel details{margin-top:10px;font-size:12.5px;line-height:1.5;color:var(--nia-grey)}',
    '.nia-panel summary{cursor:pointer;padding:6px 0}',
    '.nia-panel details ul{padding-left:18px;margin:6px 0 0}',
    /* returning member button */
    '.nia-fab{position:fixed;z-index:9988;right:24px;bottom:24px;display:flex;align-items:center;gap:10px;border:0;border-radius:999px;padding:8px 20px 8px 8px!important;min-height:52px;background:var(--nia-act);color:#fff;font-size:15px;font-weight:500;box-shadow:0 16px 36px -14px rgba(184,65,14,.7)}',
    '.nia-fab .nia-ic{width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.16);display:flex;align-items:center;justify-content:center}',
    /* page tweaks */
    'body.nia-invited .mjoin,body.nia-member .mjoin{display:none!important}',
    '@media (max-width:760px){',
    '.nia-welcome{left:0;right:0;bottom:0;width:auto;max-width:none;border-radius:26px 26px 0 0;padding:20px 18px calc(18px + env(safe-area-inset-bottom))}',
    '.nia-welcome .nia-h{font-size:28px}',
    '.nia-chip{left:12px;bottom:calc(12px + env(safe-area-inset-bottom))}',
    '.nia-fab{right:12px;bottom:calc(12px + env(safe-area-inset-bottom))}',
    '.nia-panel{top:auto;bottom:0;left:0;right:0;width:auto;max-height:92%;transform:translateY(30px);border-radius:28px 28px 0 0;padding-bottom:calc(20px + env(safe-area-inset-bottom))}',
    '.nia-panel.on{transform:translateY(0)}',
    '.nia-panel .nia-h{font-size:30px}',
    '}',
    '@media (prefers-reduced-motion:reduce){.nia-welcome,.nia-chip,.nia-back,.nia-panel{transition:none}}'
  ].join('');

  function addStyles() {
    if (document.getElementById('nia-ref-css')) return;
    var s = document.createElement('style');
    s.id = 'nia-ref-css';
    s.textContent = css;
    document.head.appendChild(s);
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  /* ---------- Invited friend: welcome card + chip ---------- */
  var welcome, chip, claimed = false;

  function giftTile(sub) {
    return '<div class="nia-gift">' + flower(64, 'rgba(255,255,255,.75)', 0.7) +
      '<div class="nia-amt">' + esc(CONFIG.value) + '<small>in NIA points</small></div>' +
      '<div class="nia-sub">' + sub + '</div></div>';
  }

  function buildWelcome() {
    welcome = el('div', 'nia-ui nia-welcome');
    welcome.setAttribute('role', 'dialog');
    welcome.setAttribute('aria-labelledby', 'nia-w-h');
    welcome.innerHTML =
      '<button class="nia-x" aria-label="Minimise">×</button>' +
      '<p class="nia-lab"><span class="nia-dot"></span>A friend invited you</p>' +
      '<h2 class="nia-h" id="nia-w-h">Join free and claim your ' + esc(CONFIG.value) + '</h2>' +
      '<p class="nia-txt">Become a founding member of NIA CLUB. You and your friend each get ' + PTS +
      ' points, added once you make your first booking.</p>' +
      giftTile('For you, and for the friend who invited you') +
      '<div style="height:16px"></div>' +
      '<button class="nia-btn nia-act" data-a="claim">Claim my invite</button>' +
      '<p class="nia-fine">Free to join · No card · Leave any time</p>';
    document.body.appendChild(welcome);
    welcome.querySelector('.nia-x').addEventListener('click', function () { collapse(false); });
    welcome.querySelector('[data-a="claim"]').addEventListener('click', function () { collapse(true); });

    chip = el('button', 'nia-ui nia-chip nia-hide');
    chip.type = 'button';
    document.body.appendChild(chip);
    chip.addEventListener('click', function () {
      if (claimed) { showPanel(); return; }
      chip.classList.add('nia-hide'); welcome.classList.remove('nia-hide');
      welcome.querySelector('[data-a="claim"]').focus();
    });
    // Clicking into the page's join form tucks the card away so nothing covers it.
    document.addEventListener('focusin', function (e) {
      if (!welcome.classList.contains('nia-hide') && e.target.closest && e.target.closest('#dc-root form')) collapse(false);
    });
    setChip();
  }

  function setChip() {
    if (!chip) return;
    chip.innerHTML = '<span class="nia-ic">' + flower(22, '#8FD8B4', 1.2) + '</span>' +
      (claimed ? '<span>Invite claimed · <b>' + esc(CONFIG.value) + ' in points</b> saved</span>'
               : '<span>Invite applied · <b>' + esc(CONFIG.value) + ' in points</b></span>');
  }

  function joinForm() {
    return document.querySelector('form[aria-label="Join NIA CLUB"]') ||
      document.querySelector('form[aria-label="Join NIA CLUB as a founding member"]');
  }

  function collapse(goToForm) {
    welcome.classList.add('nia-hide');
    chip.classList.remove('nia-hide');
    if (goToForm) {
      var f = joinForm();
      if (f) {
        f.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var first = f.querySelector('input[name="first_name"]');
        if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 450);
      }
    }
  }

  /* ---------- Share panel ---------- */
  var panel, back, lastFocus;

  function closePanel() {
    if (!panel) return;
    panel.classList.remove('on'); back.classList.remove('on');
    var p = panel, b = back; panel = back = null;
    setTimeout(function () { p.remove(); b.remove(); if (lastFocus && lastFocus.focus) lastFocus.focus(); }, 260);
  }

  function showPanel() {
    if (panel) return;
    addStyles();
    lastFocus = document.activeElement;
    var link = inviteLink();

    back = el('div', 'nia-back');
    back.addEventListener('click', closePanel);

    var title = invited && claimed ? 'You’re in. Your ' + esc(CONFIG.value) + ' is saved.' : 'You’re in. Now bring a friend.';
    if (member && !justJoined) title = 'Give ' + esc(CONFIG.value) + ', get ' + esc(CONFIG.value) + '.';

    panel = el('div', 'nia-ui nia-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'nia-p-h');
    panel.innerHTML =
      '<button class="nia-x" aria-label="Close">×</button>' +
      '<p class="nia-lab"><span class="nia-dot"></span>Give ' + esc(CONFIG.value) + ', get ' + esc(CONFIG.value) + '</p>' +
      '<h2 class="nia-h" id="nia-p-h">' + title + '</h2>' +
      '<p class="nia-txt">Each friend who joins with your link gets ' + esc(CONFIG.value) + ' in NIA points, and so do you, once they make their first booking. Up to ' + CONFIG.maxFriends + ' friends.</p>' +
      '<div class="nia-prev"><img src="' + CONFIG.card + '" alt="Invite card: You’re invited to NIA CLUB, ' + esc(CONFIG.value) + ' in NIA points for you both">' +
      '<div class="nia-cap"><b>You’re invited to NIA CLUB</b>What your friend sees in WhatsApp</div></div>' +
      '<a class="nia-btn nia-ink nia-wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(shareText(false)) + '">Share on WhatsApp</a>' +
      '<div class="nia-link"><input readonly aria-label="Your invite link" value="' + esc(link) + '"><button class="nia-btn nia-act" data-a="copy">Copy link</button></div>' +
      '<div class="nia-row">' +
      '<a class="nia-btn nia-ghost" href="mailto:?subject=' + encodeURIComponent('You’re invited to NIA CLUB') + '&body=' + encodeURIComponent(shareText(true)) + '">Email</a>' +
      (navigator.share ? '<button class="nia-btn nia-ghost" data-a="share">More options</button>' : '') +
      '</div>' +
      '<ol class="nia-steps">' +
      '<li><span class="nia-n">1</span><span><b>Share your link</b> with friends who’d love NIA.</span></li>' +
      '<li><span class="nia-n">2</span><span><b>They join free</b> as founding members.</span></li>' +
      '<li><span class="nia-n">3</span><span><b>You both get ' + esc(CONFIG.value) + ' in points</b> after their first booking, to spend anywhere in NIA.</span></li>' +
      '</ol>' +
      '<details><summary>Terms</summary><ul>' +
      '<li>You and your friend each get ' + PTS + ' points (' + esc(CONFIG.value) + ') when your friend joins using your link and then makes their first paid booking through NIA.</li>' +
      '<li>Points are added to both accounts after that booking. If NIA doesn’t open in your area, no points are given.</li>' +
      '<li>Points can pay for up to ' + CONFIG.maxShare + ' of any one booking.</li>' +
      '<li>Up to ' + CONFIG.maxFriends + ' friends each. Friends must be 18 or over and new to NIA. Repeat or self sign-ups don’t count.</li>' +
      '<li>Points are earned, not bought. They have no cash value, can’t be transferred, and expire 12 months after they’re added.</li>' +
      '<li>Promoter: ' + esc(CONFIG.company) + '. We may withhold points if the offer is misused.</li>' +
      '</ul></details>';

    document.body.appendChild(back);
    document.body.appendChild(panel);
    var pp = panel, bb = back;
    setTimeout(function () { bb.classList.add('on'); pp.classList.add('on'); }, 20);

    panel.querySelector('.nia-x').addEventListener('click', closePanel);
    var copyBtn = panel.querySelector('[data-a="copy"]');
    copyBtn.addEventListener('click', function () {
      var input = panel.querySelector('input');
      var done = function () { copyBtn.textContent = 'Copied'; setTimeout(function () { copyBtn.textContent = 'Copy link'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, function () { input.select(); document.execCommand('copy'); done(); });
      else { input.select(); document.execCommand('copy'); done(); }
    });
    var shareBtn = panel.querySelector('[data-a="share"]');
    if (shareBtn) shareBtn.addEventListener('click', function () {
      navigator.share({ title: 'NIA CLUB', text: shareText(true).replace('\n\n' + link, ''), url: link }).catch(function () {});
    });
    panel.querySelector('.nia-wa').focus();
  }

  function onKey(e) { if (e.key === 'Escape') closePanel(); }

  /* ---------- Returning member button ---------- */
  var fab;
  function showFab() {
    if (fab || invited) return;
    fab = el('button', 'nia-ui nia-fab', '<span class="nia-ic">' + flower(24, '#fff', 1.2) + '</span>Give ' + esc(CONFIG.value) + ', get ' + esc(CONFIG.value));
    fab.type = 'button';
    fab.addEventListener('click', showPanel);
    document.body.appendChild(fab);
  }

  /* ---------- Watch the page for the join steps ---------- */
  var justJoined = false, autoShown = false;

  function pageText() { var r = document.getElementById('dc-root'); return r ? r.textContent : ''; }

  function hasShareButton() {
    var btns = document.querySelectorAll('#dc-root button');
    for (var i = 0; i < btns.length; i++) {
      var t = (btns[i].textContent || '').trim();
      if (t === 'Copy link to share' || t === 'Link copied') return true;
    }
    return false;
  }

  function markJoined() {
    if (justJoined) return;
    justJoined = true; member = true; set('nia_member', '1');
    document.body.classList.add('nia-member');
    if (invited) { claimed = true; setChip(); if (welcome) { welcome.classList.add('nia-hide'); chip.classList.remove('nia-hide'); } }
  }

  function scan() {
    var txt = pageText();
    if (txt.indexOf('Two quick questions') !== -1 || hasShareButton()) markJoined();
    if (justJoined && !autoShown && hasShareButton()) { autoShown = true; setTimeout(showPanel, 600); }
  }

  function init() {
    addStyles();
    if (invited) { document.body.classList.add('nia-invited'); buildWelcome(); }
    if (member) { document.body.classList.add('nia-member'); showFab(); }
    if (location.hash === '#invite') showPanel();

    var root = document.getElementById('dc-root') || document.body;
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; scan(); }, 200);
    }).observe(root, { childList: true, subtree: true });

    document.addEventListener('keydown', onKey);
    // The page's own share button opens our panel instead.
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('button,[data-nia-invite],a[href="#invite"]');
      if (!t) return;
      var txt = (t.textContent || '').trim();
      if ((t.closest('#dc-root') && (txt === 'Copy link to share' || txt === 'Link copied')) ||
          t.hasAttribute('data-nia-invite') || t.getAttribute('href') === '#invite') {
        e.preventDefault(); e.stopPropagation(); showPanel();
      }
    }, true);
  }

  window.NIAInvite = { open: showPanel, code: function () { return myCode; }, link: inviteLink };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
