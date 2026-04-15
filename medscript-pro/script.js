document.addEventListener('DOMContentLoaded', () => {

  /* ── COUNTER ANIMATION ── */
  function animateCounter(el, target, suffix, duration) {
    const startTime = performance.now();
    function tick(now) {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * eased);
      el.innerHTML = current.toLocaleString() + (suffix ? `<span style="color:var(--amber)">${suffix}</span>` : '');
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  setTimeout(() => {
    document.querySelectorAll('[data-count]').forEach(el => {
      animateCounter(el, parseInt(el.dataset.count, 10), el.dataset.suffix || '', 1400);
    });
  }, 600);

  /* ── SCROLL REVEAL ── */
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.anim').forEach(el => observer.observe(el));

  /* ── HORIZONTAL TIMELINE STEP SWITCHER ── */
  const timelineItems = document.querySelectorAll('.timeline-item');
  const stepPanels = document.querySelectorAll('.step-panel');
  let currentStep = 0;
  let autoTimer;

  function setStep(index) {
    timelineItems.forEach(t => t.classList.remove('active'));
    stepPanels.forEach(p => p.classList.remove('active'));
    timelineItems[index]?.classList.add('active');
    stepPanels[index]?.classList.add('active');
    currentStep = index;
  }

  function nextStep() { setStep((currentStep + 1) % timelineItems.length); }

  function startAuto() {
    clearInterval(autoTimer);
    autoTimer = setInterval(nextStep, 3200);
  }

  timelineItems.forEach((item, i) => {
    item.addEventListener('click', () => { setStep(i); startAuto(); });
  });

  setStep(0);
  startAuto();

  /* ── MOBILE HAMBURGER ── */
  const hamburger = document.querySelector('.hamburger');
  const navLinks = document.querySelector('.nav-links');
  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      const isOpen = navLinks.classList.contains('mobile-open');
      if (isOpen) {
        navLinks.classList.remove('mobile-open');
        Object.assign(navLinks.style, { display: '' });
      } else {
        navLinks.classList.add('mobile-open');
        Object.assign(navLinks.style, {
          display: 'flex', flexDirection: 'column',
          position: 'absolute', top: '68px', left: '0', right: '0',
          background: 'rgba(8,11,20,.97)', padding: '20px 24px', gap: '18px',
          borderBottom: '1px solid var(--border)', zIndex: '200'
        });
      }
    });
  }

  /* ── NAVBAR SHADOW ON SCROLL ── */
  const navbar = document.querySelector('.navbar');
  window.addEventListener('scroll', () => {
    navbar.style.boxShadow = window.scrollY > 10 ? '0 4px 32px rgba(0,0,0,.4)' : 'none';
  });
});
