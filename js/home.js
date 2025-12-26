const navToggle = document.getElementById('navToggle');
const navMobile = document.getElementById('navMobile');
const navLinksMobile = document.querySelectorAll('.nav-mobile-link');

if (navToggle && navMobile) {
  navToggle.addEventListener('click', () => {
    navMobile.classList.toggle('nav-mobile-open');
  });

  navLinksMobile.forEach(link => {
    link.addEventListener('click', () => {
      navMobile.classList.remove('nav-mobile-open');
    });
  });
}

const yearEl = document.getElementById('year');
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}