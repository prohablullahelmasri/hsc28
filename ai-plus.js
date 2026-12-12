      } else {
        alert('শুধু ছবি, PDF বা .txt ফাইল দিন।');
        fileInp.value = '';
        return;
      }
      showPending();
      setImgMode(false);
      inp.placeholder = 'প্রশ্ন লিখুন (না লিখলেও চলবে)...';
      try { inp.focus(); } catch (e) {}
    } catch (e) {
      console.error(e);
      alert('ফাইলটা পড়া যায়নি, অন্য ফাইল দিয়ে দেখুন।');
      clearPending();
    }
  };

  prev.querySelector('button').onclick = function () {
    clearPending();
    inp.placeholder = 'প্রশ্ন লিখুন...';
  };

  /* ===== মাইকে বলা ===== */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var rec = null;
  var recOn = false;
  if (!SR) micBtn.style.display = 'none';

  function stopMic() {
    try { if (rec && recOn) rec.stop(); } catch (e) {}
  }

  micBtn.onclick = function () {
    if (busy) return;
    if (recOn) { stopMic(); return; }
    rec = new SR();
    rec.lang = 'bn-BD';
    rec.interimResults = true;
    rec.continuous = false;
    var base = inp.value ? inp.value + ' ' : '';

    rec.onstart = function () {
      recOn = true;
      micBtn.classList.add('rec');
      inp.placeholder = 'শুনছি... বলুন';
    };

    rec.onresult = function (e) {
      var t = '';
      for (var i = 0; i < e.results.length; i++) {
        t += e.results[i][0].transcript;
      }
      inp.value = base + t;
    };

    rec.onerror = function (e) {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        alert('মাইক্রোফোনের অনুমতি দিন (ব্রাউজারের ঠিকানা বারের পাশে)।');
      }
    };

    rec.onend = function () {
      recOn = false;
      micBtn.classList.remove('rec');
      inp.placeholder = imgMode ? 'কেমন ছবি চান লিখুন...' : 'প্রশ্ন লিখুন...';
      try { inp.focus(); } catch (e) {}
    };

    try { rec.start(); } catch (e) {}
  };

  function nowTime() {
    try {
      return new Date().toLocaleTimeString('bn-BD', {
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (e) {
      return '';
    }
  }

  // বোল্ড লেখা ও লিংক দেখানো
  function inline(row, line) {
    var re = /(\*\*[^*]+\*\*|https?:\/\/[^\s<>]+)/g;
    var last = 0;
    var match;

    while ((match = re.exec(line)) !== null) {
      if (match.index > last) {
        row.appendChild(
          document.createTextNode(line.slice(last, match.index))
        );
      }

      var part = match[0];

      if (part.slice(0, 2) === '**' && part.slice(-2) === '**') {
        var strong = document.createElement('strong');
        strong.textContent = part.slice(2, -2);
        row.appendChild(strong);
      } else {
        var url = part.replace(/[.,;:!?]+$/, '');
        var tail = part.slice(url.length);

        var a = document.createElement('a');
        a.href = url;
        a.textContent = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        row.appendChild(a);

        if (tail) {
          row.appendChild(document.createTextNode(tail));
        }
      }

      last = match.index + part.length;
    }

    if (last < line.length) {
      row.appendChild(
        document.createTextNode(line.slice(last))
      );
    }
  }

  // শিরোনাম, তালিকা ও নম্বর সাজানো
  function fmt(el, text) {
    el.textContent = '';

    String(text).split('\n').forEach(function (line) {
      var row = document.createElement('div');
      var h = line.match(/^\s*#{1,4}\s+(.*)/);
      var li = line.match(/^\s*[-*•]\s+(.*)/);
      var nu = line.match(/^\s*([0-9০-৯]+)[.)]\s+(.*)/);

      if (h) {
        row.className = 'ai-h';
        line = h[1];
      } else if (li) {
        row.className = 'ai-li';
        line = li[1];
      } else if (nu) {
        row.className = 'ai-nu';
        line = nu[1] + '. ' + nu[2];
      } else if (!line.trim()) {
        row.className = 'ai-gap';
      }

      inline(row, line);
      el.appendChild(row);
    });
  }

  function add(text, who) {
    var d = document.createElement('div');
    d.className = 'ai-m ' + (who === 'me' ? 'ai-me' : 'ai-bot');

    var t = document.createElement('div');
    t.className = 'ai-t';

    var meta = document.createElement('div');
    meta.className = 'ai-meta';

    d.appendChild(t);
    d.appendChild(meta);

    if (text) fmt(t, text);

    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;

    return { box: d, t: t, meta: meta };
  }

  /* ===== জোরে পড়া ও ফাইল নামানো ===== */
  function speak(text, btn) {
    try {
      if (!window.speechSynthesis) {
        alert('এই ব্রাউজারে পড়ে শোনানো যায় না।');
        return;
      }

      if (speechSynthesis.speaking) {
        speechSynthesis.cancel();
        btn.textContent = '🔊 শুনুন';
        return;
      }

      var clean = String(text).replace(/[#*`_>]/g, '');
      var u = new SpeechSynthesisUtterance(clean);
      u.lang = 'bn-BD';

      var vs = speechSynthesis.getVoices();
      var v = vs.filter(function (x) {
        return /^bn/i.test(x.lang);
      })[0];

      if (v) u.voice = v;

      u.onend = function () {
        btn.textContent = '🔊 শুনুন';
      };

      u.onerror = function () {
        btn.textContent = '🔊 শুনুন';
      };

      btn.textContent = '⏹ থামান';
      speechSynthesis.speak(u);
    } catch (e) {}
  }

  function escHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function toDocHtml(text) {
    return String(text).split('\n').map(function (l) {
      var h = l.match(/^\s*#{1,4}\s+(.*)/);
      var li = l.match(/^\s*[-*•]\s+(.*)/);

      var s = escHtml(h ? h[1] : (li ? li[1] : l))
        .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');

      if (h) return '<h3>' + s + '</h3>';
      if (li) return '<p>• ' + s + '</p>';
      return s.trim() ? '<p>' + s + '</p>' : '';
    }).join('');
  }

  function downloadDoc(text) {
    var html =
      '<html><head><meta charset="utf-8"><title>Hablullah AI</title></head>' +
      '<body style="font-family:Kalpurush,Nikosh,Arial,sans-serif;font-size:14pt;line-height:1.6">' +
      toDocHtml(text) +
      '</body></html>';

    var blob = new Blob(['\ufeff', html], {
      type: 'application/msword'
    });

    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'hablullah-ai.doc';

    document.body.appendChild(a);
    a.click();
    a.remove();

    setTimeout(function () {
      URL.revokeObjectURL(a.href);
    }, 2000);
  }
  function finish(m, text, canCopy) {
    m.t.classList.remove('ai-typing');
    fmt(m.t, text);
    m.meta.textContent = '';

    var time = document.createElement('span');
    time.textContent = nowTime();

    if (canCopy) {
      var sp = document.createElement('button');
      sp.className = 'ai-cp';
      sp.textContent = '🔊 শুনুন';
      sp.onclick = function () {
        speak(text, sp);
      };
      m.meta.appendChild(sp);

      var dd = document.createElement('button');
      dd.className = 'ai-cp';
      dd.textContent = '⬇ নামান';
      dd.onclick = function () {
        downloadDoc(text);
      };
      m.meta.appendChild(dd);

      var cp = document.createElement('button');
      cp.className = 'ai-cp';
      cp.textContent = '📋 কপি';
      cp.onclick = function () {
        try {
          navigator.clipboard.writeText(text);
          cp.textContent = '✓ কপি হয়েছে';
          setTimeout(function () {
            cp.textContent = '📋 কপি';
          }, 1500);
        } catch (e) {}
      };
      m.meta.appendChild(cp);
    }

    m.meta.appendChild(time);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function greet() {
    var g = add('', 'bot');
    finish(
      g,
      'আসসালামু আলাইকুম! 👋 আমি Hablullah AI।\nযেকোনো প্রশ্ন করুন। 📎 দিয়ে ছবি বা PDF দিন, 🎤 দিয়ে মুখে বলুন, আর 🎨 দিয়ে নতুন ছবি বানান।',
      false
    );
  }

  function toggle(show) {
    var on = show === undefined
      ? !box.classList.contains('show')
      : show;

    box.classList.toggle('show', on);
    ov.classList.toggle('show', on);

    if (!on) {
      stopMic();
      try { speechSynthesis.cancel(); } catch (e) {}
    }

    if (on && !greeted) {
      greeted = true;
      greet();
    }

    if (on) {
      setTimeout(function () {
        try { inp.focus(); } catch (e) {}
      }, 250);
    }
  }

  fab.onclick = async function () {
    try {
      var r = await sb.auth.getSession();

      if (!(r.data && r.data.session)) {
        location.href =
          'login.html?next=' +
          (location.pathname.split('/').pop() || 'index.html');
        return;
      }

      toggle();
    } catch (e) {
      console.error(e);
      alert('লগইন যাচাই করা যাচ্ছে না। পেজটি রিফ্রেশ করে দেখুন।');
    }
  };

  ov.onclick = function () {
    toggle(false);
  };

  box.querySelector('.ai-x').onclick = function () {
    toggle(false);
  };

  box.querySelector('.ai-clr').onclick = function () {
    if (busy) return;

    msgs.textContent = '';
    hist = [];
    clearPending();
    setImgMode(false);
    chips.style.display = 'flex';
    greet();
  };

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') toggle(false);
  });

  // ছবি চাওয়া হচ্ছে কি না নিজে থেকে চেনা
  function wantsImage(t) {
    var s = String(t).toLowerCase();

    var what =
      /(ছবি|লোগো|লগো|ইমেজ|পোস্টার|ওয়ালপেপার|কার্টুন|ব্যানার|চিত্র|logo|image|picture|photo|poster|wallpaper|cartoon|banner|sketch|drawing|illustration)/;

    var how =
      /(বানা|বানি|তৈরি|তৈরী|আঁক|দাও|দেখাও|ডিজাইন|জেনারেট|generate|create|make|draw|design|bana|vano|vanou|banan|toiri|toyri|dekhao)/;

    var no =
      /(কীভাবে|কিভাবে|ব্যাখ্যা|কেন |মানে কী|কাকে বলে|what is|how to|explain)/;

    return what.test(s) && how.test(s) && !no.test(s);
  }

  function lockAll(on) {
    busy = on;
    sendBtn.disabled = on;
    imgBtn.disabled = on;
    attBtn.disabled = on;
    micBtn.disabled = on;
  }

  // ছবি বানানো
  async function genImage(text) {
    lockAll(true);
    inp.value = '';
    chips.style.display = 'none';

    var mine = add('', 'me');
    finish(mine, '🎨 ' + text, false);

    var wait = add('', 'bot');
    wait.t.textContent = '🎨 ছবি তৈরি হচ্ছে... (৫–২০ সেকেন্ড লাগতে পারে)';

    try {
      var s = await sb.auth.getSession();
      var tok = s.data && s.data.session && s.data.session.access_token;

      if (!tok) throw new Error('no session');

      var resp = await fetch(
        sb.supabaseUrl + '/functions/v1/ai-reply',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + tok,
            'apikey': sb.supabaseKey
          },
          body: JSON.stringify({
            mode: 'image',
            prompt: text
          })
        }
      );

      var data = {};
      try {
        data = await resp.json();
      } catch (e) {}

      if (!resp.ok || !data.image) {
        throw new Error(data.error || ('http ' + resp.status));
      }

      wait.t.textContent = '';

      var img = document.createElement('img');
      img.className = 'ai-pic';
      img.alt = text;
      img.src = data.image;
      wait.t.appendChild(img);

      wait.meta.textContent = '';

      var dl = document.createElement('a');
      dl.className = 'ai-cp';
      dl.textContent = '⬇ ডাউনলোড';
      dl.href = data.image;
      dl.download = 'hablullah-image.jpg';
      wait.meta.appendChild(dl);

      var tm = document.createElement('span');
      tm.textContent = nowTime();
      wait.meta.appendChild(tm);
    } catch (e) {
      console.error(e);

      var m = String(e && e.message || '');
      wait.t.textContent = /[ঀ-৿]/.test(m)
        ? m
        : 'ছবি বানাতে পারলাম না, একটু পরে চেষ্টা করুন';
    }

    msgs.scrollTop = msgs.scrollHeight;
    setImgMode(false);
    lockAll(false);
  }
async function send() {
    var text = inp.value.trim();
    var att = pending;

    if ((!text && !att) || busy) return;

    if (!att && (imgMode || wantsImage(text))) {
      return genImage(text);
    }

    lockAll(true);
    stopMic();
    inp.value = '';
    chips.style.display = 'none';

    var shown = att && att.kind !== 'image'
      ? '📄 ' + att.name + (text ? '\n' + text : '')
      : (text || '📎 ছবি');

    var mine = add('', 'me');
    finish(mine, shown, false);

    if (att && att.kind === 'image') {
      var up = document.createElement('img');
      up.className = 'ai-up';
      up.alt = 'আপলোড করা ছবি';
      up.src = att.url;
      mine.t.insertBefore(up, mine.t.firstChild);
    }

    clearPending();
    inp.placeholder = 'প্রশ্ন লিখুন...';

    var wait = add('', 'bot');
    wait.t.innerHTML =
      '<span class="ai-dots"><i></i><i></i><i></i></span>';

    var full = '';
    var first = true;

    try {
      var s = await sb.auth.getSession();
      var tok = s.data && s.data.session && s.data.session.access_token;

      if (!tok) throw new Error('no session');

      var searchIntent =
        /(আজকের|আজকে|এখনকার|সর্বশেষ|সাম্প্রতিক|বর্তমান|লাইভ|খবর|নিউজ|দাম কত|আবহাওয়া|আবহাওয়া|ফলাফল|স্কোর|today|latest|current|recent|live|news|price|weather|forecast|score|result|right now|this week)/i.test(text);

      var payload = {
        message: text,
        history: hist.slice(-8),
        search: searchIntent
      };

      if (att && att.kind === 'image') {
        payload.image = {
          mime: att.mime,
          data: att.data
        };
      } else if (att && att.kind === 'pdf') {
        payload.file = {
          mime: 'application/pdf',
          data: att.data
        };
      } else if (att && att.kind === 'text') {
        payload.message =
          'ফাইলের লেখা (' + att.name + '):\n"""\n' +
          att.text +
          '\n"""\n\n' +
          (text || 'এই লেখাটা পড়ে সংক্ষেপে সারাংশ লেখো।');
      }

      var resp = await fetch(
        sb.supabaseUrl + '/functions/v1/ai-reply',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + tok,
            'apikey': sb.supabaseKey
          },
          body: JSON.stringify(payload)
        }
      );

      if (!resp.ok || !resp.body) {
        throw new Error('http ' + resp.status);
      }

      var reader = resp.body.getReader();
      var dec = new TextDecoder();
      var buf = '';

      while (true) {
        var chunk = await reader.read();
        if (chunk.done) break;

        buf += dec.decode(chunk.value, { stream: true });

        var lines = buf.split('\n');
        buf = lines.pop();

        for (var i = 0; i < lines.length; i++) {
          var ln = lines[i].trim();

          if (ln.indexOf('data:') !== 0) continue;

          var j;
          try {
            j = JSON.parse(ln.slice(5));
          } catch (e) {
            continue;
          }

          if (j.err) throw new Error('stream');

          if (j.t) {
            full += j.t;

            if (first) {
              first = false;
              wait.t.classList.add('ai-typing');
            }

            fmt(wait.t, full);
            msgs.scrollTop = msgs.scrollHeight;
          }
        }
      }

      if (!full) throw new Error('empty');

      finish(wait, full, true);

      var tag = att
        ? (att.kind === 'image' ? '[ছবিসহ] ' : '[ফাইলসহ] ')
        : '';

      hist.push(
        { r: 'user', t: tag + (text || '') },
        { r: 'model', t: full }
      );

    } catch (e) {
      console.error(e);

      if (full) {
        finish(wait, full, true);
      } else {
        finish(
          wait,
          'এখন উত্তর দিতে পারছি না, একটু পরে চেষ্টা করুন',
          false
        );
      }
    }

    lockAll(false);
  }

  sendBtn.onclick = send;

  inp.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') send();
  });

  async function refresh() {
    try {
      var r = await sb.auth.getSession();
      var ok = !!(r.data && r.data.session);

      if (!ok) {
        box.classList.remove('show');
        ov.classList.remove('show');
      }
    } catch (e) {}
  }

  refresh();

  sb.auth.onAuthStateChange(function () {
    refresh();
  });

})();
