/*
 * NIA CLUB — invite a friend (referral.js)
 * Add before </body> in index.html, after dc.js:
 *   <script src="referral.js" defer></script>
 *
 * Works with the page's own referral code:
 * - the page already sends referred_by (from ?ref=) and member_share_code in every
 *   Web3Forms email; this script uses the same code (localStorage "nia_ref").
 * - Invited friends see a banner above the join form.
 * - When someone joins, and whenever they press "Copy link to share", a panel shows
 *   their link with the GBP50 offer, Copy, WhatsApp, Email and the terms.
 * No cookies, no tracking pixels, no personal data in the link.
 */
(function () {
  'use strict';

  /* ---------- Settings: change the reward here ---------- */
  var CONFIG = {
    points: 5000,         // at the site's rate of 100 points = £1
    value: '£50',
    maxFriends: 5,
    maxShare: '25%',      // most of any one booking that points can pay for
    site: 'https://niaclub.net/',
    anchor: '#join',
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

  // Same key the page already uses for its share code (sent as member_share_code),
  // so the link we show always matches the code in the sign-up email.
  var myCode = clean(get('nia_ref'));
  if (!myCode) { myCode = newCode(); set('nia_ref', myCode); }

  function inviteLink() {
    return CONFIG.site + 'invite/?ref=' + myCode + '&utm_source=friend';
  }

  // WhatsApp shows *text* in bold; email gets the same message without the stars.
  function shareText(plain) {
    var b = plain ? '' : '*';
    return b + 'You\u2019re invited to NIA CLUB' + b + '\n\n' +
      'I\u2019ve joined as a founding member: one longevity membership for saunas, clinics, testing and recovery in the Chilterns, with points you can spend anywhere in the network.\n\n' +
      '\u2192 Free to join\n' +
      '\u2192 We both get ' + b + CONFIG.value + ' in NIA points' + b + ' once you make your first booking\n\n' +
      inviteLink();
  }

  // The page's own "Copy link to share" button (shown after joining).
  function isShareButton(el) {
    if (!el || el.tagName !== 'BUTTON') return false;
    var t = (el.textContent || '').trim();
    return t === 'Copy link to share' || t === 'Link copied';
  }

  /* ---------- Styles ---------- */
  var css =
    '.nia-ref-banner{max-width:640px;box-sizing:border-box;margin:0 0 -6px;padding:12px 16px;border-radius:16px;background:rgba(143,216,180,.28);' +
    'color:#1C2321;font:inherit;font-size:15px;line-height:1.45}' +
    '.nia-ref-banner b{font-weight:600}' +
    '.nia-inv-back{position:fixed;inset:0;background:rgba(15,46,30,.45);z-index:9998;opacity:0;transition:opacity .25s}' +
    '.nia-inv{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);width:min(460px,calc(100% - 24px));' +
    'background:#F7F6F2;color:#1C2321;border-radius:26px;padding:26px 24px 20px;z-index:9999;' +
    'box-shadow:0 20px 60px rgba(13,30,58,.25);font-family:"Schibsted Grotesk",system-ui,sans-serif;opacity:0;transition:all .25s}' +
    '.nia-inv.on,.nia-inv-back.on{opacity:1}.nia-inv.on{transform:translate(-50%,0)}' +
    '.nia-inv h3{font-family:Italiana,serif;font-weight:400;font-size:30px;line-height:1.1;margin:0 28px 8px 0;-webkit-text-stroke:.016em currentColor}' +
    '.nia-inv p{margin:0 0 16px;color:#4A524C;font-size:15px;line-height:1.5}' +
    '.nia-inv .nia-lbl{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#4A524C;margin:0 0 6px}' +
    '.nia-inv .nia-row{display:flex;gap:8px;margin-bottom:12px}' +
    '.nia-inv input{flex:1;min-width:0;border:1px solid rgba(28,35,33,.18);border-radius:999px;padding:11px 14px;font:inherit;font-size:14px;background:#fff;color:#1C2321}' +
    '.nia-inv button,.nia-inv a.nia-btn{border:0;border-radius:999px;padding:11px 18px!important;min-height:44px;line-height:1.2;font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}' +
    '.nia-inv .nia-pri{background:#B8410E;color:#fff}' +
    '.nia-inv .nia-sec{background:#1C2321;color:#fff;flex:1}' +
    '.nia-inv .nia-x{position:absolute;top:12px;right:12px;background:transparent;color:#4A524C;font-size:22px;padding:6px 10px}' +
    '.nia-inv details{margin-top:8px;font-size:12.5px;color:#4A524C;line-height:1.5}' +
    '.nia-inv summary{cursor:pointer}.nia-inv ul{padding-left:18px;margin:8px 0 0}' +
    '.nia-inv button:focus-visible,.nia-inv a:focus-visible{outline:2px solid #1AA7B8;outline-offset:2px}' +
    '@media (prefers-reduced-motion:reduce){.nia-inv,.nia-inv-back{transition:none}}';

  function addStyles() {
    if (document.getElementById('nia-ref-css')) return;
    var s = document.createElement('style');
    s.id = 'nia-ref-css';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ---------- Banner for invited friends ---------- */
  function placeBanner() {
    if (!refFromUrl || refFromUrl === myCode) return;
    var form = document.querySelector('form[aria-label="Join NIA CLUB"]') ||
      document.querySelector('form[aria-label="Join NIA CLUB as a founding member"]');
    var old = document.querySelector('.nia-ref-banner');
    if (!form) { if (old) old.remove(); return; }   // they've joined: no banner
    if (old) return;
    var b = document.createElement('div');
    b.className = 'nia-ref-banner';
    b.setAttribute('role', 'note');
    b.innerHTML = '<b>A friend invited you.</b> Join free and you’ll both get ' +
      CONFIG.value + ' in NIA points (' + PTS + ' points) once you make your first booking.';
    form.parentNode.insertBefore(b, form);
  }

  /* ---------- Invite panel ---------- */
  var panel, back, lastFocus;

  function closePanel() {
    if (!panel) return;
    panel.classList.remove('on'); back.classList.remove('on');
    setTimeout(function () {
      if (panel) panel.remove();
      if (back) back.remove();
      panel = back = null;
      if (lastFocus) lastFocus.focus();
    }, 250);
  }

  function showPanel() {
    if (panel) return;
    addStyles();
    lastFocus = document.activeElement;
    var link = inviteLink();
    var text = shareText();

    back = document.createElement('div');
    back.className = 'nia-inv-back';
    back.addEventListener('click', closePanel);

    panel = document.createElement('div');
    panel.className = 'nia-inv';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'nia-inv-h');
    panel.innerHTML =
      '<button class="nia-x" aria-label="Close">×</button>' +
      '<h3 id="nia-inv-h">You’re in. Now bring a friend.</h3>' +
      '<p>Invite a friend. You both get <b>' + CONFIG.value + ' in NIA points</b> (' + PTS +
      ' points) to spend anywhere in NIA, once your friend makes their first booking.</p>' +
      '<div class="nia-lbl">Your invite link</div>' +
      '<div class="nia-row"><input readonly aria-label="Your invite link" value="' + link + '">' +
      '<button class="nia-pri" data-a="copy">Copy</button></div>' +
      '<div class="nia-row">' +
      '<a class="nia-btn nia-sec" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(text) + '">WhatsApp</a>' +
      '<a class="nia-btn nia-sec" href="mailto:?subject=' + encodeURIComponent('Join NIA CLUB with me') +
      '&body=' + encodeURIComponent(shareText(true)) + '">Email</a>' +
      (navigator.share ? '<button class="nia-sec" data-a="share">More</button>' : '') +
      '</div>' +
      '<details><summary>How invite points work</summary><ul>' +
      '<li>You and your friend each get ' + PTS + ' points (' + CONFIG.value + ') when your friend joins using your link and then makes their first paid booking through NIA.</li>' +
      '<li>Points are added to both accounts after that booking. If NIA doesn’t open in your area, no points are given.</li>' +
      '<li>Points can pay for up to ' + CONFIG.maxShare + ' of any one booking.</li>' +
      '<li>Up to ' + CONFIG.maxFriends + ' friends each. Friends must be 18 or over and new to NIA. Repeat or self sign-ups don’t count.</li>' +
      '<li>Points are earned, not bought. They have no cash value, can’t be transferred, and expire 12 months after they’re added.</li>' +
      '<li>Promoter: ' + CONFIG.company + '. We may withhold points if the offer is misused.</li>' +
      '</ul></details>';

    document.body.appendChild(back);
    document.body.appendChild(panel);
    requestAnimationFrame(function () { back.classList.add('on'); panel.classList.add('on'); });

    panel.querySelector('.nia-x').addEventListener('click', closePanel);
    var copyBtn = panel.querySelector('[data-a="copy"]');
    copyBtn.addEventListener('click', function () {
      var input = panel.querySelector('input');
      var done = function () { copyBtn.textContent = 'Copied'; setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, function () { input.select(); document.execCommand('copy'); done(); });
      else { input.select(); document.execCommand('copy'); done(); }
    });
    var shareBtn = panel.querySelector('[data-a="share"]');
    if (shareBtn) shareBtn.addEventListener('click', function () {
      navigator.share({ title: 'NIA CLUB', text: shareText(true).replace('\n\n' + link, ''), url: link }).catch(function () {});
    });
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { closePanel(); document.removeEventListener('keydown', esc); }
    });
    copyBtn.focus();
  }

  window.NIAInvite = { open: showPanel, code: function () { return myCode; }, link: inviteLink };

  var autoShown = false;
  function scan() {
    placeBanner();
    if (!autoShown) {
      var btns = document.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        if (isShareButton(btns[i])) { autoShown = true; setTimeout(showPanel, 700); break; }
      }
    }
  }

  function init() {
    addStyles();
    scan();
    if (location.hash === '#invite') showPanel();
    // The page re-draws itself, so keep the banner in place and spot the "you're in" step.
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; scan(); }, 150);
    }).observe(document.body, { childList: true, subtree: true });
    // Open our panel from the page's share button and from #invite links.
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('button,[data-nia-invite],a[href="#invite"]');
      if (!t) return;
      if (isShareButton(t) || t.hasAttribute('data-nia-invite') || t.getAttribute('href') === '#invite') {
        e.preventDefault(); e.stopPropagation(); showPanel();
      }
    }, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
