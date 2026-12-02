const Event = require('../events/event.model');
const Reservation = require('./reservation.model');
const HttpError = require('../../utils/httpError');
const wrap = require('../../utils/wrap');
const bus = require('../../utils/bus');
const mailer = require('../../utils/mailer');

const snapshot = (ev) => ({
  eventId: String(ev._id),
  takenSeats: ev.takenSeats,
  seatsLeft: ev.rows * ev.seatsPerRow - ev.takenSeats.length,
});

// "A1".."T20" -> valid for this hall layout?
function seatFits(label, ev) {
  const m = /^([A-T])(\d{1,2})$/.exec(label);
  if (!m) return false;
  const row = m[1].charCodeAt(0) - 65;
  const num = Number(m[2]);
  return row < ev.rows && num >= 1 && num <= ev.seatsPerRow;
}

// POST /api/reservations   { eventId, seats: ["A1","A2"] }
exports.create = wrap(async (req, res) => {
  const { eventId, seats } = req.body;
  if (!eventId || !Array.isArray(seats) || !seats.length) throw new HttpError(400, 'eventId and at least one seat are required');
  const wanted = [...new Set(seats.map((s) => String(s).toUpperCase()))];
  if (wanted.length > 8) throw new HttpError(400, 'You can reserve up to 8 seats at a time');

  const event = await Event.findById(eventId);
  if (!event) throw new HttpError(404, 'Event not found');
  if (event.startsAt < new Date()) throw new HttpError(400, 'This event has already started');
  const bad = wanted.find((s) => !seatFits(s, event));
  if (bad) throw new HttpError(400, `Seat ${bad} does not exist in this hall`);

  // Atomic claim: matches only if NONE of the wanted seats is already taken.
  const claimed = await Event.findOneAndUpdate(
    { _id: eventId, takenSeats: { $nin: wanted } },
    { $push: { takenSeats: { $each: wanted } } },
    { new: true }
  );
  if (!claimed) throw new HttpError(409, 'Someone just took one of those seats. Pick different ones');

  let reservation;
  try {
    reservation = await Reservation.create({
      customer: req.user._id,
      event: event._id,
      seats: wanted,
      amount: wanted.length * event.ticketPrice,
    });
  } catch (err) {
    await Event.updateOne({ _id: eventId }, { $pull: { takenSeats: { $in: wanted } } }); // undo
    throw err;
  }

  bus.emit('seats:changed', snapshot(claimed));
  bus.emit('reservation:made', {
    customerId: String(req.user._id),
    customerName: req.user.name,
    code: reservation.code,
    eventTitle: event.title,
    seats: wanted,
  });

  mailer({
    to: req.user.email,
    subject: `Your tickets for ${event.title} (${reservation.code})`,
    html: `<div style="font-family:Arial,sans-serif">
      <h2>You're going to ${event.title}</h2>
      <p>Hi ${req.user.name}, your reservation is confirmed.</p>
      <p><b>Reference:</b> ${reservation.code}<br>
      <b>Venue:</b> ${event.venue}<br>
      <b>When:</b> ${event.startsAt.toLocaleString()}<br>
      <b>Seats:</b> ${wanted.join(', ')}<br>
      <b>Total:</b> Rs. ${reservation.amount}</p></div>`,
  }).catch((e) => console.error('Mail failed:', e.message));

  res.status(201).json({ success: true, data: reservation });
});

// GET /api/reservations/mine
exports.mine = wrap(async (req, res) => {
  const data = await Reservation.find({ customer: req.user._id })
    .populate('event', 'title venue startsAt')
    .sort({ createdAt: -1 });
  res.json({ success: true, count: data.length, data });
});

// GET /api/reservations  (admin)
exports.all = wrap(async (req, res) => {
  const data = await Reservation.find()
    .populate('customer', 'name email')
    .populate('event', 'title startsAt')
    .sort({ createdAt: -1 });
  res.json({ success: true, count: data.length, data });
});

// GET /api/reservations/:id  (owner or admin)
exports.getOne = wrap(async (req, res) => {
  const r = await Reservation.findById(req.params.id).populate('event', 'title venue startsAt');
  if (!r) throw new HttpError(404, 'Reservation not found');
  if (String(r.customer) !== String(req.user._id) && req.user.role !== 'admin') throw new HttpError(403, 'This is not your reservation');
  res.json({ success: true, data: r });
});

// PUT /api/reservations/:id/cancel  (owner or admin)
exports.cancel = wrap(async (req, res) => {
  const r = await Reservation.findById(req.params.id);
  if (!r) throw new HttpError(404, 'Reservation not found');
  if (String(r.customer) !== String(req.user._id) && req.user.role !== 'admin') throw new HttpError(403, 'This is not your reservation');
  if (r.status === 'cancelled') throw new HttpError(400, 'Already cancelled');

  r.status = 'cancelled';
  await r.save();
  const ev = await Event.findByIdAndUpdate(r.event, { $pull: { takenSeats: { $in: r.seats } } }, { new: true });
  if (ev) bus.emit('seats:changed', snapshot(ev));
  res.json({ success: true, data: r });
});
