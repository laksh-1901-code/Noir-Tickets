// Tiny event bus: controllers emit, the realtime layer listens (keeps them decoupled)
const { EventEmitter } = require('events');
module.exports = new EventEmitter();
