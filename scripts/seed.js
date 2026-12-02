// npm run seed -> wipes the database and inserts demo data
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/modules/auth/user.model');
const Event = require('../src/modules/events/event.model');
const Reservation = require('../src/modules/reservations/reservation.model');

const inDays = (n, h = 19) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h, 0, 0, 0); return d; };

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany(), Event.deleteMany(), Reservation.deleteMany()]);

  const admin = await User.create({ name: 'Studio Admin', email: 'admin@noir.test', password: 'Admin@123', role: 'admin' });
  await User.create({ name: 'Demo Customer', email: 'customer@noir.test', password: 'Guest@123' });

  await Event.create([
    { title: 'Midnight Jazz Sessions', category: 'music', venue: 'Piano Man Jazz Club, Delhi', startsAt: inDays(2, 21), ticketPrice: 1500, rows: 4, seatsPerRow: 8, description: 'Live quartet, low lights, one long set.', createdBy: admin._id },
    { title: 'Dune: Part Two (IMAX)', category: 'film', venue: 'PVR IMAX, Delhi', startsAt: inDays(4, 20), ticketPrice: 650, rows: 6, seatsPerRow: 10, description: 'The desert saga continues on the biggest screen.', createdBy: admin._id },
    { title: 'Delhi Derby: Local Football', category: 'sports', venue: 'Ambedkar Stadium', startsAt: inDays(6, 18), ticketPrice: 400, rows: 5, seatsPerRow: 12, description: 'City rivals meet under floodlights.', createdBy: admin._id },
    { title: 'Late Night Stand-up', category: 'comedy', venue: 'Habitat Centre', startsAt: inDays(8, 21), ticketPrice: 899, rows: 4, seatsPerRow: 10, description: 'Five comics, no filter.', createdBy: admin._id },
    { title: 'The Crucible', category: 'stage', venue: 'Kamani Auditorium', startsAt: inDays(12, 19), ticketPrice: 700, rows: 5, seatsPerRow: 8, description: 'Arthur Miller, directed for a modern audience.', createdBy: admin._id },
  ]);

  console.log('Seed complete.\n  Admin   : admin@noir.test / Admin@123\n  Customer: customer@noir.test / Guest@123');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
