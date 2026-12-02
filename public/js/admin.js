(async () => {
  await Noir.requireLogin({ admin: true });
  const $ = (s) => document.getElementById(s);

  // tabs
  document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => {
    document.querySelectorAll('[data-tab]').forEach((x) => x.classList.toggle('on', x === b));
    ['events', 'reservations', 'create'].forEach((t) => $('tab-' + t).classList.toggle('hidden', t !== b.dataset.tab));
  }));

  async function loadEvents() {
    const { data } = await Noir.api('/events');
    $('sEvents').textContent = data.length;
    $('evList').innerHTML = data.length ? data.map((e) => `
      <div class="line-item">
        <div><b>${Noir.esc(e.title)}</b><div class="muted">${Noir.esc(e.venue)} | ${Noir.when(e.startsAt)} | ${e.takenSeats.length}/${e.capacity} sold</div></div>
        <div style="display:flex;gap:8px">
          <button data-price="${e._id}" data-cur="${e.ticketPrice}">Change price</button>
          <button class="danger" data-del="${e._id}">Delete</button>
        </div>
      </div>`).join('') : '<p class="muted">No upcoming events.</p>';
    document.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => {
      if (!confirm('Delete this event and cancel all its reservations?')) return;
      try { await Noir.api('/events/' + b.dataset.del, 'DELETE'); Noir.toast('Event deleted'); refresh(); } catch (e) { Noir.toast(e.message, 'error'); }
    }));
    document.querySelectorAll('[data-price]').forEach((b) => (b.onclick = async () => {
      const v = prompt('New ticket price (Rs.)', b.dataset.cur);
      if (v === null || v === '') return;
      try { await Noir.api('/events/' + b.dataset.price, 'PUT', { ticketPrice: Number(v) }); Noir.toast('Price updated'); loadEvents(); } catch (e) { Noir.toast(e.message, 'error'); }
    }));
  }

  async function loadReservations() {
    const { data } = await Noir.api('/reservations');
    const active = data.filter((r) => r.status === 'active');
    $('sRes').textContent = active.length;
    $('sRev').textContent = Noir.money(active.reduce((sum, r) => sum + r.amount, 0));
    $('resList').innerHTML = data.length ? data.map((r) => `
      <div class="line-item">
        <div><b>${Noir.esc(r.event ? r.event.title : 'Event removed')}</b>
          <div class="muted">${Noir.esc(r.customer ? r.customer.name + ' (' + r.customer.email + ')' : 'Unknown')} | Seats ${r.seats.map(Noir.esc).join(', ')} | ${Noir.money(r.amount)}</div></div>
        <div><span class="code">${Noir.esc(r.code)}</span> <span class="status ${r.status}">${r.status}</span></div>
      </div>`).join('') : '<p class="muted">No reservations yet.</p>';
  }

  const refresh = () => { loadEvents(); loadReservations(); };
  refresh();

  $('create').onclick = async () => {
    try {
      await Noir.api('/events', 'POST', {
        title: $('fTitle').value, category: $('fCat').value, venue: $('fVenue').value,
        startsAt: $('fDate').value, ticketPrice: Number($('fPrice').value),
        rows: Number($('fRows').value), seatsPerRow: Number($('fPer').value), description: $('fDesc').value,
      });
      Noir.toast('Event published');
      ['fTitle', 'fVenue', 'fDate', 'fPrice', 'fDesc'].forEach((i) => ($(i).value = ''));
      document.querySelector('[data-tab="events"]').click();
      refresh();
    } catch (e) { Noir.toast(e.message, 'error'); }
  };

  // live: admins are told when anyone reserves
  const socket = Noir.socket();
  socket.on('admin:alert', (p) => { Noir.toast(`${p.customerName} reserved ${p.seats.join(', ')} for ${p.eventTitle}`); refresh(); });
  socket.on('availability', () => loadEvents());
})();
