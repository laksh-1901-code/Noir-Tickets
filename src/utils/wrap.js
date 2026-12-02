// wrap(async (req,res)=>{...}) -> forwards rejected promises to the error handler
module.exports = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
