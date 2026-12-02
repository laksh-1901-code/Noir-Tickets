// Boots everything: env -> database -> HTTP server -> Socket.IO
require('dotenv').config();
const http = require('http');
const app = require('./src/app');
const connectDB = require('./src/config/db');
const attachRealtime = require('./src/realtime/socket');

const PORT = process.env.PORT || 5001;
const server = http.createServer(app);
attachRealtime(server);

connectDB().then(() => {
  server.listen(PORT, () => console.log(`NOIR running at http://localhost:${PORT}`));
});
