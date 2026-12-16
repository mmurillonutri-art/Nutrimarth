// Protección contra "clickjacking": en el sitio público, la página no se deja mostrar dentro de otro sitio.
if (location.hostname.endsWith('github.io') && window.top !== window.self) {
  try { window.top.location = window.self.location.href; } catch (e) { document.documentElement.style.display = 'none'; }
}
{
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const card = h => t => `<div class="tip"><${h}>${esc(t.titulo)}</${h}><p>${esc(t.texto)}</p></div>`;
  // Los consejos de la semana van bajo el h2 (h3); los de GLP-1 van bajo su propio h3 (h4).
  const fill = (id, list) => { document.getElementById(id).innerHTML = (Array.isArray(list) ? list.slice(0, 6) : []).map(card(id.endsWith('glp') ? 'h4' : 'h3')).join(''); };
  const fmt = f => {
    const [y, m, d] = String(f || '').split('-').map(Number);
    if (!y) return '';
    return new Date(y, m - 1, d).toLocaleDateString('es-CR', {weekday:'long', day:'numeric', month:'long'});
  };
  fetch('tips.json', {cache:'no-store'}).then(r => r.json()).then(data => {
    fill('am-tips', data.adultoMayor?.consejos); fill('am-glp', data.adultoMayor?.glp1);
    fill('ad-tips', data.adultos?.consejos); fill('ad-glp', data.adultos?.glp1);
    document.querySelectorAll('.fecha').forEach(el => el.textContent = data.fecha ? 'Semana del ' + fmt(data.fecha) + '.' : '');
  }).catch(() => {
    ['am-tips','ad-tips'].forEach(id => document.getElementById(id).innerHTML = '<p class="wait">Los consejos de esta semana no cargaron. Recargue la página en un momento para verlos.</p>');
    ['am-glp','ad-glp'].forEach(id => document.getElementById(id).innerHTML = '');
  });

  const tabs = [...document.querySelectorAll('[role=tab]')];
  const show = id => {
    tabs.forEach(t => {
      const on = t.id === id;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t.id));
    t.addEventListener('keydown', e => {
      const to = {ArrowRight: i + 1, ArrowLeft: i - 1 + tabs.length, Home: 0, End: tabs.length - 1}[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const nx = tabs[to % tabs.length];
      show(nx.id); nx.focus();
    });
  });
  const route = () => {
    if (location.hash === '#adultos') { show('t-ad'); document.getElementById('consejos').scrollIntoView(); }
    else if (location.hash === '#adultos-mayores') { show('t-am'); document.getElementById('consejos').scrollIntoView(); }
  };
  window.addEventListener('hashchange', route); route();

  // El botón flotante de WhatsApp se oculta cuando ya se ven los botones para escribir o el pie de página, para no taparlos.
  const fab = document.querySelector('.fab');
  if (fab && 'IntersectionObserver' in window) {
    const seen = new Set();
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
      fab.classList.toggle('away', seen.size > 0);
    });
    ['agendar', 'contacto', 'pie'].forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
  }
}
