const mongoose = require('mongoose');

module.exports = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected -> ${mongoose.connection.name}`);
  } catch (err) {
    console.error('Could not connect to MongoDB:', err.message);
    console.error('Check that MongoDB is running and MONGO_URI in .env is correct.');
    process.exit(1);
  }
};
