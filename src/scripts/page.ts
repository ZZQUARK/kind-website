// The donate box and the small things around it.
// Reads its settings from the JSON block that Give.astro writes into the page.

type Data = {
  lang: 'en' | 'th';
  js: Record<string, string>;
  pay: { promptpay: string; bankAccount: string; paypalEmail: string; wiseTag: string; thbPerUsd: number; qrAmounts: number[] };
  defaultMethod: string;
  preset: { fund: string | null; amount: number };
  appeals: { id: string; en: string; here: string; monthly: string | null }[];
};

const dataEl = document.getElementById('kind-data');
if (dataEl) init(JSON.parse(dataEl.textContent || '{}') as Data);

function init(D: Data) {
  const J = D.js;
  const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T | null;
  const $$ = <T extends HTMLElement = HTMLElement>(sel: string) => Array.from(document.querySelectorAll(sel)) as T[];
  const fmt = (n: number) => n.toLocaleString('en-US');
  const usd = (n: number) => {
    const v = n / D.pay.thbPerUsd;
    return v >= 100 ? Math.round(v / 5) * 5 : Math.round(v);
  };
  const fill = (s: string, vars: Record<string, string | number>) =>
    s.replace(/\{(\w+)\}/g, (_m, k) => (k in vars ? String(vars[k]) : `{${k}}`));
  const money = (a: number) => (D.lang === 'th' ? `${fmt(a)} บาท` : `฿${fmt(a)}`);
  const setText = (sel: string, text: string) => {
    const el = $(sel);
    if (el) el.textContent = text;
  };

  const state = { amount: D.preset.amount, method: D.defaultMethod, fund: D.preset.fund };
  const appeal = (id: string | null) => D.appeals.find((c) => c.id === id) || null;

  function paypalUrl(a: number) {
    const c = appeal(state.fund);
    const p = new URLSearchParams({
      cmd: '_xclick',
      business: D.pay.paypalEmail,
      item_name: 'Donation to KIND Animal Sanctuary' + (c ? ': ' + c.en : ''),
      no_shipping: '1',
    });
    if (a) {
      p.set('amount', String(a));
      p.set('currency_code', 'THB');
    } else {
      p.set('currency_code', D.lang === 'th' ? 'THB' : 'USD');
    }
    return 'https://www.paypal.com/cgi-bin/webscr?' + p.toString();
  }

  function renderFundLine() {
    const line = $('#fund-line');
    if (!line) return;
    const c = appeal(state.fund);
    line.textContent = '';
    if (!c) {
      line.hidden = true;
      return;
    }
    const strong = document.createElement('strong');
    strong.textContent = c.here;
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'text-link';
    clear.textContent = J.giveWhole;
    clear.addEventListener('click', () => {
      state.fund = null;
      render();
    });
    const stop = D.lang === 'th' ? ' ' : '. ';
    // Monthly appeals say how to give every month; the rest ask for the slip on LINE.
    line.append(J.givingTo + ': ', strong, stop + (c.monthly || J.givingTail) + ' ', clear);
    line.hidden = false;
  }

  function render() {
    const a = state.amount;
    $$('.chip').forEach((c) => c.setAttribute('aria-checked', String(Number(c.dataset.amount) === a)));
    renderFundLine();

    const key = D.pay.qrAmounts.includes(a) ? a : 0;
    const img = $<HTMLImageElement>('#qr-img');
    if (img) {
      img.src = `/qr/${key}.png`;
      img.alt = a ? fill(J.qrAltAmt, { a: fmt(a) }) : J.qrAltAny;
    }
    const save = $<HTMLAnchorElement>('#qr-save');
    if (save) {
      save.href = `/qr/${key}.png`;
      save.download = `kind-promptpay-${a || 'any'}.png`;
    }
    setText('#qr-amount', a ? money(a) : J.qrAny);
    setText('#qr-hint', a ? J.qrHintSet : J.qrHintOpen);

    const pp = $<HTMLAnchorElement>('#paypal-btn');
    if (pp) {
      pp.href = paypalUrl(a);
      pp.textContent = a ? fill(J.paypalBtnAmt, { a: fmt(a) }) : J.paypalBtnAny;
    }
    setText('#paypal-note', a ? fill(J.paypalNoteAmt, { a: fmt(a), usd: usd(a) }) : J.paypalNoteAny);
    setText('#wise-note', a ? fill(J.wiseNoteAmt, { a: fmt(a), usd: usd(a) }) : J.wiseNoteAny);
    setText('#bank-note', a ? fill(J.bankNoteAmt, { a: fmt(a) }) : J.bankNoteAny);

    $$('.tab').forEach((tab) => {
      const on = tab.dataset.method === state.method;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute('aria-controls') || '');
      if (panel) panel.hidden = !on;
    });
  }

  function goToGive() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('give')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  // Price tags and "any amount": pick the amount (and fund), then go to the donate box.
  $$('.tag, .text-link[data-amount]').forEach((b) =>
    b.addEventListener('click', () => {
      state.amount = Number(b.dataset.amount);
      state.fund = b.dataset.fund || null;
      render();
      goToGive();
    }),
  );
  $$('.chip').forEach((c) =>
    c.addEventListener('click', () => {
      state.amount = Number(c.dataset.amount);
      render();
    }),
  );
  // Appeal buttons and the phone bar are links to #give; they only set the choice first.
  $$('[data-give-fund]').forEach((b) =>
    b.addEventListener('click', () => {
      state.fund = b.dataset.giveFund || null;
      if (b.dataset.giveAmount) state.amount = Number(b.dataset.giveAmount);
      render();
    }),
  );
  $$('[data-amount-link]').forEach((b) =>
    b.addEventListener('click', () => {
      state.amount = Number(b.dataset.amountLink);
      render();
    }),
  );

  // Payment tabs, with arrow keys.
  const tabs = $$('.tab');
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      state.method = tab.dataset.method || state.method;
      render();
    });
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
      state.method = next.dataset.method || state.method;
      render();
      next.focus();
    });
  });

  // Copy buttons.
  let toastTimer: number | undefined;
  function toast(msg: string) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => el.classList.remove('show'), 2200);
  }
  function legacyCopy(text: string) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }
  function copyText(text: string): Promise<boolean> {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        () => true,
        () => legacyCopy(text),
      );
    }
    return Promise.resolve(legacyCopy(text));
  }
  const COPY: Record<string, string> = {
    promptpay: D.pay.promptpay,
    bank: D.pay.bankAccount,
    wise: '@' + D.pay.wiseTag,
  };
  $$('[data-copy]').forEach((b) =>
    b.addEventListener('click', () => {
      copyText(COPY[b.dataset.copy || ''] || '').then((ok) => toast(ok ? J.copied : J.copyFail));
    }),
  );
  // Copy any text written on the button itself (an address to send things to).
  $$('[data-copy-text]').forEach((b) =>
    b.addEventListener('click', () => {
      copyText(b.dataset.copyText || '').then((ok) => toast(ok ? J.copied : J.copyFail));
    }),
  );

  // Share.
  $('#share-btn')?.addEventListener('click', () => {
    const url = location.href.split('#')[0];
    if (navigator.share) {
      navigator.share({ title: document.title, url }).catch(() => {});
      return;
    }
    copyText(url).then((ok) => toast(ok ? J.linkCopied : J.copyFail));
  });

  // Language links remember the choice and keep the place on the page.
  $$<HTMLAnchorElement>('[data-set-lang]').forEach((a) =>
    a.addEventListener('click', () => {
      try {
        localStorage.setItem('kind-lang', a.dataset.setLang || 'en');
      } catch {
        /* private mode */
      }
      if (location.hash) a.href = a.href.split('#')[0] + location.hash;
    }),
  );

  if ('IntersectionObserver' in window) {
    // The price tags swing once when they first come into view.
    const tagList = $('#tags');
    if (tagList) {
      const io = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            tagList.classList.add('swing');
            io.disconnect();
          }
        },
        { threshold: 0.35 },
      );
      io.observe(tagList);
    }

  }

  // Phone donate bar: shown once the hero's own buttons have scrolled away,
  // hidden while the donate box fills the top two thirds of the screen.
  const sticky = $('#sticky-give');
  const heroActions = $('.hero-actions');
  const give = $('#give');
  if (sticky && heroActions && give) {
    let queued = false;
    const update = () => {
      queued = false;
      const vh = window.innerHeight;
      const heroGone = heroActions.getBoundingClientRect().bottom < 0;
      const g = give.getBoundingClientRect();
      const atGive = g.top < vh * 0.65 && g.bottom > 1;
      sticky.classList.toggle('show', heroGone && !atGive);
    };
    const queue = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    update();
  }

  render();
}
