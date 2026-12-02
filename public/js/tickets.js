(async () => {
  await Noir.requireLogin();
  const list = document.getElementById('list');

  async function load() {
    const { data } = await Noir.api('/reservations/mine');
    if (!data.length) { list.innerHTML = '<p class="muted">No tickets yet. <a href="/events.html">Browse events</a>.</p>'; return; }
    list.innerHTML = data.map((r) => `
      <article class="pass ${r.status}">
        <div class="main">
          <h3>${Noir.esc(r.event ? r.event.title : 'Event removed')}</h3>
          <div class="muted">${r.event ? Noir.esc(r.event.venue) + ' | ' + Noir.when(r.event.startsAt) : ''}</div>
          <p>Seats: <b>${r.seats.map(Noir.esc).join(', ')}</b> | ${Noir.money(r.amount)}</p>
        </div>
        <div class="stub">
          <div class="code">${Noir.esc(r.code)}</div>
          <div class="status ${r.status}">${r.status}</div>
          ${r.status === 'active' ? `<button class="danger" data-cancel="${r._id}">Cancel</button>` : ''}
        </div>
      </article>`).join('');
    list.querySelectorAll('[data-cancel]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Cancel this reservation? Your seats will be released.')) return;
      try { await Noir.api(`/reservations/${b.dataset.cancel}/cancel`, 'PUT'); Noir.toast('Reservation cancelled'); load(); }
      catch (e) { Noir.toast(e.message, 'error'); }
    }));
  }
  await load();
})();
