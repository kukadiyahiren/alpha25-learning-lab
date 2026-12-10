(function () {
  const STYLE_ID = 'kids-chat-style';

  function api(path, options) {
    return fetch(`${API_ORIGIN}/api${path}`, options).then(async (response) => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'Chat is unavailable');
      return data;
    });
  }

  const ROBOT_ICON = `
    <svg class="kids-chat-robot" viewBox="0 0 80 80" aria-hidden="true" focusable="false">
      <line x1="40" y1="8" x2="40" y2="18" stroke="#0f766e" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="40" cy="7" r="5.2" fill="#ff6b4a"/>
      <circle cx="40" cy="7" r="2.2" fill="#fff"/>
      <rect x="12" y="30" width="8" height="16" rx="4" fill="#1f7aec"/>
      <rect x="60" y="30" width="8" height="16" rx="4" fill="#1f7aec"/>
      <rect x="16" y="18" width="48" height="40" rx="16" fill="#fff8ef" stroke="#0f766e" stroke-width="2.4"/>
      <rect x="22" y="26" width="36" height="22" rx="11" fill="#043447"/>
      <circle cx="32" cy="36" r="6.2" fill="#fff"/>
      <circle cx="48" cy="36" r="6.2" fill="#fff"/>
      <circle cx="33.4" cy="37" r="3.1" fill="#1f7aec"/>
      <circle cx="49.4" cy="37" r="3.1" fill="#1f7aec"/>
      <circle cx="34.4" cy="35.6" r="1.1" fill="#fff"/>
      <circle cx="50.4" cy="35.6" r="1.1" fill="#fff"/>
      <path d="M31 43.5c2.4 3.2 15.6 3.2 18 0" fill="none" stroke="#ffb703" stroke-width="2.4" stroke-linecap="round"/>
      <circle cx="24" cy="46" r="3.2" fill="#ffb4a2"/>
      <circle cx="56" cy="46" r="3.2" fill="#ffb4a2"/>
      <rect x="28" y="58" width="24" height="14" rx="7" fill="#00a896"/>
      <circle cx="40" cy="65" r="3.2" fill="#ffb703"/>
    </svg>
  `;

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .kids-chat { position: fixed; right: 16px; bottom: 16px; z-index: 11000; font-family: inherit; }
      .kids-chat-toggle {
        width: 78px; height: 78px; border: 3px solid #fff; border-radius: 28px; cursor: pointer;
        background: linear-gradient(165deg, #ffe08a 0%, #ffb703 48%, #ff8a4c 100%);
        box-shadow: 0 8px 0 #d97706, 0 14px 24px rgba(15, 23, 42, 0.2);
        display: grid; place-items: center; padding: 6px 6px 8px; position: relative;
        animation: kids-chat-bob 2.6s ease-in-out infinite;
      }
      .kids-chat-toggle:hover { transform: translateY(-2px) scale(1.04); }
      .kids-chat-toggle:focus-visible { outline: 3px solid #1f7aec; outline-offset: 3px; }
      .kids-chat-toggle .kids-chat-robot { width: 60px; height: 60px; display: block; }
      .kids-chat-label {
        position: absolute; right: calc(100% + 8px); bottom: 24px;
        background: #fff; color: #043447; font-weight: 800; font-size: 0.82rem;
        padding: 6px 10px; border-radius: 999px; white-space: nowrap;
        box-shadow: 0 8px 18px rgba(15, 23, 42, 0.14); pointer-events: none;
      }
      .kids-chat.open .kids-chat-label { display: none; }
      .kids-chat.open .kids-chat-toggle { animation: none; }
      @keyframes kids-chat-bob {
        0%, 100% { transform: translateY(0); }
        50% { transform: translateY(-6px); }
      }
      @media (prefers-reduced-motion: reduce) {
        .kids-chat-toggle { animation: none; }
      }
      .kids-chat-panel {
        position: absolute; right: 0; bottom: 90px; width: min(360px, calc(100vw - 24px));
        background: #fff; border-radius: 20px; box-shadow: 0 18px 40px rgba(15, 23, 42, 0.18);
        display: none; overflow: hidden; border: 1px solid #d7e3ef;
      }
      .kids-chat.open .kids-chat-panel { display: flex; flex-direction: column; height: min(520px, calc(100vh - 140px)); }
      .kids-chat-head {
        padding: 12px 14px; background: linear-gradient(135deg, #0f766e, #1d4ed8); color: #fff;
        display: flex; justify-content: space-between; align-items: center; gap: 8px;
      }
      .kids-chat-brand { display: flex; align-items: center; gap: 8px; min-width: 0; }
      .kids-chat-brand .kids-chat-robot {
        width: 42px; height: 42px; flex: 0 0 auto; background: #ffe08a; border-radius: 14px; padding: 2px;
      }
      .kids-chat-head strong { font-size: 0.98rem; }
      .kids-chat-head small { display: block; opacity: 0.9; font-weight: 600; }
      .kids-chat-topics { display: flex; gap: 6px; padding: 8px 10px; flex-wrap: wrap; background: #f8fafc; }
      .kids-chat-topics button {
        border: 0; border-radius: 999px; padding: 6px 10px; font: inherit; font-weight: 800;
        background: #e2e8f0; color: #0f172a; cursor: pointer; min-height: 36px;
      }
      .kids-chat-topics button.is-active { background: #0f766e; color: #fff; }
      .kids-chat-log { flex: 1; overflow: auto; padding: 12px; display: flex; flex-direction: column; gap: 8px; background: #fff; }
      .kids-chat-msg { max-width: 92%; padding: 8px 10px; border-radius: 14px; font-weight: 650; line-height: 1.4; }
      .kids-chat-msg.bot { align-self: flex-start; background: #ecfeff; color: #134e4a; }
      .kids-chat-msg.me { align-self: flex-end; background: #eff6ff; color: #1e3a8a; }
      .kids-chat-msg.ok { background: #ecfdf5; color: #065f46; }
      .kids-chat-msg.bad { background: #fff7ed; color: #9a3412; }
      .kids-chat-options { display: flex; flex-wrap: wrap; gap: 6px; }
      .kids-chat-options button {
        border: 1px solid #99f6e4; background: #fff; border-radius: 12px; padding: 8px 10px;
        font: inherit; font-weight: 800; cursor: pointer; min-height: 40px;
      }
      .kids-chat-actions { display: flex; gap: 6px; padding: 0 10px 8px; }
      .kids-chat-actions button {
        flex: 1; border: 0; border-radius: 10px; padding: 8px; font: inherit; font-weight: 800;
        background: #f1f5f9; cursor: pointer; min-height: 40px;
      }
      .kids-chat-form { display: flex; gap: 6px; padding: 10px; border-top: 1px solid #e2e8f0; }
      .kids-chat-form input {
        flex: 1; border: 1px solid #cbd5e1; border-radius: 12px; padding: 10px; font: inherit; min-width: 0;
      }
      .kids-chat-form button {
        border: 0; border-radius: 12px; padding: 10px 12px; font: inherit; font-weight: 800;
        background: #2563eb; color: #fff; cursor: pointer;
      }
      @media (max-width: 560px) {
        .kids-chat { right: 10px; bottom: 10px; }
      }
    `;
    document.head.appendChild(style);
  }

  function mount() {
    if (document.querySelector('.kids-chat')) return;
    injectStyle();

    const root = document.createElement('div');
    root.className = 'kids-chat';
    root.innerHTML = `
      <div class="kids-chat-panel" role="dialog" aria-label="Learning chat">
        <div class="kids-chat-head">
          <div class="kids-chat-brand">${ROBOT_ICON}<div><strong>Alpha સાથી</strong><small>પ્રશ્ન પૂછે અને જવાબ સમજાવે</small></div></div>
          <button type="button" class="kids-chat-close" aria-label="Close chat" style="border:0;background:transparent;color:#fff;font-size:1.2rem;cursor:pointer">×</button>
        </div>
        <div class="kids-chat-topics">
          <button type="button" data-topic="mixed" class="is-active">મિક્સ</button>
          <button type="button" data-topic="gk">GK</button>
          <button type="button" data-topic="class">Class</button>
        </div>
        <div class="kids-chat-log" aria-live="polite"></div>
        <div class="kids-chat-actions">
          <button type="button" data-act="next">નવો પ્રશ્ન</button>
          <button type="button" data-act="reveal">જવાબ બતાવો</button>
          <button type="button" data-act="speak">🔊</button>
        </div>
        <form class="kids-chat-form">
          <input name="message" autocomplete="off" placeholder="જવાબ લખો અથવા પ્રશ્ન પૂછો" aria-label="Chat message">
          <button type="submit">મોકલો</button>
        </form>
      </div>
      <button type="button" class="kids-chat-toggle" aria-label="Open learning chat">${ROBOT_ICON}<span class="kids-chat-label">સાથી</span></button>
    `;
    document.body.appendChild(root);

    const log = root.querySelector('.kids-chat-log');
    const form = root.querySelector('.kids-chat-form');
    const input = form.querySelector('input');
    let topic = 'mixed';
    let current = null;
    let asked = [];
    let started = false;
    let lastPrompt = '';
    let answered = 0;
    let sessionAnswers = [];
    let stage = 'quiz';
    let mobile = '';
    const questionsBeforeContact = 2;

    function add(text, kind) {
      const node = document.createElement('div');
      node.className = `kids-chat-msg ${kind || 'bot'}`;
      node.textContent = text;
      log.appendChild(node);
      log.scrollTop = log.scrollHeight;
      return node;
    }

    function showOptions(options) {
      if (!options || !options.length) return;
      const wrap = document.createElement('div');
      wrap.className = 'kids-chat-options';
      options.forEach((option, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = `${index + 1}. ${option}`;
        button.addEventListener('click', () => {
          if (stage !== 'quiz') return;
          submitAnswer(option);
        });
        wrap.appendChild(button);
      });
      log.appendChild(wrap);
      log.scrollTop = log.scrollHeight;
    }

    function askMobile() {
      stage = 'mobile';
      current = null;
      input.placeholder = 'મોબાઇલ નંબર લખો';
      add('સરસ! હવે તમારો મોબાઇલ નંબર લખો.', 'bot');
    }

    function askQuery() {
      stage = 'query';
      current = null;
      input.placeholder = 'તમારો પ્રશ્ન / query લખો';
      add('હવે તમારો પ્રશ્ન (query) લખો.', 'bot');
    }

    async function saveRecord(queryText) {
      try {
        const result = await api('/chat/records', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ mobile, query: queryText, answers: sessionAnswers }),
        });
        add(result.reply || 'રેકોર્ડ સેવ થઈ ગયો.', 'ok');
        const previous = result.previous || [];
        if (previous.length) {
          add('આ નંબરના પહેલાના રેકોર્ડ:', 'bot');
          previous.forEach((row) => add(`${row.query} (${row.score}/${row.asked})`, 'bot'));
        }
        stage = 'done';
        input.placeholder = 'નવો પ્રશ્ન માટે “પ્રશ્ન પૂછો” લખો';
        add('ફરી અભ્યાસ કરવો હોય તો “પ્રશ્ન પૂછો” લખો.', 'bot');
      } catch (error) {
        add(error.message || 'રેકોર્ડ સેવ થયો નથી.', 'bot');
      }
    }

    async function handleContact(value) {
      add(value, 'me');
      if (stage === 'mobile') {
        const digits = value.replace(/\D+/g, '');
        const local = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
        if (!/^[6-9]\d{9}$/.test(local)) {
          add('સાચો 10 અંકનો મોબાઇલ નંબર લખો.', 'bot');
          return;
        }
        mobile = local;
        try {
          const found = await api(`/chat/records?mobile=${encodeURIComponent(mobile)}`);
          const records = found.records || [];
          if (records.length) {
            add(`આ નંબર પર ${records.length} રેકોર્ડ મળ્યા:`, 'bot');
            records.slice(0, 5).forEach((row) => add(row.query, 'bot'));
          } else {
            add('આ નંબર પર પહેલાનો રેકોર્ડ નથી.', 'bot');
          }
        } catch (error) {
          add(error.message || 'રેકોર્ડ મળ્યા નથી.', 'bot');
        }
        askQuery();
        return;
      }
      if (stage === 'query') {
        await saveRecord(value);
      }
    }

    async function askNext() {
      if (stage === 'mobile' || stage === 'query') return;
      stage = 'quiz';
      add('પ્રશ્ન તૈયાર કરી રહ્યો છું…', 'bot');
      try {
        const exclude = asked.slice(-20).join(',');
        current = await api(`/chat/next?topic=${encodeURIComponent(topic)}&exclude=${encodeURIComponent(exclude)}`);
        asked.push(current.id);
        lastPrompt = current.prompt;
        add(`${current.hint ? current.hint + ' — ' : ''}${current.prompt}`, 'bot');
        showOptions(current.options || []);
        if (typeof speak === 'function') speak(current.prompt, 'gu-IN', { paced: false });
      } catch (error) {
        current = null;
        add(error.message || 'પ્રશ્ન લોડ થયો નથી.', 'bot');
      }
    }

    async function submitAnswer(value) {
      const answer = String(value || '').trim();
      if (!answer) return;
      add(answer, 'me');
      if (!current) {
        await askFree(answer);
        return;
      }
      try {
        const result = await api('/chat/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ id: current.id, answer }),
        });
        add(result.reply, result.correct ? 'ok' : 'bad');
        sessionAnswers.push({
          prompt: current.prompt,
          given: answer,
          correct: Boolean(result.correct),
          answer: result.answer || '',
        });
        answered += 1;
        current = null;
        if (answered >= questionsBeforeContact && stage === 'quiz') {
          window.setTimeout(askMobile, 500);
          return;
        }
        window.setTimeout(askNext, 700);
      } catch (error) {
        add(error.message || 'જવાબ ચકાસી શકાયો નથી.', 'bot');
      }
    }

    async function askFree(message) {
      try {
        const result = await api('/chat/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ message }),
        });
        add(result.reply, 'bot');
        if (result.start_quiz) askNext();
      } catch (error) {
        add(error.message || 'જવાબ મળ્યો નથી.', 'bot');
      }
    }

    async function reveal() {
      if (!current) {
        add('પહેલા એક પ્રશ્ન લો.', 'bot');
        return;
      }
      try {
        const result = await api('/chat/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ id: current.id, answer: '__reveal__' }),
        });
        add(`જવાબ: ${result.answer}`, 'bot');
        sessionAnswers.push({
          prompt: current.prompt,
          given: '',
          correct: false,
          answer: result.answer || '',
        });
        answered += 1;
        current = null;
        if (answered >= questionsBeforeContact && stage === 'quiz') {
          window.setTimeout(askMobile, 500);
          return;
        }
        window.setTimeout(askNext, 700);
      } catch (error) {
        add(error.message || 'જવાબ બતાવી શકાયો નથી.', 'bot');
      }
    }

    function openChat() {
      root.classList.add('open');
      if (!started) {
        started = true;
        add('નમસ્તે! હું પ્રશ્ન પૂછીશ. તમે જવાબ આપો, પછી હું સાચો જવાબ કહીશ.', 'bot');
        askNext();
      }
      input.focus();
    }

    root.querySelector('.kids-chat-toggle').addEventListener('click', () => {
      if (root.classList.contains('open')) root.classList.remove('open');
      else openChat();
    });
    root.querySelector('.kids-chat-close').addEventListener('click', () => root.classList.remove('open'));

    root.querySelectorAll('[data-topic]').forEach((button) => {
      button.addEventListener('click', () => {
        topic = button.dataset.topic;
        root.querySelectorAll('[data-topic]').forEach((item) => item.classList.toggle('is-active', item === button));
        current = null;
        if (stage === 'quiz') askNext();
      });
    });

    root.querySelector('[data-act="next"]').addEventListener('click', () => {
      if (stage !== 'quiz') return;
      current = null;
      askNext();
    });
    root.querySelector('[data-act="reveal"]').addEventListener('click', reveal);
    root.querySelector('[data-act="speak"]').addEventListener('click', () => {
      if (lastPrompt && typeof speak === 'function') speak(lastPrompt, 'gu-IN', { paced: false });
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = input.value.trim();
      input.value = '';
      if (!value) return;
      if (stage === 'mobile' || stage === 'query') {
        handleContact(value);
        return;
      }
      if (stage === 'done' && /પ્રશ્ન પૂછો|quiz/i.test(value)) {
        add(value, 'me');
        answered = 0;
        sessionAnswers = [];
        mobile = '';
        stage = 'quiz';
        input.placeholder = 'જવાબ લખો અથવા પ્રશ્ન પૂછો';
        askNext();
        return;
      }
      if (stage === 'done') {
        add(value, 'me');
        add('રેકોર્ડ સેવ થઈ ગયો છે. ફરી શરૂ કરવા “પ્રશ્ન પૂછો” લખો.', 'bot');
        return;
      }
      if (current && !/[?？]$/.test(value) && value.length < 80) {
        submitAnswer(value);
        return;
      }
      add(value, 'me');
      askFree(value);
    });
  }

  window.AlphaChatBot = { mount };
  if (document.body) mount();
})();
