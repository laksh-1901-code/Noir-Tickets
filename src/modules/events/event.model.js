const mongoose = require('mongoose');

// Seats are labelled like a real hall: row letter + number (A1, A2 ... C10)
const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true },
    description: { type: String, trim: true, default: '' },
    category: { type: String, enum: ['film', 'music', 'sports', 'stage', 'comedy', 'other'], default: 'film' },
    venue: { type: String, required: [true, 'Venue is required'], trim: true },
    startsAt: { type: Date, required: [true, 'Start time is required'] },
    ticketPrice: { type: Number, required: [true, 'Ticket price is required'], min: [0, 'Price cannot be negative'] },
    rows: { type: Number, required: [true, 'Number of rows is required'], min: 1, max: 20 },
    seatsPerRow: { type: Number, required: [true, 'Seats per row is required'], min: 1, max: 20 },
    takenSeats: { type: [String], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

eventSchema.virtual('capacity').get(function () {
  return this.rows * this.seatsPerRow;
});
eventSchema.virtual('seatsLeft').get(function () {
  return this.rows * this.seatsPerRow - this.takenSeats.length;
});

module.exports = mongoose.model('Event', eventSchema);
