(function () {
  'use strict';

  var CM = 96 / 2.54;

  /* Videos: erst der Klick lädt den Player */
  document.querySelectorAll('[data-yt]').forEach(function (link) {
    link.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();

      var box = document.createElement('div');
      box.className = 'player';

      var frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + link.dataset.yt + '?autoplay=1';
      frame.title = link.dataset.title;
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';

      var out = document.createElement('a');
      out.className = 'out';
      out.href = link.href;
      out.textContent = 'Auf YouTube öffnen';

      box.append(frame, out);

      if (link.classList.contains('row')) {
        var title = document.createElement('p');
        title.className = 'title';
        title.textContent = link.dataset.title;
        box.append(title);
      }
      link.replaceWith(box);
      frame.focus();
      measure();
    });
  });

  /* Bin ich live? */
  var live = document.querySelector('[data-live]');
  var answer = document.querySelector('.answer');

  function german(uptime) {
    var words = {
      year: ['Jahr', 'Jahren'], month: ['Monat', 'Monaten'], week: ['Woche', 'Wochen'],
      day: ['Tag', 'Tagen'], hour: ['Stunde', 'Stunden'],
      minute: ['Minute', 'Minuten'], second: ['Sekunde', 'Sekunden']
    };
    var parts = [];
    uptime.replace(/(\d+)\s+(year|month|week|day|hour|minute|second)s?/g, function (_, n, unit) {
      parts.push(n + ' ' + words[unit][n === '1' ? 0 : 1]);
    });
    return parts.slice(0, 2).join(' und ');
  }

  function say(text, linkText) {
    answer.textContent = text + ' ';
    if (linkText) {
      var a = document.createElement('a');
      a.href = 'https://www.twitch.tv/donio2';
      a.textContent = linkText;
      answer.append(a);
    }
  }

  live.hidden = false;
  live.addEventListener('click', function () {
    if (live.getAttribute('aria-disabled') === 'true') return;
    live.setAttribute('aria-disabled', 'true');
    say('Moment.');

    var stop = new AbortController();
    var timer = setTimeout(function () { stop.abort(); }, 8000);

    fetch('https://decapi.me/twitch/uptime/donio2', { signal: stop.signal, referrerPolicy: 'no-referrer' })
      .then(function (res) {
        if (!res.ok) throw new Error(res.status);
        return res.text();
      })
      .then(function (text) {
        var since = german(text);
        if (/offline/i.test(text)) say('Nein, gerade offline.');
        else if (since) say('Ja, seit ' + since + '.', 'Zum Stream');
        else throw new Error('unbekannte Antwort');
      })
      .catch(function () {
        say('Das ließ sich gerade nicht prüfen.', 'Auf Twitch nachsehen');
      })
      .finally(function () {
        clearTimeout(timer);
        live.removeAttribute('aria-disabled');
      });
  });

  /* Serveradresse kopieren */
  var copy = document.querySelector('[data-copy]');
  var copied = document.querySelector('.copied');
  copy.hidden = false;
  copy.addEventListener('click', function () {
    var done = navigator.clipboard
      ? navigator.clipboard.writeText(copy.dataset.copy)
      : Promise.reject();
    done.then(function () {
      copied.textContent = 'Kopiert.';
    }, function () {
      getSelection().selectAllChildren(document.getElementById('addr'));
      copied.textContent = 'Kopieren ging nicht. Die Adresse ist jetzt markiert.';
    });
  });

  /* Zollstock: 96 CSS-Pixel sind 2,54 cm */
  var rule = document.querySelector('.zollstock');
  var reading = rule.querySelector('.stand-cm');
  var depth = document.querySelector('.tiefe');
  var page = document.querySelector('.page');
  var marks = 0;
  var queued = false;

  function read() {
    queued = false;
    reading.textContent = Math.max(0, Math.round(scrollY / CM)) + ' cm';
  }

  function measure() {
    var height = page.offsetHeight;
    var total = Math.floor(height / CM);
    rule.style.height = height + 'px';
    for (; (marks + 1) * 10 < total; marks++) {
      var n = document.createElement('span');
      n.className = 'mark';
      n.textContent = (marks + 1) * 10;
      n.style.top = (marks + 1) * 10 + 'cm';
      rule.append(n);
    }
    depth.textContent = 'Diese Seite ist ' + total + ' cm tief.';
    depth.hidden = false;
    read();
  }

  addEventListener('scroll', function () {
    if (!queued) { queued = true; requestAnimationFrame(read); }
  }, { passive: true });
  new ResizeObserver(measure).observe(page);
  measure();
})();
