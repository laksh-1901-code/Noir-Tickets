const express = require('express');
const path = require('path');
const passport = require('passport');
require('./config/passport');
const errorHandler = require('./middleware/errorHandler');

const app = express();
app.use(express.json());
app.use(passport.initialize());
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/health', (req, res) => res.json({ success: true, service: 'noir-tickets' }));
app.use('/api/auth', require('./modules/auth/auth.routes'));
app.use('/api/events', require('./modules/events/event.routes'));
app.use('/api/reservations', require('./modules/reservations/reservation.routes'));
app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'Route not found' }));

app.use(errorHandler);
module.exports = app;
