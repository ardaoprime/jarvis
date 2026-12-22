/* En-tête : menu du téléphone, page en cours, apparition des blocs */
{
  const menu = document.querySelector('.menu'), burger = document.querySelector('.burger');
  burger?.addEventListener('click', () => {
    const ouvert = menu.classList.toggle('ouvert');
    burger.setAttribute('aria-expanded', String(ouvert));
  });
  menu?.addEventListener('click', (e) => { if (e.target.closest('a')) { menu.classList.remove('ouvert'); burger?.setAttribute('aria-expanded', 'false'); } });
  const ici = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.menu a').forEach((a) => { if (a.getAttribute('href') === ici) a.setAttribute('aria-current', 'page'); });
  const vu = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); vu.unobserve(e.target); } }), { threshold: .15 });
  document.querySelectorAll('.apparait').forEach((x) => vu.observe(x));
}
