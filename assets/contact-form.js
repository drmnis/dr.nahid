/* Message box for the Contact page. Builds itself inside <div id="msgbox"></div>. */
(function () {
  var KEY = 'db671a13-1174-4f21-a5b1-dc27f64a233b';
  function init() {
    var box = document.getElementById('msgbox');
    if (!box || box.dataset.ready) return;
    box.dataset.ready = '1';
    var css = document.createElement('style');
    css.textContent =
      '#msgbox{margin:34px 0 10px}' +
      '.mf-card{background:#fff;border:1px solid #dbe5f2;border-top:4px solid #1e5aa8;border-radius:10px;padding:30px 34px;box-shadow:0 10px 30px rgba(15,47,92,.10);max-width:none;width:100%;box-sizing:border-box}' +
      '.mf-card h3{font-family:Georgia,"Times New Roman",serif;font-size:28px;font-weight:600;color:#0f2f5c;margin:0 0 6px}' +
      '.mf-card .mf-sub{font-size:14px;color:#5b6b80;margin:0 0 20px}' +
      '.mf-row{display:flex;gap:16px;flex-wrap:wrap}.mf-row>.mf-f{flex:1 1 220px}' +
      '.mf-f{margin:0 0 16px}.mf-f label{display:block;font-size:13px;font-weight:600;color:#33475f;margin:0 0 6px}' +
      '.mf-f input,.mf-f select,.mf-f textarea{width:100%;box-sizing:border-box;font:inherit;font-size:15px;color:#13243a;background:#f6f9fd;border:1px solid #d5e1ef;border-radius:12px;padding:13px 15px;outline:none;transition:border-color .2s,box-shadow .2s,background .2s}' +
      '.mf-f textarea{min-height:150px;resize:vertical}' +
      '.mf-f input:focus,.mf-f select:focus,.mf-f textarea:focus{border-color:#1e5aa8;background:#fff;box-shadow:0 0 0 4px rgba(30,90,168,.12)}' +
      '.mf-f input::placeholder,.mf-f textarea::placeholder{color:#97a6b8}' +
      '.mf-cap{margin:4px 0 18px;min-height:78px}' +
      '.mf-btn{display:inline-flex;align-items:center;gap:10px;border:0;border-radius:999px;padding:14px 28px;font:inherit;font-size:15px;font-weight:700;color:#fff;background:linear-gradient(135deg,#1e5aa8,#0f2f5c);box-shadow:0 10px 24px rgba(30,90,168,.35);cursor:pointer;transition:transform .15s,box-shadow .15s}' +
      '.mf-btn:hover{transform:translateY(-2px);box-shadow:0 14px 28px rgba(30,90,168,.42)}.mf-btn:disabled{opacity:.6;cursor:wait;transform:none}' +
      '.mf-msg{margin:16px 0 0;font-size:14px;padding:12px 14px;border-radius:10px;display:none}' +
      '.mf-msg.ok{display:block;background:#e7f7f1;color:#11643f;border:1px solid #b9e6d2}.mf-msg.err{display:block;background:#fdecec;color:#8a1f1f;border:1px solid #f3c1c1}' +
      '.mf-hp{position:absolute;left:-5000px;width:1px;height:1px;overflow:hidden}' +
      '@media(max-width:560px){.mf-card{padding:26px 20px}.mf-card h3{font-size:24px}}';
    document.head.appendChild(css);
    box.innerHTML =
      '<div class="mf-card"><h3>Send a message</h3><p class="mf-sub">Your message comes straight to my inbox. I usually reply within a few working days.</p>' +
      '<form id="mf-form" novalidate>' +
      '<input type="hidden" name="access_key" value="' + KEY + '">' +
      '<input type="hidden" name="from_name" value="Website contact form">' +
      '<input type="hidden" name="subject" value="New message from your website">' +
      '<input type="hidden" name="page" value="' + location.href.split('?')[0] + '">' +
      '<div class="mf-hp"><input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off"></div>' +
      '<div class="mf-row"><div class="mf-f"><label for="mf-name">Your name</label><input id="mf-name" name="name" required autocomplete="name"></div>' +
      '<div class="mf-f"><label for="mf-mob">Mobile number</label><input id="mf-mob" name="mobile" type="tel" placeholder="01XXXXXXXXX" autocomplete="tel"></div></div>' +
      '<div class="mf-f"><label for="mf-email">Email</label><input id="mf-email" name="email" type="email" required placeholder="you@example.com" autocomplete="email"></div>' +
      '<div class="mf-f"><label for="mf-topic">I would like to</label><select id="mf-topic" name="topic">' +
      ['Discuss a research collaboration', 'Ask about MS/PhD supervision', 'Invite you as a reviewer, examiner or speaker', 'Request an industry or food safety consultation', 'Something else']
        .map(function (o) { return '<option>' + o + '</option>'; }).join('') +
      '</select></div>' +
      '<div class="mf-f"><label for="mf-text">Message</label><textarea id="mf-text" name="message" required></text' + 'area></div>' +
      '<div class="mf-cap"><div class="h-captcha" data-captcha="true"></div></div>' +
      '<button class="mf-btn" type="submit">Send message <span aria-hidden="true">&rarr;</span></button>' +
      '<div class="mf-msg" role="status"></div></form></div>';
    var s = document.createElement('script');
    s.src = 'https://web3forms.com/client/script.js';
    s.async = true; s.defer = true;
    document.body.appendChild(s);
    var f = document.getElementById('mf-form'), out = f.querySelector('.mf-msg'), btn = f.querySelector('.mf-btn');
    function say(t, ok) { out.textContent = t; out.className = 'mf-msg ' + (ok ? 'ok' : 'err'); }
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.name.value.trim() || !f.message.value.trim() || !/^[^ @]+@[^ @]+[.][^ @]+$/.test(f.email.value)) { say('Please enter your name, a valid email and your message.'); return; }
      var cap = f.querySelector('textarea[name=h-captcha-response]');
      if (cap && !cap.value) { say('Please tick "I am human" first.'); return; }
      var d = new FormData(f);
      d.set('subject', 'Website message: ' + f.topic.value + ' (' + f.name.value.trim() + ')');
      d.set('replyto', f.email.value);
      btn.disabled = true; say('Sending...', true);
      fetch('https://api.web3forms.com/submit', { method: 'POST', body: d, headers: { Accept: 'application/json' } })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j.success) { say('Thank you. Your message has been sent.', true); f.reset(); if (window.hcaptcha) try { hcaptcha.reset(); } catch (x) {} }
          else say('Sorry, the message could not be sent (' + (j.message || 'error') + '). Please email nahidul.islam@gau.edu.bd.');
        })
        .catch(function () { say('Sorry, the message could not be sent. Please email nahidul.islam@gau.edu.bd.'); })
        .then(function () { btn.disabled = false; });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
