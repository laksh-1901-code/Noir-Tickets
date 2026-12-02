(async () => {
  await Noir.requireLogin();
  const list = document.getElementById('list');

  async function load() {
    const q = new URLSearchParams();
    const s = document.getElementById('search').value.trim();
    const c = document.getElementById('category').value;
    if (s) q.set('search', s);
    if (c) q.set('category', c);
    const { data } = await Noir.api('/events?' + q);
    if (!data.length) { list.innerHTML = '<p class="muted">Nothing matches. Try another search.</p>'; return; }
    list.innerHTML = data.map((e) => {
      const d = new Date(e.startsAt);
      const low = e.seatsLeft <= 5;
      return `<article class="ev" id="ev-${e._id}">
        <div class="date"><b>${d.getDate()}</b><span>${d.toLocaleString('en-IN', { month: 'short' })}</span></div>
        <div>
          <h3>${Noir.esc(e.title)}</h3>
          <div class="meta"><span class="pill">${Noir.esc(e.category)}</span>${Noir.esc(e.venue)} | ${Noir.when(e.startsAt)}</div>
        </div>
        <div class="price">${Noir.money(e.ticketPrice)}<small class="${low ? 'low' : ''}"><span class="left">${e.seatsLeft}</span> seats left</small></div>
        <a class="btn primary go" href="/event.html?id=${e._id}">Choose seats</a>
      </article>`;
    }).join('');
  }

  let t;
  document.getElementById('search').oninput = () => { clearTimeout(t); t = setTimeout(load, 250); };
  document.getElementById('category').onchange = load;
  await load();

  // live: seats-left counter changes the moment anyone books or cancels
  Noir.socket().on('availability', (p) => {
    const el = document.querySelector(`#ev-${p.eventId} .left`);
    if (el) { el.textContent = p.seatsLeft; el.parentElement.classList.toggle('low', p.seatsLeft <= 5); }
  });
})();
