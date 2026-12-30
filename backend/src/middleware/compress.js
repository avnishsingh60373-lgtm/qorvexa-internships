const zlib = require('zlib');

const COMPRESSIBLE_RE = /^(application\/(json|javascript|xml)|text\/)/i;
const MIN_BYTES = 1024;

function brotliMiddleware(req, res, next) {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const useBr = /\bbr\b/i.test(acceptEncoding);
  const useGzip = !useBr && /\bgzip\b/i.test(acceptEncoding);
  if (!useBr && !useGzip) return next();

  const origSend = res.send.bind(res);
  res.send = (body) => {
    if (res.headersSent || body === undefined || body === null) {
      return origSend(body);
    }
    if (res.getHeader('Content-Encoding')) {
      return origSend(body);
    }

    const contentType = String(res.getHeader('Content-Type') || '');
    const isJsonObject = typeof body === 'object' && !Buffer.isBuffer(body);
    const shouldCompress = isJsonObject || COMPRESSIBLE_RE.test(contentType);
    if (!shouldCompress) {
      return origSend(body);
    }

    const buf = Buffer.isBuffer(body)
      ? body
      : Buffer.from(isJsonObject ? JSON.stringify(body) : String(body), 'utf8');
    if (buf.length < MIN_BYTES) {
      return origSend(body);
    }

    if (isJsonObject && !contentType) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }

    const encoder = useBr
      ? (input, cb) =>
          zlib.brotliCompress(
            input,
            { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } },
            cb
          )
      : zlib.gzip;

    encoder(buf, (err, compressed) => {
      if (err || !compressed || compressed.length >= buf.length) {
        return origSend(body);
      }
      res.setHeader('Content-Encoding', useBr ? 'br' : 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.removeHeader('Content-Length');
      res.setHeader('Content-Length', String(compressed.length));
      return res.end(compressed);
    });
    return res;
  };
  next();
}

module.exports = brotliMiddleware;
