function errorHandler(err, _req, res, _next) {
  console.error('[Error]', err.message);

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

  return res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
}

module.exports = errorHandler;
