/*
 * NIA CLUB — invite a friend (referral.js) v3 "Two circles"
 * Loaded at the end of index.html, after dc.js.
 *
 * The invite is drawn from the NIA mark: you are one circle, your friend is another,
 * and the overlap between you is the points you share.
 *  - Invited friend: a dark "network" card where two circles drift together and lock
 *    into a lens holding the reward. "Take your place" goes to the join form, then
 *    the card folds into a small chip.
 *  - Member: a share sheet built around the seven-circle flower. You are the centre,
 *    each invite sent from this device lights one of six petals.
 *  - Black Friday weekend: double points until Mon 30 Nov 2026, 11.59pm UK time,
 *    then it switches back on its own. The offer shown is recorded in the sign-up
 *    email as invite_offer.
 *
 * Builds on the page's own referral code (localStorage "nia_ref", sent as
 * member_share_code; ?ref= sent as referred_by). All UI lives outside #dc-root,
 * which the page redraws every few seconds. No cookies, no personal data in links.
 */
(function () {
  'use strict';

  /* ---------- Settings ---------- */
  var CONFIG = {
    points: 5000,          // standard reward each, at 100 points = £1
    value: '£50',
    maxFriends: 6,         // one per petal of the flower
    maxShare: '25%',       // most of any one booking that points can pay for
    site: 'https://niaclub.net/',
    company: 'NIA CLUB',
    w3fKey: 'd5383a9a-fc20-4051-81b6-bc2d7bc965d0'   // the site's public Web3Forms key
  };
  var PROMO = {
    name: 'Black Friday weekend',
    points: 10000,         // double
    value: '£100',
    starts: Date.UTC(2026, 10, 27, 0, 0, 0),   // Fri 27 Nov 2026 (UK is on UTC in November)
    ends: Date.UTC(2026, 10, 30, 23, 59, 59),  // Mon 30 Nov 2026, 11.59pm UK time
    endsText: 'Monday 30 November, 11.59pm',
    code: 'bf2026-double',
    enabled: false         // switched off 28 Nov 2026: standard £50 only
  };

  var now = Date.now();
  var promoOn = PROMO.enabled && now >= PROMO.starts && now <= PROMO.ends;
  var REWARD = promoOn ? PROMO.value : CONFIG.value;
  var REWARD_PTS = (promoOn ? PROMO.points : CONFIG.points).toLocaleString('en-GB');

  /* ---------- Codes and state ---------- */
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
  function sentCount() { var n = parseInt(get('nia_sent') || '0', 10); return isNaN(n) ? 0 : n; }

  var reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function inviteLink() { return CONFIG.site + 'invite/?ref=' + myCode + '&utm_source=friend&v=3'; }   // v=3: fresh URL so WhatsApp fetches the current card

  // WhatsApp shows *text* in bold; email gets the same message without the stars.
  function shareText(plain) {
    var b = plain ? '' : '*';
    var offer = promoOn
      ? '→ ' + PROMO.name + ': join by ' + PROMO.endsText + ' and we both get ' + b + PROMO.value + ' in NIA points' + b + ' once you make your first booking\n\n'
      : '→ We both get ' + b + CONFIG.value + ' in NIA points' + b + ' to spend at any partner in the NIA network, once you make your first booking\n\n';
    return b + 'I’ve saved you a place at NIA CLUB' + b + '\n\n' +
      'It’s a longevity membership starting in the Chilterns: saunas, clinics, testing and recovery at member prices, with points you can spend anywhere in the network.\n\n' +
      '→ Free to join\n' + offer + inviteLink();
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- Drawing ---------- */
  // Two circles and the lens they share. viewBox 0 0 320 152.
  function twoCircles(id) {
    var r = 62, cy = 80, d = 56;                       // final centre distance
    var h = Math.sqrt(r * r - (d / 2) * (d / 2)).toFixed(2);
    var y1 = (cy - h).toFixed(2), y2 = (cy + +h).toFixed(2);
    return '<svg class="nia-pair" viewBox="0 0 320 152" role="img" aria-label="Two circles, you and your friend, overlapping. The overlap holds ' + esc(REWARD) + ' in points each.">' +
      '<defs><radialGradient id="' + id + 'g" cx="50%" cy="45%" r="60%">' +
      '<stop offset="0" stop-color="#8FD8B4" stop-opacity=".95"/><stop offset=".65" stop-color="#6CCAD8" stop-opacity=".55"/>' +
      '<stop offset="1" stop-color="#1AA7B8" stop-opacity=".15"/></radialGradient></defs>' +
      '<path class="nia-lens" d="M160 ' + y1 + ' A' + r + ' ' + r + ' 0 0 1 160 ' + y2 + ' A' + r + ' ' + r + ' 0 0 1 160 ' + y1 + ' Z" fill="url(#' + id + 'g)"/>' +
      '<g class="nia-c nia-cl"><circle cx="132" cy="' + cy + '" r="' + r + '"/></g>' +
      '<g class="nia-c nia-cr"><circle cx="188" cy="' + cy + '" r="' + r + '"/></g>' +
      '</svg>';
  }

  // The hero's seven rings, opening out from the centre, slowly turning, with dots
  // running round them. Same motion as the top of the homepage. viewBox -60 -60 1120 1120.
  function heroRings(id) {
    var off = [[0, 0], [190, 0], [95, 164.5], [-95, 164.5], [-190, 0], [-95, -164.5], [95, -164.5]];
    var dots = { 1: [800, 500, ''], 3: [200, 500, 'animation-duration:58s;animation-direction:reverse'], 6: [500, 200, 'animation-duration:52s'] };
    var g = '';
    for (var i = 0; i < off.length; i++) {
      var d = dots[i];
      g += '<g class="nia-rp" style="--dx:' + off[i][0] + 'px;--dy:' + off[i][1] + 'px;animation-delay:' + (i * 0.15).toFixed(2) + 's">' +
        '<circle cx="500" cy="500" r="300"/>' +
        (d ? '<g class="nia-rd" style="' + d[2] + '"><circle cx="' + d[0] + '" cy="' + d[1] + '" r="70" class="nia-rh" filter="url(#' + id + 's)"/><circle cx="' + d[0] + '" cy="' + d[1] + '" r="26" class="nia-rc"/></g>' : '') +
        '</g>';
    }
    return '<svg class="nia-rings" viewBox="-60 -60 1120 1120" aria-hidden="true">' +
      '<defs><filter id="' + id + 's" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="30"/></filter>' +
      '<filter id="' + id + 'g" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceGraphic" stdDeviation="34" result="b1"/><feGaussianBlur in="SourceGraphic" stdDeviation="10" result="b2"/>' +
      '<feMerge><feMergeNode in="b1"/><feMergeNode in="b2"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>' +
      '<g class="nia-rf"><g class="nia-rb" filter="url(#' + id + 'g)">' + g + '</g></g></svg>';
  }

  // The seven-circle flower: centre is you, six petals for friends.
  function flower(lit, size) {
    var r = 30, c = 50, s = '';
    for (var i = 0; i < 6; i++) {
      var a = i * Math.PI / 3 - Math.PI / 2;
      var on = i < lit ? ' nia-on' : '';
      s += '<circle class="nia-petal' + on + '" style="--i:' + i + '" cx="' + (c + r * Math.cos(a)).toFixed(2) + '" cy="' + (c + r * Math.sin(a)).toFixed(2) + '" r="' + r + '"/>';
    }
    return '<svg class="nia-flower" width="' + size + '" height="' + size + '" viewBox="-2 -2 104 104" aria-hidden="true">' + s +
      '<circle class="nia-core" cx="50" cy="50" r="' + r + '"/>' +
      '</svg>';
  }

  function miniPair() {
    return '<svg width="30" height="20" viewBox="0 0 30 20" aria-hidden="true" fill="none" stroke="#8FD8B4" stroke-width="1.3"><circle cx="11" cy="10" r="8"/><circle cx="19" cy="10" r="8"/></svg>';
  }

  /* ---------- Styles ---------- */
  var css = [
    ':root{--n-ink:#1C2321;--n-bg:#F7F6F2;--n-act:#B8410E;--n-act-hi:#C9531E;--n-mint:#8FD8B4;--n-teal:#1AA7B8;--n-coral:#F4A58A;--n-lime:#E4E87A;--n-soft:rgba(247,246,242,.74)}',
    '.nia-ui,.nia-ui *{box-sizing:border-box}',
    '.nia-ui{font-family:"Schibsted Grotesk",system-ui,sans-serif;-webkit-font-smoothing:antialiased;color:var(--n-bg)}',
    '.nia-ui ::selection{background:var(--n-mint);color:var(--n-ink)}',
    '.nia-ui button{font:inherit;cursor:pointer}',
    '.nia-ui :focus-visible{outline:2px solid var(--n-mint);outline-offset:3px}',
    '.nia-ui .nia-h{font-family:Italiana,serif;font-weight:400;-webkit-text-stroke:.016em currentColor;margin:0;letter-spacing:0;text-wrap:balance}',
    '.nia-ui p{margin:0}',
    '.nia-ui .nia-soft{color:var(--n-soft)}',
    // the dark network canvas
    '.nia-canvas{position:relative;overflow:hidden;background:linear-gradient(140deg,#0F2E1E 0%,#0F2A2C 55%,#0D1E3A 100%)}',
    '.nia-canvas:before,.nia-canvas:after{content:"";position:absolute;border-radius:50%;pointer-events:none;filter:blur(8px)}',
    '.nia-canvas:before{width:340px;height:340px;right:-140px;top:-160px;background:radial-gradient(rgba(143,216,180,.35),rgba(143,216,180,0) 68%)}',
    '.nia-canvas:after{width:300px;height:300px;left:-120px;bottom:-170px;background:radial-gradient(rgba(244,165,138,.22),rgba(244,165,138,0) 68%)}',
    '.nia-canvas > *{position:relative;z-index:1}',
    // buttons
    '.nia-ui .nia-btn{border:0;border-radius:999px;min-height:50px;padding:13px 24px!important;font-size:16px;font-weight:500;line-height:1.2;display:inline-flex;align-items:center;justify-content:center;gap:10px;text-decoration:none;transition:background-color .2s,transform .2s}',
    '.nia-ui .nia-act{background:var(--n-act);color:#fff}',
    '.nia-ui .nia-act:hover{background:var(--n-act-hi)}',
    '.nia-ui .nia-act:active{transform:translateY(1px)}',
    '.nia-ui .nia-line{background:transparent;color:var(--n-bg);box-shadow:inset 0 0 0 1px rgba(247,246,242,.32)}',
    '.nia-ui .nia-line:hover{box-shadow:inset 0 0 0 1px rgba(247,246,242,.7)}',
    '.nia-ui .nia-x{position:absolute;z-index:2;top:12px;right:12px;width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:var(--n-soft);display:flex;align-items:center;justify-content:center}',
    '.nia-ui .nia-x:hover{background:rgba(247,246,242,.08);color:var(--n-bg)}',
    // two circles drawing
    '.nia-pair{display:block;width:100%;max-width:300px;height:auto;margin:0 auto;overflow:visible}',
    '.nia-pair circle{fill:none;stroke:rgba(247,246,242,.82);stroke-width:1.2;vector-effect:non-scaling-stroke}',
    '.nia-pair .nia-cap{fill:var(--n-soft);font:500 11px "Schibsted Grotesk",sans-serif;letter-spacing:.08em;text-transform:uppercase}',
    '.nia-pair .nia-c{transition:transform 1.4s cubic-bezier(.16,1,.3,1)}',
    '.nia-pair .nia-lens{opacity:1;transition:opacity .9s cubic-bezier(.16,1,.3,1) .9s}',
    '.nia-apart .nia-cl{transform:translateX(-46px)}.nia-apart .nia-cr{transform:translateX(46px)}.nia-apart .nia-lens{opacity:0;transition:none}',
    '.nia-amount{text-align:center;margin-top:6px}',
    '.nia-ui .nia-num{font-family:"Schibsted Grotesk",system-ui,sans-serif;font-weight:500;letter-spacing:-.02em;font-variant-numeric:lining-nums tabular-nums;-webkit-text-stroke:0;font-size:.86em}',
    '.nia-amount .nia-num{font-size:46px;font-weight:400;letter-spacing:-.03em}',
    '.nia-amount .nia-h{font-size:52px;line-height:1;color:var(--n-bg)}',
    '.nia-amount p{font-size:14px;margin-top:4px}',
    // welcome card
    '.nia-back.nia-wback{z-index:9995}',
    '.nia-welcome{position:fixed;z-index:9996;left:50%;top:50%;width:400px;max-width:calc(100% - 24px);max-height:calc(100% - 24px);overflow:auto;border-radius:28px;padding:28px 26px 22px;box-shadow:0 40px 90px -30px rgba(13,30,58,.75);opacity:0;transform:translate(-50%,-47%);transition:opacity .35s cubic-bezier(.16,1,.3,1),transform .45s cubic-bezier(.16,1,.3,1)}',
    '.nia-welcome.on{opacity:1;transform:translate(-50%,-50%)}',
    '.nia-welcome .nia-h.nia-title{font-size:32px;line-height:1.08;margin:18px 0 10px;text-align:center}',
    '.nia-welcome .nia-body{font-size:15px;line-height:1.55;text-align:center;margin:0 auto 18px;max-width:30ch}',
    '.nia-welcome .nia-btn{width:100%}',
    '.nia-welcome .nia-fine{margin-top:12px;font-size:13px;text-align:center}',
    '.nia-welcome.nia-hide{display:none}',
    '.nia-form{display:grid;gap:10px;margin:0}',
    '.nia-field input{width:100%;height:52px;border:0;border-radius:999px;padding:0 20px;font:inherit;font-size:16px;color:var(--n-bg);background:rgba(247,246,242,.08);box-shadow:inset 0 0 0 1px rgba(247,246,242,.26);caret-color:var(--n-mint);outline:none}',
    '.nia-field input::placeholder{color:rgba(247,246,242,.62)}',
    '.nia-field input:focus{box-shadow:inset 0 0 0 2px var(--n-mint)}',
    '.nia-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}',
    '.nia-err{margin:0;font-size:14px;color:#F4A58A}',
    '.nia-btn[disabled]{opacity:.7;cursor:default}',
    '.nia-welcome .nia-fine a{color:var(--n-bg);text-underline-offset:3px}',
    '.nia-welcome .nia-done{margin-top:10px}',
    '.nia-car{margin:4px -6px 0}',
    '.nia-track{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;border-radius:16px;outline:none;padding:0 6px}',
    '.nia-track::-webkit-scrollbar{display:none}',
    '.nia-track:focus-visible{box-shadow:0 0 0 2px var(--n-mint)}',
    '.nia-slide{position:relative;flex:0 0 86%;height:200px;margin:0;border-radius:16px;overflow:hidden;scroll-snap-align:center;background:#0D1E3A}',
    '.nia-slide img{display:block;width:100%;height:100%;object-fit:cover}',
    '.nia-slide figcaption{position:absolute;left:0;right:0;bottom:0;padding:40px 16px 14px;background:linear-gradient(transparent,rgba(13,30,58,.82));text-align:left;display:grid;gap:2px}',
    '.nia-slide b{font-family:Italiana,serif;font-weight:400;font-size:24px;line-height:1.1;-webkit-text-stroke:.016em currentColor;color:#fff}',
    '.nia-slide span{font-size:14px;color:rgba(247,246,242,.86)}',
    '.nia-dots{display:flex;justify-content:center;gap:0;margin-top:6px}',
    '.nia-dot{width:22px;height:24px;border:0;padding:0;background:transparent;display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '.nia-dot:after{content:"";width:6px;height:6px;border-radius:999px;background:rgba(247,246,242,.32);transition:width .3s,background .3s}',
    '.nia-dot.on:after{width:18px;background:var(--n-mint)}',
    '.nia-welcome .nia-car + .nia-amount{margin-top:2px}',
    '.nia-welcome .nia-amount .nia-num{font-size:40px}',
    '.nia-welcome .nia-x{background:rgba(13,30,58,.55);color:#fff}',
    '.nia-rings{display:block;width:190px;height:190px;margin:-10px auto -6px;overflow:visible}',
    '.nia-rings circle{fill:none;stroke:#fff;stroke-opacity:.92;stroke-width:1.3px;vector-effect:non-scaling-stroke}',
    '.nia-rings .nia-rh{fill:#fff;fill-opacity:.55;stroke:none}.nia-rings .nia-rc{fill:#fff;stroke:none}',
    '.nia-rf,.nia-rb,.nia-rp,.nia-rd{transform-box:view-box;transform-origin:500px 500px}',
    '.nia-rf{animation:nia-spin 160s linear infinite}',
    '.nia-rb{animation:nia-breathe 11s ease-in-out infinite alternate}',
    '.nia-rp{opacity:0;animation:nia-open 3.4s cubic-bezier(.16,1,.3,1) forwards}',
    '.nia-rd{animation:nia-spin 46s linear infinite}',
    '@keyframes nia-spin{to{transform:rotate(360deg)}}',
    '@keyframes nia-breathe{0%{transform:scale(.97)}100%{transform:scale(1.04)}}',
    '@keyframes nia-open{0%{transform:translate(0,0) scale(.3);opacity:0}30%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1);opacity:1}}',
    '.nia-welcome .nia-h.nia-title{margin-top:12px}',
    '.nia-promo{display:flex;gap:10px;align-items:flex-start;margin:0 0 18px;padding:12px 14px;border-radius:14px;background:rgba(228,232,122,.1);font-size:13.5px;line-height:1.45;color:var(--n-bg)}',
    '.nia-promo i{flex:none;width:8px;height:8px;margin-top:5px;border-radius:50%;background:var(--n-lime)}',
    '.nia-promo b{font-weight:600;color:var(--n-lime)}',
    // chip
    '.nia-chip{position:fixed;z-index:9989;left:24px;bottom:24px;display:flex;align-items:center;gap:10px;border:0;border-radius:999px;padding:10px 20px 10px 14px!important;min-height:50px;font-size:15px;font-weight:500;box-shadow:0 18px 36px -16px rgba(13,30,58,.7);transition:opacity .35s cubic-bezier(.16,1,.3,1),transform .35s cubic-bezier(.16,1,.3,1)}',
    '.nia-chip b{font-weight:600;color:var(--n-mint)}',
    '.nia-chip.nia-hide{opacity:0;transform:translateY(18px);pointer-events:none}',
    '@media (max-width:760px){.nia-chip.nia-hide{transform:translateY(-12px)}}',
    // share sheet
    '.nia-back{position:fixed;inset:0;z-index:9998;background:rgba(13,30,58,.45);opacity:0;transition:opacity .3s}',
    '.nia-sheet{position:fixed;z-index:9999;left:50%;top:50%;width:min(460px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;border-radius:30px;padding:30px 28px 22px;box-shadow:0 40px 90px -30px rgba(13,30,58,.75);opacity:0;transform:translate(-50%,-47%);transition:opacity .35s cubic-bezier(.16,1,.3,1),transform .45s cubic-bezier(.16,1,.3,1)}',
    '.nia-back.on{opacity:1}.nia-sheet.on{opacity:1;transform:translate(-50%,-50%)}',
    '.nia-sheet .nia-top{display:flex;gap:18px;align-items:center;margin-bottom:18px}',
    '.nia-sheet .nia-h.nia-title{font-size:34px;line-height:1.05}',
    '.nia-sheet .nia-top p{font-size:14px;line-height:1.5;margin-top:8px}',
    '.nia-sheet .nia-wa{width:100%;margin-bottom:10px}',
    '.nia-link{display:flex;align-items:center;gap:6px;border-radius:999px;padding:4px 4px 4px 18px;background:rgba(247,246,242,.07);box-shadow:inset 0 0 0 1px rgba(247,246,242,.16);margin-bottom:10px}',
    '.nia-link input{flex:1;min-width:0;border:0;background:transparent;font:inherit;font-size:14px;color:var(--n-bg);padding:10px 0;outline:none;caret-color:var(--n-mint)}',
    '.nia-link .nia-btn{min-height:44px;padding:8px 18px!important;font-size:14px}',
    '.nia-row{display:flex;gap:8px}',
    '.nia-row .nia-btn{flex:1}',
    '.nia-tally{margin:16px 0 0;padding-top:16px;border-top:1px solid rgba(247,246,242,.12);font-size:14px;line-height:1.5}',
    '.nia-sheet details{margin-top:12px;font-size:12.5px;line-height:1.55}',
    '.nia-sheet summary{cursor:pointer;padding:6px 0;color:var(--n-soft)}',
    '.nia-sheet details ul{padding-left:18px;margin:6px 0 0;color:var(--n-soft)}',
    // flower
    '.nia-flower{flex:none;overflow:visible}',
    '.nia-flower circle{fill:none;stroke:rgba(247,246,242,.5);stroke-width:1;vector-effect:non-scaling-stroke}',
    '.nia-flower .nia-core{stroke:rgba(247,246,242,.9);stroke-width:1.2}',
    '.nia-flower .nia-petal{transition:fill .6s,stroke .6s;transform-origin:50px 50px}',
    '.nia-flower .nia-petal.nia-on{fill:rgba(143,216,180,.22);stroke:var(--n-mint)}',
    '.nia-flower .nia-petal.nia-new{animation:nia-bloom 1.1s cubic-bezier(.16,1,.3,1)}',
    '@keyframes nia-bloom{0%{fill:rgba(143,216,180,.6)}100%{fill:rgba(143,216,180,.22)}}',
    '.nia-flower .nia-you{fill:var(--n-bg);font:500 10px "Schibsted Grotesk",sans-serif;letter-spacing:.08em;text-transform:uppercase}',
    // member button
    '.nia-fab{position:fixed;z-index:9988;right:24px;bottom:24px;display:flex;align-items:center;gap:10px;border:0;border-radius:999px;padding:8px 22px 8px 10px!important;min-height:54px;font-size:15px;font-weight:500;box-shadow:0 18px 36px -16px rgba(13,30,58,.7)}',
    '.nia-fab:hover .nia-flower .nia-core{stroke:var(--n-mint)}',
    // page tweaks
    'body.nia-invited .mjoin,body.nia-member .mjoin{display:none!important}',
    '@media (max-width:760px){',
    '.nia-welcome{left:0;right:0;top:auto;bottom:0;width:auto;max-width:none;max-height:94%;border-radius:28px 28px 0 0;padding:24px 20px calc(20px + env(safe-area-inset-bottom));transform:translateY(40px)}',
    '.nia-welcome.on{transform:translateY(0)}',
    '.nia-welcome .nia-h.nia-title{font-size:30px}',
    '.nia-rings{width:164px;height:164px}',
    '.nia-slide{height:158px}',
    '.nia-welcome .nia-body{max-width:none;margin-bottom:14px}',
    '.nia-welcome .nia-amount .nia-num{font-size:36px}',
    '.nia-chip{left:12px;right:auto;bottom:auto;top:calc(80px + env(safe-area-inset-top))}',
    '.nia-fab{right:12px;bottom:calc(12px + env(safe-area-inset-bottom))}',
    '.nia-sheet{top:auto;bottom:0;left:0;right:0;width:auto;max-height:94%;border-radius:30px 30px 0 0;padding:28px 20px calc(20px + env(safe-area-inset-bottom));transform:translateY(40px)}',
    '.nia-sheet.on{transform:translateY(0)}',
    '.nia-sheet .nia-h.nia-title{font-size:30px}',
    '}',
    '@media (prefers-reduced-motion:reduce){.nia-ui,.nia-ui *,.nia-back{transition:none!important;animation:none!important}.nia-rings .nia-rp{opacity:1;transform:translate(var(--dx),var(--dy))}}'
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

  /* ---------- Invited friend: sign-up pop-up + chip ---------- */
  // Order matters: the pop-up asks them to join first. Nothing says their place is
  // saved until the sign-up has actually gone through.
  var welcome, wback, chip, claimed = false, sending = false;

  function promoLine(forFriend) {
    if (!promoOn) return '';
    return '<p class="nia-promo"><i></i><span><b>' + PROMO.name + ': double points.</b> ' +
      (forFriend ? 'Join by ' : 'Friends who join by ') + PROMO.endsText + ' and you both get ' + PROMO.value + ' in points, not ' + CONFIG.value + '.</span></p>';
  }

  var closeSvg = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M2 2l10 10M12 2L2 12"/></svg>';

  // What friends can put their points towards, together. Opens with what appeals most
  // to women 30-50 (red light, collagen, pilates, sauna), then the longevity pillars. Activity names only: no partner names, places or prices
  // (none are signed yet). Photos: the site's own, plus free Unsplash-licence photos.
  var SLIDES = [
    ['images/redlight.jpg', 'Infrared and red light', 'Recovery sessions for two'],
    ['https://images.unsplash.com/photo-1732901379250-03be48f04241?w=760&h=440&fit=crop&auto=format&q=70', 'Collagen and supplements', 'Vetted brands at member prices'],
    ['https://images.unsplash.com/photo-1747240549807-fc3962949818?w=760&h=440&fit=crop&auto=format&q=70', 'Pilates and mobility', 'Balance and control, for the long run'],
    ['https://images.unsplash.com/photo-1728404259075-209cfb5bb89c?w=760&h=440&fit=crop&auto=format&q=70', 'Wood-fired sauna', 'Warm up together'],
    ['images/redface.jpg', 'Red light facials', 'Skin sessions, booked together'],
    ['https://images.unsplash.com/photo-1541625602330-2277a4c46182?w=760&h=440&fit=crop&auto=format&q=70', 'Zone 2 rides', 'Steady enough to chat the whole way'],
    ['https://images.unsplash.com/photo-1723117417817-a122a6d202d5?w=760&h=440&fit=crop&auto=format&q=70', 'VO\u2082 max testing', 'Find your number, then train it together'],
    ['https://images.unsplash.com/photo-1546483875-ad9014c88eba?w=760&h=440&fit=crop&crop=top&auto=format&q=70', 'Strength training', 'Lift side by side'],
    ['https://images.unsplash.com/photo-1639772823849-6efbd173043c?w=760&h=440&fit=crop&auto=format&q=70', 'ApoB, Lp(a) and HbA1c', 'Blood tests that show where you stand'],
    ['https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=760&h=440&fit=crop&auto=format&q=70', 'Protein-first nutrition', 'Dietitian sessions for two'],
    ['https://images.unsplash.com/photo-1522587750645-7e0e798b2b59?w=760&h=440&fit=crop&auto=format&q=70', 'Sleep', 'Coaching for deeper, steadier nights'],
    ['images/hand.jpg', 'Cold plunge', 'Then the cold, side by side']
  ];

  function carouselHtml() {
    var slides = '', dots = '';
    for (var i = 0; i < SLIDES.length; i++) {
      slides += '<figure class="nia-slide" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' of ' + SLIDES.length + '">' +
        '<img src="' + (/^https?:/.test(SLIDES[i][0]) ? '' : CONFIG.site) + SLIDES[i][0] + '" alt="" decoding="async"' + (SLIDES[i][3] ? ' style="object-position:' + SLIDES[i][3] + '"' : '') + (i > 1 ? ' loading="lazy"' : '') + '>' +
        '<figcaption><b>' + SLIDES[i][1] + '</b><span>' + SLIDES[i][2] + '</span></figcaption></figure>';
      dots += '<button type="button" class="nia-dot' + (i ? '' : ' on') + '" aria-label="Show ' + SLIDES[i][1] + '"></button>';
    }
    return '<div class="nia-car" aria-roledescription="carousel" aria-label="What you can put your points towards">' +
      '<div class="nia-track" tabindex="0">' + slides + '</div><div class="nia-dots">' + dots + '</div></div>';
  }

  var carTimer = null;
  function wireCarousel() {
    var track = welcome.querySelector('.nia-track');
    if (!track) return;
    var slides = track.querySelectorAll('.nia-slide'), dots = welcome.querySelectorAll('.nia-dot'), cur = 0, held = false;
    function step() { return slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth; }
    function go(i, smooth) {
      cur = (i + slides.length) % slides.length;
      track.scrollTo({ left: cur * step(), behavior: smooth && !reduceMotion ? 'smooth' : 'auto' });
    }
    track.addEventListener('scroll', function () {
      var i = Math.round(track.scrollLeft / step());
      if (i !== cur) cur = i;
      for (var d = 0; d < dots.length; d++) dots[d].classList.toggle('on', d === cur);
    }, { passive: true });
    for (var d = 0; d < dots.length; d++) (function (n) {
      dots[n].addEventListener('click', function () { held = true; go(n, true); });
    })(d);
    ['pointerdown', 'touchstart', 'wheel', 'focusin', 'keydown'].forEach(function (ev) {
      track.addEventListener(ev, function () { held = true; }, { passive: true });
    });
    clearInterval(carTimer);
    if (reduceMotion) return;
    carTimer = setInterval(function () {
      if (held || document.hidden || welcome.classList.contains('nia-hide') || !welcome.contains(track)) return;
      go(cur + 1, true);
    }, 3200);
  }

  function joinHtml() {
    return '<button class="nia-x" aria-label="Close">' + closeSvg + '</button>' +
      carouselHtml() +
      '<div class="nia-amount"><p class="nia-h"><span class="nia-num">' + esc(REWARD) + '</span></p><p class="nia-soft">in NIA points each, to put towards these together</p></div>' +
      '<h2 class="nia-h nia-title" id="nia-w-h">You’re invited to NIA CLUB.</h2>' +
      '<p class="nia-body nia-soft">A longevity club starting in the Chilterns. No subscription, just one network of clinics, services and products that rewards your routine. Points come after your first booking.</p>' +
      promoLine(true) +
      '<form class="nia-form" novalidate>' +
      '<label class="nia-field"><span class="nia-sr">First name</span><input name="first_name" type="text" autocomplete="given-name" placeholder="First name" required></label>' +
      '<label class="nia-field"><span class="nia-sr">Email</span><input name="email" type="email" autocomplete="email" placeholder="Email" required></label>' +
      '<input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" aria-hidden="true" style="display:none">' +
      '<p class="nia-err" role="alert" hidden></p>' +
      '<button class="nia-btn nia-act" type="submit">Join free and claim ' + esc(REWARD) + '</button>' +
      '</form>' +
      '<p class="nia-fine nia-soft">No card, no commitment. Leave any time. See our <a href="#privacy">privacy note</a>.</p>';
  }

  function doneHtml(name) {
    return '<button class="nia-x" aria-label="Close">' + closeSvg + '</button>' +
      heroRings('nia-d') +
      '<h2 class="nia-h nia-title" id="nia-w-h">Your place is saved' + (name ? ', ' + esc(name) : '') + '.</h2>' +
      '<p class="nia-body nia-soft">You’re a founding member. <span class="nia-num">' + esc(REWARD) + '</span> in NIA points is yours after your first booking, to spend across our partner network. We’ll email you when NIA opens near you.</p>' +
      '<button class="nia-btn nia-act" data-a="share">Save a friend a place</button>' +
      '<button class="nia-btn nia-line nia-done" data-a="close">Done</button>';
  }

  function buildWelcome() {
    wback = el('div', 'nia-back nia-wback');
    wback.addEventListener('click', function () { hideWelcome(); });
    document.body.appendChild(wback);

    welcome = el('section', 'nia-ui nia-canvas nia-welcome');
    welcome.setAttribute('role', 'dialog');
    welcome.setAttribute('aria-modal', 'true');
    welcome.setAttribute('aria-labelledby', 'nia-w-h');
    welcome.innerHTML = joinHtml();
    document.body.appendChild(welcome);
    wireJoin();
    wireCarousel();

    chip = el('button', 'nia-ui nia-canvas nia-chip nia-hide');
    chip.type = 'button';
    document.body.appendChild(chip);
    chip.addEventListener('click', function () {
      if (claimed) { showSheet(); return; }
      showWelcome();
    });
    setChip();
    showWelcome();
  }

  function animatePair() {
    var pair = welcome.querySelector('.nia-pair');
    if (!pair || reduceMotion) return;
    pair.classList.add('nia-apart');
    setTimeout(function () { pair.classList.remove('nia-apart'); }, 350);
  }

  function showWelcome() {
    chip.classList.add('nia-hide');
    welcome.classList.remove('nia-hide');
    setTimeout(function () { wback.classList.add('on'); welcome.classList.add('on'); }, 20);
    animatePair();
    var first = welcome.querySelector('input[name="first_name"]');
    if (first && window.matchMedia && matchMedia('(pointer:fine)').matches) setTimeout(function () { first.focus(); }, 400);
  }

  function hideWelcome() {
    welcome.classList.remove('on'); wback.classList.remove('on');
    welcome.classList.add('nia-hide');
    chip.classList.remove('nia-hide');
  }

  function wireJoin() {
    welcome.querySelector('.nia-x').addEventListener('click', hideWelcome);
    var form = welcome.querySelector('form');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      var err = form.querySelector('.nia-err');
      var name = form.first_name.value.trim(), email = form.email.value.trim();
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        err.textContent = !name ? 'Please add your first name.' : 'Please check your email address.';
        err.hidden = false; (!name ? form.first_name : form.email).focus(); return;
      }
      if (form.botcheck.checked) return;
      err.hidden = true; sending = true;
      var btn = form.querySelector('button[type="submit"]'); var label = btn.textContent;
      btn.textContent = 'Saving your place…'; btn.disabled = true;
      var data = {
        access_key: CONFIG.w3fKey, from_name: 'NIA CLUB website',
        subject: 'New NIA founding member', form: 'Invite pop-up',
        first_name: name, email: email,
        channel: params.get('utm_source') || 'direct', campaign: params.get('utm_campaign') || '',
        referred_by: refFromUrl, member_share_code: myCode,
        invite_offer: promoOn ? PROMO.code : 'standard'
      };
      fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          sending = false;
          if (!(j && j.success)) throw new Error('fail');
          joinedHere(name);
        })
        .catch(function () {
          sending = false; btn.textContent = label; btn.disabled = false;
          err.textContent = 'We couldn’t send that. Check your connection and try again.'; err.hidden = false;
        });
    });
  }

  function joinedHere(name) {
    justJoined = true; autoShown = true; member = true; claimed = true;
    set('nia_member', '1'); document.body.classList.add('nia-member');
    setChip();
    clearInterval(carTimer);
    welcome.innerHTML = doneHtml(name);
    animatePair();
    welcome.querySelector('.nia-x').addEventListener('click', hideWelcome);
    welcome.querySelector('[data-a="close"]').addEventListener('click', hideWelcome);
    welcome.querySelector('[data-a="share"]').addEventListener('click', function () { hideWelcome(); showSheet(); });
    welcome.querySelector('[data-a="share"]').focus();
  }

  function setChip() {
    if (!chip) return;
    chip.innerHTML = miniPair() + (claimed
      ? '<span>You’re in · <b>' + esc(REWARD) + ' in NIA points</b> after your first booking</span>'
      : '<span>Claim your invite · <b>' + esc(REWARD) + ' in NIA points</b></span>');
  }

  /* ---------- Member: share sheet ---------- */
  var sheet, back, lastFocus;

  function closeSheet() {
    if (!sheet) return;
    sheet.classList.remove('on'); back.classList.remove('on');
    var s = sheet, b = back; sheet = back = null;
    setTimeout(function () { s.remove(); b.remove(); if (lastFocus && lastFocus.focus) lastFocus.focus(); }, 320);
  }

  function tallyText(n) {
    if (n <= 0) return 'Each invite you send lights a petal. Up to ' + CONFIG.maxFriends + ' friends can earn points with you.';
    var shown = Math.min(n, CONFIG.maxFriends);
    return 'You’ve sent ' + n + ' invite' + (n === 1 ? '' : 's') + ' from this device' +
      (shown < CONFIG.maxFriends ? '. ' + (CONFIG.maxFriends - shown) + ' petal' + (CONFIG.maxFriends - shown === 1 ? '' : 's') + ' to go.' : '. Your flower is full.');
  }

  function markSent() {
    var n = sentCount() + 1;
    set('nia_sent', String(n));
    if (!sheet) return;
    var petals = sheet.querySelectorAll('.nia-petal');
    var idx = Math.min(n, CONFIG.maxFriends) - 1;
    if (petals[idx] && !petals[idx].classList.contains('nia-on')) {
      petals[idx].classList.add('nia-on', 'nia-new');
    }
    sheet.querySelector('.nia-tally').textContent = tallyText(n);
    if (fab) fab.innerHTML = fabHtml();
  }

  function showSheet() {
    if (sheet) return;
    addStyles();
    lastFocus = document.activeElement;
    var link = inviteLink();
    var n = sentCount();
    var title = (invited && claimed)
      ? 'You’re in. Now save a friend a place.'
      : 'Give <span class="nia-num">' + esc(REWARD) + '</span>, get <span class="nia-num">' + esc(REWARD) + '</span> in NIA points.';

    back = el('div', 'nia-back');
    back.addEventListener('click', closeSheet);

    sheet = el('div', 'nia-ui nia-canvas nia-sheet');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'nia-s-h');
    sheet.innerHTML =
      '<button class="nia-x" aria-label="Close">' +
      '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M2 2l10 10M12 2L2 12"/></svg></button>' +
      '<div class="nia-top">' + flower(Math.min(n, CONFIG.maxFriends), 112) +
      '<div><h2 class="nia-h nia-title" id="nia-s-h">' + title + '</h2>' +
      '<p class="nia-soft">Each friend who joins with your link gets ' + esc(REWARD) + ' in NIA points to spend across our partner network, and so do you, after their first booking.</p></div></div>' +
      promoLine(false) +
      '<a class="nia-btn nia-act nia-wa" data-a="wa" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(shareText(false)) + '">' +
      '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19.1z"/></svg>Send on WhatsApp</a>' +
      '<div class="nia-link"><input readonly aria-label="Your invite link" value="' + esc(link) + '"><button class="nia-btn nia-line" data-a="copy">Copy link</button></div>' +
      '<div class="nia-row">' +
      '<a class="nia-btn nia-line" data-a="email" href="mailto:?subject=' + encodeURIComponent('I’ve saved you a place at NIA CLUB') + '&body=' + encodeURIComponent(shareText(true)) + '">Email</a>' +
      (navigator.share ? '<button class="nia-btn nia-line" data-a="share">More options</button>' : '') +
      '</div>' +
      '<p class="nia-tally nia-soft">' + tallyText(n) + '</p>' +
      '<details><summary>Terms</summary><ul>' + termsHtml() + '</ul></details>';

    document.body.appendChild(back);
    document.body.appendChild(sheet);
    var ss = sheet, bb = back;
    setTimeout(function () { bb.classList.add('on'); ss.classList.add('on'); }, 20);

    sheet.querySelector('.nia-x').addEventListener('click', closeSheet);
    sheet.querySelector('[data-a="wa"]').addEventListener('click', markSent);
    sheet.querySelector('[data-a="email"]').addEventListener('click', markSent);
    var copyBtn = sheet.querySelector('[data-a="copy"]');
    copyBtn.addEventListener('click', function () {
      var input = sheet.querySelector('input');
      var done = function () { copyBtn.textContent = 'Copied'; setTimeout(function () { copyBtn.textContent = 'Copy link'; }, 1800); markSent(); };
      if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, function () { input.select(); document.execCommand('copy'); done(); });
      else { input.select(); document.execCommand('copy'); done(); }
    });
    var shareBtn = sheet.querySelector('[data-a="share"]');
    if (shareBtn) shareBtn.addEventListener('click', function () {
      navigator.share({ title: 'NIA CLUB', text: shareText(true).replace('\n\n' + link, ''), url: link }).then(markSent).catch(function () {});
    });
    sheet.querySelector('[data-a="wa"]').focus();
  }

  function termsHtml() {
    var t = '<li>You and your friend each get ' + CONFIG.points.toLocaleString('en-GB') + ' points (' + CONFIG.value + ') when your friend joins using your link and then makes their first paid booking through NIA.</li>';
    if (promoOn) {
      t += '<li>' + PROMO.name + ': if your friend joins using your link between Friday 27 November and ' + PROMO.endsText + ' 2026 (UK time), you each get ' + PROMO.points.toLocaleString('en-GB') + ' points (' + PROMO.value + ') instead, on the same conditions.</li>';
    }
    t += '<li>Points are added to both accounts after that booking. If NIA doesn’t open in your area, no points are given.</li>' +
      '<li>Points can pay for up to ' + CONFIG.maxShare + ' of any one booking.</li>' +
      '<li>Up to ' + CONFIG.maxFriends + ' friends each. Friends must be 18 or over and new to NIA. Repeat or self sign-ups don’t count.</li>' +
      '<li>Points are earned, not bought. They have no cash value, can’t be transferred, and expire 12 months after they’re added.</li>' +
      '<li>Promoter: ' + esc(CONFIG.company) + '. We may withhold points if the offer is misused.</li>';
    return t;
  }

  function onKey(e) { if (e.key === 'Escape') closeSheet(); }

  /* ---------- Returning member button ---------- */
  var fab;
  function fabHtml() {
    return flower(Math.min(sentCount(), CONFIG.maxFriends), 34) + '<span>Give ' + esc(REWARD) + ', get ' + esc(REWARD) + ' in points</span>';
  }
  function showFab() {
    if (fab || invited) return;
    fab = el('button', 'nia-ui nia-canvas nia-fab', fabHtml());
    fab.type = 'button';
    fab.addEventListener('click', showSheet);
    document.body.appendChild(fab);
  }

  /* ---------- Watch the page for the join steps ---------- */
  var justJoined = false, autoShown = false;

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
    if (invited) { claimed = true; setChip(); if (welcome && !welcome.classList.contains('nia-hide')) hideWelcome(); }
  }

  function scan() {
    var root = document.getElementById('dc-root');
    var txt = root ? root.textContent : '';
    if (txt.indexOf('Two quick questions') !== -1 || hasShareButton()) markJoined();
    if (justJoined && !autoShown && hasShareButton()) { autoShown = true; setTimeout(showSheet, 600); }
  }

  // Record which offer the person saw in their sign-up email.
  function tagOffer(form) {
    if (!form || !form.closest || !form.closest('#dc-root')) return;
    var inp = form.querySelector('input[name="invite_offer"]');
    if (!inp) { inp = document.createElement('input'); inp.type = 'hidden'; inp.name = 'invite_offer'; form.appendChild(inp); }
    inp.value = invited ? (promoOn ? PROMO.code : 'standard') : '';
  }

  function init() {
    addStyles();
    if (invited) { document.body.classList.add('nia-invited'); buildWelcome(); }
    if (member) { document.body.classList.add('nia-member'); showFab(); }
    if (location.hash === '#invite') showSheet();

    var root = document.getElementById('dc-root') || document.body;
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; scan(); }, 200);
    }).observe(root, { childList: true, subtree: true });

    document.addEventListener('submit', function (e) { tagOffer(e.target); }, true);
    document.addEventListener('keydown', onKey);
    // The page's own share button opens the sheet instead.
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('button,[data-nia-invite],a[href="#invite"]');
      if (!t) return;
      var txt = (t.textContent || '').trim();
      if ((t.closest('#dc-root') && (txt === 'Copy link to share' || txt === 'Link copied')) ||
          t.hasAttribute('data-nia-invite') || t.getAttribute('href') === '#invite') {
        e.preventDefault(); e.stopPropagation(); showSheet();
      }
    }, true);
  }

  window.NIAInvite = { open: showSheet, code: function () { return myCode; }, link: inviteLink, promo: promoOn };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
