import { useState } from 'react';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { site } from '../data/site';

const ENDPOINT = 'https://api.web3forms.com/submit';

/**
 * Contact form.
 *
 * Submits over fetch rather than as a native form POST: a plain POST to
 * web3forms navigates the visitor away to a third-party confirmation page and
 * they lose the site. Here the result is reported inline and the page stays put.
 */
const ContactForm = () => {
  // 'idle' | 'sending' | 'sent' | 'error'
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (status === 'sending') return;

    const form = event.currentTarget;
    setStatus('sending');
    setError('');

    try {
      const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form),
      });
      const result = await response.json().catch(() => ({}));

      if (response.ok && result.success !== false) {
        setStatus('sent');
        form.reset();
      } else {
        setStatus('error');
        setError(result.message || 'The message could not be sent.');
      }
    } catch {
      setStatus('error');
      setError('Your message was not sent because the connection failed. It is still in the form, so you can try again.');
    }
  };

  const sending = status === 'sending';

  return (
    <div className="mb-contact-card">
      <form onSubmit={handleSubmit} className="mb-contact-form">
        <input type="hidden" name="access_key" value={site.web3formsKey} />
        <input type="hidden" name="subject" value="New message from shreyashmishra.in" />
        {/* Honeypot: web3forms drops the submission when this is filled. */}
        <input type="checkbox" name="botcheck" className="mb-hidden" tabIndex={-1} aria-hidden="true" />

        <label htmlFor="contact-name">Your name</label>
        <input id="contact-name" className="mb-input" type="text" name="name" autoComplete="name" required disabled={sending} />

        <label htmlFor="contact-email">Your email</label>
        <input id="contact-email" className="mb-input" type="email" name="email" autoComplete="email" required disabled={sending} />

        <label htmlFor="contact-message">Your message</label>
        <textarea id="contact-message" className="mb-input" name="message" rows="5" required disabled={sending}></textarea>

        <button type="submit" className="mb-btn mb-btn--ink" disabled={sending}>
          {sending ? <>Sending <Loader2 size={20} className="mb-spin" aria-hidden="true" /></> : 'Send message'}
        </button>
      </form>

      {/* Always mounted and live, so the outcome is announced to screen readers
          instead of only appearing visually. */}
      <div className="mb-form-status" role="status" aria-live="polite">
        {status === 'sent' && (
          <p className="mb-form-msg mb-form-msg--ok">
            <CheckCircle2 size={20} aria-hidden="true" /> Message sent. Thank you.
          </p>
        )}
        {status === 'error' && (
          <p className="mb-form-msg mb-form-msg--err">
            <AlertCircle size={20} aria-hidden="true" /> {error} You can also email{' '}
            <a href={`mailto:${site.email}`}>{site.email}</a>.
          </p>
        )}
      </div>
    </div>
  );
};

export default ContactForm;
