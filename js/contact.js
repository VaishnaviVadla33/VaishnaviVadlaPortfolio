/* Contact form: messages are delivered to my inbox by FormSubmit (formsubmit.co, free, no account).
   One-time setup: the first message sent triggers a "confirm your email" message from FormSubmit;
   click the link in it, and every message after that arrives normally.
   That email also gives a random code: put it in INBOX in place of the address to keep the address
   out of this file. */
PF.ready(() => {
  const form = document.querySelector('.contact-form');
  const status = form.querySelector('.form-status');
  const btn = form.querySelector('.send-btn');
  const INBOX = 'vaishnavivadla33@gmail.com';

  const setStatus = (msg, kind) => {
    status.textContent = msg;
    status.className = 'form-status mono' + (kind ? ' is-' + kind : '');
  };

  function validate() {
    let ok = true;
    form.querySelectorAll('.field').forEach((f) => {
      const input = f.querySelector('input, textarea');
      const bad = !input.value.trim() || (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim()));
      f.classList.toggle('has-error', bad);
      if (bad) ok = false;
    });
    return ok;
  }
  form.addEventListener('input', (e) => e.target.closest('.field')?.classList.remove('has-error'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.botcheck.checked) return; // spam bot filled the hidden box
    if (!validate()) { PF.sfx('deny'); setStatus('Please fill in your name, a valid email and a message.', 'err'); return; }

    if (location.protocol === 'file:') { // FormSubmit refuses pages opened as a file
      setStatus('Sending only works on the live site or http://localhost, not when the file is opened directly.', 'err');
      return;
    }

    const data = Object.fromEntries(new FormData(form));
    btn.disabled = true;
    setStatus('Sending…');
    try {
      const res = await fetch(`https://formsubmit.co/ajax/${INBOX}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          name: data.name, email: data.email, message: data.message,
          _subject: `Portfolio message from ${data.name}`,
          _replyto: data.email, // "Reply" in the inbox goes to the visitor
          _template: 'table',
        }),
      });
      const json = await res.json();
      if (!res.ok || String(json.success) !== 'true') throw new Error(json.message || 'Failed'); // success comes back as text
      form.reset();
      PF.sfx('sent');
      setStatus("Thanks! Your message is on its way — I'll reply soon.", 'ok');
    } catch (err) {
      console.warn('Contact form:', err.message);
      PF.sfx('deny');
      setStatus("Couldn't send right now. Please try again, or message me on LinkedIn.", 'err');
    } finally {
      btn.disabled = false;
    }
  });
});
