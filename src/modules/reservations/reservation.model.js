const mongoose = require('mongoose');
const crypto = require('crypto');

const reservationSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true, default: () => 'NX-' + crypto.randomBytes(3).toString('hex').toUpperCase() },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    seats: { type: [String], validate: [(v) => v.length > 0, 'Pick at least one seat'] },
    amount: { type: Number, required: true },
    status: { type: String, enum: ['active', 'cancelled'], default: 'active' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Reservation', reservationSchema);
