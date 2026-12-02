(async () => {
  await Noir.requireLogin();
  const id = new URLSearchParams(location.search).get('id');
  if (!id) return (location.href = '/events.html');
  const $ = (s) => document.getElementById(s);

  let ev;
  let picked = new Set();
  try { ev = (await Noir.api('/events/' + id)).data; }
  catch (e) { Noir.toast(e.message, 'error'); return setTimeout(() => (location.href = '/events.html'), 1200); }

  $('title').textContent = ev.title;
  $('info').textContent = `${ev.venue} | ${Noir.when(ev.startsAt)}`;
  $('each').textContent = Noir.money(ev.ticketPrice);

  function draw() {
    const hall = $('hall');
    hall.innerHTML = '';
    for (let r = 0; r < ev.rows; r++) {
      const letter = String.fromCharCode(65 + r);
      const row = document.createElement('div');
      row.className = 'seat-row';
      row.innerHTML = `<span class="row-label">${letter}</span>`;
      for (let n = 1; n <= ev.seatsPerRow; n++) {
        const label = letter + n;
        const b = document.createElement('button');
        b.className = 'seat';
        b.textContent = n;
        b.setAttribute('aria-label', 'Seat ' + label);
        if (ev.takenSeats.includes(label)) { b.classList.add('taken'); b.disabled = true; }
        else if (picked.has(label)) b.classList.add('on');
        b.onclick = () => { picked.has(label) ? picked.delete(label) : picked.add(label); draw(); };
        row.appendChild(b);
      }
      hall.appendChild(row);
    }
    const list = [...picked];
    $('sel').textContent = list.length ? list.join(', ') : 'Nothing selected yet';
    $('total').textContent = Noir.money(list.length * ev.ticketPrice);
    $('book').disabled = !list.length;
  }
  draw();

  // ---- real time ----
  const socket = Noir.socket();
  socket.on('connect', () => socket.emit('event:join', id));
  if (socket.connected) socket.emit('event:join', id);

  socket.on('seats:changed', (p) => {
    if (p.eventId !== id) return;
    ev.takenSeats = p.takenSeats;
    picked.forEach((s) => ev.takenSeats.includes(s) && picked.delete(s)); // someone else got it
    draw();
  });
  socket.on('reservation:made', (p) => Noir.toast(`Reserved ${p.seats.join(', ')} (${p.code})`));

  $('book').onclick = async () => {
    try {
      const { data } = await Noir.api('/reservations', 'POST', { eventId: id, seats: [...picked] });
      Noir.toast(`Confirmed. Reference ${data.code}`);
      picked.clear();
      setTimeout(() => (location.href = '/tickets.html'), 1200);   // go to the tickets page
    } catch (e) { Noir.toast(e.message, 'error'); }
  };

  // ---- chat ----
  const send = () => {
    const text = $('msg').value.trim();
    if (!text) return;
    socket.emit('chat:send', { eventId: id, text });
    $('msg').value = '';
  };
  $('send').onclick = send;
  $('msg').onkeydown = (e) => e.key === 'Enter' && send();
  socket.on('chat:message', (m) => {
    const d = document.createElement('div');
    d.innerHTML = `<b>${Noir.esc(m.name)}</b> ${Noir.esc(m.text)}`;
    $('log').appendChild(d);
    $('log').scrollTop = 1e9;
  });
})();
