const Event = require('./event.model');
const Reservation = require('../reservations/reservation.model');
const HttpError = require('../../utils/httpError');
const wrap = require('../../utils/wrap');

const EDITABLE = ['title', 'description', 'category', 'venue', 'startsAt', 'ticketPrice', 'rows', 'seatsPerRow'];
const pickEditable = (body) => Object.fromEntries(EDITABLE.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

// GET /api/events?search=&category=&past=true
exports.list = wrap(async (req, res) => {
  const { search, category, past } = req.query;
  const filter = {};
  if (category) filter.category = category;
  if (search) filter.title = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (past !== 'true') filter.startsAt = { $gte: new Date() };
  const events = await Event.find(filter).sort({ startsAt: 1 });
  res.json({ success: true, count: events.length, data: events });
});

// GET /api/events/:id
exports.getOne = wrap(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new HttpError(404, 'Event not found');
  res.json({ success: true, data: event });
});

// POST /api/events  (admin)
exports.create = wrap(async (req, res) => {
  const event = await Event.create({ ...pickEditable(req.body), createdBy: req.user._id });
  res.status(201).json({ success: true, data: event });
});

// PUT /api/events/:id  (admin)
exports.update = wrap(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new HttpError(404, 'Event not found');
  const changes = pickEditable(req.body);
  const layoutChanged =
    (changes.rows !== undefined && Number(changes.rows) !== event.rows) ||
    (changes.seatsPerRow !== undefined && Number(changes.seatsPerRow) !== event.seatsPerRow);
  if (layoutChanged && event.takenSeats.length) {
    throw new HttpError(400, 'The seating layout cannot change once seats have been sold');
  }
  event.set(changes);
  await event.save();
  res.json({ success: true, data: event });
});

// DELETE /api/events/:id  (admin) - cancels reservations first
exports.remove = wrap(async (req, res) => {
  const event = await Event.findById(req.params.id);
  if (!event) throw new HttpError(404, 'Event not found');
  await Reservation.updateMany({ event: event._id, status: 'active' }, { status: 'cancelled' });
  await event.deleteOne();
  res.json({ success: true, message: 'Event removed and its reservations cancelled' });
});
