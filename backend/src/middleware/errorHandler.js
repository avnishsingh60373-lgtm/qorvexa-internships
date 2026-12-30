const env = require('../config/env');

function errorHandler(err, _req, res, _next) {
  console.error('[Error]', err.name, err.message);

  if (err.type === 'entity.too.large' || err.status === 413) {
    return res.status(413).json({ error: 'Request payload is too large (max 1MB).' });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Malformed JSON in request body.' });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid ID format.' });
  }

  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File size exceeds the 2MB limit.' });
  }

  if (err.name === 'MulterError' || err.message?.includes('Only PNG') || err.message?.includes('Only .csv')) {
    return res.status(400).json({ error: err.message });
  }

  if (err.code === 11000) {
    const keys = Object.keys(err.keyPattern || {});
    return res.status(409).json({
      error: `Duplicate value for ${keys.join(', ') || 'unique field'}.`,
    });
  }

  if (err.name === 'ValidationError') {
    const firstMsg = Object.values(err.errors || {})[0]?.message || 'Validation error';
    return res.status(400).json({ error: firstMsg });
  }

  const status = err.status || 500;
  if (status >= 500 && env.nodeEnv === 'production') {
    return res.status(500).json({ error: 'Internal server error.' });
  }

  return res.status(status).json({
    error: err.message || 'Internal server error',
  });
}

module.exports = errorHandler;
