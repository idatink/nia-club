/*
 * NIA CLUB — invite a friend (referral.js)
 * Drop-in for niaclub.net. Add before </body> in index.html:
 *   <script src="referral.js" defer></script>
 *
 * What it does
 * 1. Every visitor gets a random invite code (e.g. K7P3QX), kept in their browser.
 * 2. A friend's link  https://niaclub.net/?ref=K7P3QX#join  opens the page at the
 *    join form, with a banner saying who invited them is getting points too.
 * 3. Every Web3Forms form gets two hidden fields, so each sign-up email shows:
 *      referred_by  = the code of the friend who invited them (blank if none)
 *      invite_code  = this person's own code (for when they invite others)
 * 4. After a successful join, a panel shows their invite link with
 *    Copy, WhatsApp, Email and Share buttons.
 *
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
    company: '[Company name] Ltd'
  };

  var PTS = CONFIG.points.toLocaleString('en-GB');

  var ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O, 1/I/L

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }

  function newCode() {
    var out = '', n = new Uint32Array(6);
    (window.crypto || window.msCrypto).getRandomValues(n);
    for (var i = 0; i < 6; i++) out += ALPHABET[n[i] % ALPHABET.length];
    return out;
  }

  function clean(c) { return (c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); }

  var params = new URLSearchParams(location.search);
  var refFromUrl = clean(params.get('ref'));

  var myCode = get('nia_code');
  if (!myCode) { myCode = newCode(); set('nia_code', myCode); }

  var referredBy = refFromUrl || get('nia_ref') || '';
  if (referredBy === myCode) referredBy = '';          // can't invite yourself
  if (refFromUrl && refFromUrl !== myCode) set('nia_ref', refFromUrl);

  function inviteLink() {
    return CONFIG.site + '?ref=' + myCode + '&utm_source=friend&utm_medium=invite' + CONFIG.anchor;
  }

  function shareText() {
    return "I've joined NIA CLUB, a new longevity membership starting in the Chilterns. " +
      "It's free to join. Use my link and we both get " + CONFIG.value +
      ' in NIA points to spend with partners once you make your first booking: ' + inviteLink();
  }

  /* ---------- Hidden fields on every Web3Forms form ---------- */
  function isW3F(form) {
    return /web3forms\.com/.test(form.getAttribute('action') || '') ||
      !!form.querySelector('input[name="access_key"]');
  }

  function addHidden(form, name, value) {
    var el = form.querySelector('input[name="' + name + '"]');
    if (!el) {
      el = document.createElement('input');
      el.type = 'hidden';
      el.name = name;
      form.appendChild(el);
    }
    el.value = value;
  }

  function tagForm(form) {
    if (!isW3F(form)) return;
    addHidden(form, 'referred_by', referredBy);
    addHidden(form, 'invite_code', myCode);
    // Only used if the form posts without JavaScript: come back and show the invite panel.
    if (!form.querySelector('input[name="redirect"]') && form.querySelector('input[type="email"]')) {
      addHidden(form, 'redirect', CONFIG.site + '?joined=1' + CONFIG.anchor);
    }
  }

  var lastWasJoin = false;
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || !isW3F(form)) return;
    tagForm(form);
    lastWasJoin = !!form.querySelector('input[type="email"]');
  }, true); // capture: runs before the page's own submit handler builds its FormData

  /* ---------- Spot a successful join (page sends forms with fetch) ---------- */
  if (window.fetch) {
    var origFetch = window.fetch;
    window.fetch = function (input) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var p = origFetch.apply(this, arguments);
      if (url.indexOf('web3forms.com') !== -1 && lastWasJoin) {
        lastWasJoin = false;
        p.then(function (r) {
          if (r.ok) { set('nia_joined', '1'); setTimeout(showPanel, 900); }
        }).catch(function () {});
      }
      return p;
    };
  }

  /* ---------- Styles ---------- */
  var css =
    '.nia-ref-banner{margin:0 0 14px;padding:12px 16px;border-radius:16px;background:rgba(143,216,180,.28);' +
    'color:#1C2321;font:inherit;font-size:15px;line-height:1.45}' +
    '.nia-ref-banner b{font-weight:600}' +
    '.nia-inv-back{position:fixed;inset:0;background:rgba(15,46,30,.45);z-index:9998;opacity:0;transition:opacity .25s}' +
    '.nia-inv{position:fixed;left:50%;bottom:24px;transform:translate(-50%,20px);width:min(460px,calc(100% - 24px));' +
    'background:#F7F6F2;color:#1C2321;border-radius:26px;padding:26px 24px 20px;z-index:9999;' +
    'box-shadow:0 20px 60px rgba(13,30,58,.25);font-family:"Schibsted Grotesk",system-ui,sans-serif;opacity:0;transition:all .25s}' +
    '.nia-inv.on,.nia-inv-back.on{opacity:1}.nia-inv.on{transform:translate(-50%,0)}' +
    '.nia-inv h3{font-family:Italiana,serif;font-weight:400;font-size:30px;line-height:1.1;margin:0 28px 8px 0;-webkit-text-stroke:.016em currentColor}' +
    '.nia-inv p{margin:0 0 16px;color:#4A524C;font-size:15px;line-height:1.5}' +
    '.nia-inv .lbl{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#4A524C;margin:0 0 6px}' +
    '.nia-inv .row{display:flex;gap:8px;margin-bottom:12px}' +
    '.nia-inv input{flex:1;min-width:0;border:1px solid rgba(28,35,33,.18);border-radius:999px;padding:11px 14px;font:inherit;font-size:14px;background:#fff;color:#1C2321}' +
    '.nia-inv button,.nia-inv a.btn{border:0;border-radius:999px;padding:11px 18px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}' +
    '.nia-inv .pri{background:#B8410E;color:#fff}' +
    '.nia-inv .sec{background:#1C2321;color:#fff;flex:1}' +
    '.nia-inv .x{position:absolute;top:12px;right:12px;background:transparent;color:#4A524C;font-size:22px;padding:6px 10px}' +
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
  function showBanner() {
    if (!refFromUrl || refFromUrl === myCode || get('nia_joined')) return;
    var form = document.querySelector(CONFIG.anchor + ' form') ||
      Array.prototype.filter.call(document.querySelectorAll('form'), isW3F)[0];
    if (!form || form.querySelector('.nia-ref-banner')) return;
    var b = document.createElement('div');
    b.className = 'nia-ref-banner';
    b.setAttribute('role', 'note');
    b.innerHTML = '<b>A friend invited you.</b> Join free and you’ll both get ' +
      CONFIG.value + ' in NIA points (' + PTS + ' points) once you make your first booking.';
    form.insertBefore(b, form.firstChild);
    if (window.matchMedia && matchMedia('(pointer:fine)').matches) {
      var first = form.querySelector('input[type="text"],input:not([type="hidden"])');
      if (first) first.focus({ preventScroll: true });
    }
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
      '<button class="x" aria-label="Close">×</button>' +
      '<h3 id="nia-inv-h">You’re in. Now bring a friend.</h3>' +
      '<p>Invite a friend. You both get <b>' + CONFIG.value + ' in NIA points</b> (' + PTS +
      ' points) to spend anywhere in NIA, once your friend makes their first booking.</p>' +
      '<div class="lbl">Your invite link</div>' +
      '<div class="row"><input readonly aria-label="Your invite link" value="' + link + '">' +
      '<button class="pri" data-a="copy">Copy</button></div>' +
      '<div class="row">' +
      '<a class="btn sec" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(text) + '">WhatsApp</a>' +
      '<a class="btn sec" href="mailto:?subject=' + encodeURIComponent('Join NIA CLUB with me') +
      '&body=' + encodeURIComponent(text) + '">Email</a>' +
      (navigator.share ? '<button class="sec" data-a="share">More</button>' : '') +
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

    panel.querySelector('.x').addEventListener('click', closePanel);
    var copyBtn = panel.querySelector('[data-a="copy"]');
    copyBtn.addEventListener('click', function () {
      var input = panel.querySelector('input');
      var done = function () { copyBtn.textContent = 'Copied'; setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, function () { input.select(); document.execCommand('copy'); done(); });
      else { input.select(); document.execCommand('copy'); done(); }
    });
    var shareBtn = panel.querySelector('[data-a="share"]');
    if (shareBtn) shareBtn.addEventListener('click', function () {
      navigator.share({ title: 'NIA CLUB', text: text.replace(' ' + link, ''), url: link }).catch(function () {});
    });
    document.addEventListener('keydown', function esc(e) {
      if (e.key === 'Escape') { closePanel(); document.removeEventListener('keydown', esc); }
    });
    copyBtn.focus();
  }

  // Anyone can reopen the panel: a link to #invite, or any element with data-nia-invite.
  window.NIAInvite = { open: showPanel, code: function () { return myCode; }, link: inviteLink };

  function init() {
    addStyles();
    Array.prototype.forEach.call(document.querySelectorAll('form'), tagForm);
    showBanner();
    if (params.get('joined') === '1') { set('nia_joined', '1'); showPanel(); }
    else if (location.hash === '#invite') showPanel();
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-nia-invite],a[href="#invite"]');
      if (t) { e.preventDefault(); showPanel(); }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
