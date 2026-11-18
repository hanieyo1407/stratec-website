(() => {
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)];
  const menuToggle = $('#menuToggle');
  const navLinks = $('#navLinks');
  const closeMenu = () => {
    if (!menuToggle || !navLinks) return;
    navLinks.classList.remove('open');
    document.body.classList.remove('menu-open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Open navigation');
    menuToggle.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>';
  };
  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      document.body.classList.toggle('menu-open', isOpen);
      menuToggle.setAttribute('aria-expanded', String(isOpen));
      menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
      menuToggle.innerHTML = isOpen
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>';
    });
    $$('a', navLinks).forEach(link => link.addEventListener('click', closeMenu));
    window.addEventListener('resize', () => { if (window.innerWidth > 760) closeMenu(); });
    const current = document.body.dataset.page;
    $$('[data-nav]', navLinks).forEach(link => {
      if (link.dataset.nav === current) link.setAttribute('aria-current', 'page');
    });
  }

  // Close mobile navigation with the Escape key.
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });

  // Scroll reveal, with a graceful fallback when IntersectionObserver is unavailable.
  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(el => revealObserver.observe(el));
  } else revealEls.forEach(el => el.classList.add('is-visible'));

  // FAQ/service accordion. Multiple open panels are allowed for easier comparison.
  $$('.accordion-trigger').forEach(trigger => {
    trigger.addEventListener('click', () => {
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      trigger.setAttribute('aria-expanded', String(!expanded));
      const item = trigger.closest('.accordion-item');
      if (item) item.classList.toggle('is-open', !expanded);
    });
  });

  // Team directory search and filters.
  const teamCards = $$('.directory-card');
  const search = $('#teamSearch');
  const filterButtons = $$('.filter-button');
  let activeFilter = 'all';
  const filterTeam = () => {
    const query = (search?.value || '').trim().toLowerCase();
    teamCards.forEach(card => {
      const categoryMatch = activeFilter === 'all' || (card.dataset.category || '').split(' ').includes(activeFilter);
      const textMatch = !query || card.textContent.toLowerCase().includes(query);
      card.hidden = !(categoryMatch && textMatch);
    });
    const visible = teamCards.filter(card => !card.hidden).length;
    const result = $('#teamResults');
    if (result) result.textContent = `${visible} ${visible === 1 ? 'profile' : 'profiles'} shown`;
  };
  filterButtons.forEach(button => button.addEventListener('click', () => {
    activeFilter = button.dataset.filter || 'all';
    filterButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    filterTeam();
  }));
  search?.addEventListener('input', filterTeam);

  // Accessible native dialog for profile details.
  const dialog = $('#profileDialog');
  if (dialog) {
    $$('[data-profile]', document).forEach(button => button.addEventListener('click', () => {
      const card = button.closest('.directory-card');
      const name = card?.dataset.name || 'Team member';
      const role = card?.dataset.role || 'Role to be confirmed';
      const bio = card?.dataset.bio || 'An extended biography has not yet been supplied and approved for publication.';
      $('#profileDialogName').textContent = name;
      $('#profileDialogRole').textContent = role;
      $('#profileDialogBio').textContent = bio;
      dialog.showModal();
    }));
    $('.dialog-close', dialog)?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  }

  // Back to top control.
  const backToTop = $('#backToTop');
  if (backToTop) backToTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  // Contact form: submits to the site's own POST /api/contact endpoint when
  // served by the Node server. If the page is opened as plain static files
  // (no server), it falls back to the original mailto preparation.
  const contactForm = $('#contactForm');
  if (contactForm) {
    const serviceField = $('#service', contactForm);
    const params = new URLSearchParams(window.location.search);
    const requestedService = params.get('service');
    if (requestedService && serviceField) {
      const option = [...serviceField.options].find(item => item.value.toLowerCase() === requestedService.toLowerCase() || item.text.toLowerCase() === requestedService.toLowerCase());
      if (option) serviceField.value = option.value;
    }
    const message = $('#message', contactForm);
    const count = $('#messageCount');
    message?.addEventListener('input', () => { if (count) count.textContent = `${message.value.length}/1500`; });

    const prepareMailto = () => {
      const data = new FormData(contactForm);
      const subject = encodeURIComponent(`Consultation enquiry: ${data.get('service')}`);
      const body = encodeURIComponent(
        `Name: ${data.get('name')}\nEmail: ${data.get('email')}\nOrganization: ${data.get('organization') || 'Not provided'}\nArea of interest: ${data.get('service')}\n\nMessage:\n${data.get('message')}\n\nPrivacy acknowledgement: The sender has reviewed the website Privacy Policy.`
      );
      const status = $('#formStatus') || $('#formNote');
      if (status) status.textContent = 'Your email application will open with the enquiry prepared. Review it and press Send in your email app.';
      window.location.href = `mailto:kumbukanin209@gmail.com?subject=${subject}&body=${body}`;
    };

    contactForm.addEventListener('submit', async event => {
      event.preventDefault();
      const honeypot = contactForm.querySelector('[name="company"]');
      if (honeypot && honeypot.value.trim()) return;
      if (!contactForm.reportValidity()) return;
      const status = $('#formStatus') || $('#formNote');
      const submitButton = contactForm.querySelector('[type="submit"]');
      const data = new FormData(contactForm);
      const payload = {
        company: data.get('company') || '',
        name: data.get('name') || '',
        email: data.get('email') || '',
        organization: data.get('organization') || '',
        service: data.get('service') || '',
        message: data.get('message') || '',
        privacyAcknowledgement: data.get('privacyAcknowledgement') === 'on'
      };
      if (submitButton) submitButton.disabled = true;
      if (status) status.textContent = 'Sending your enquiry…';
      try {
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => ({}));
        if (response.ok && result.ok) {
          if (status) status.textContent = result.message || 'Thank you. Your enquiry has been sent.';
          contactForm.reset();
          if (count) count.textContent = '0/1500';
        } else {
          if (status) status.textContent = result.error || 'Your enquiry could not be sent. Please try again, or email kumbukanin209@gmail.com directly.';
        }
      } catch (err) {
        // No server in front of us (e.g. page opened as a plain file) — fall
        // back to preparing an email draft in the visitor's mail application.
        prepareMailto();
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    });
  }

  // Footer year.
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
