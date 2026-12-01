import app from '../server.mjs';

const SERVERLESS_RESPONSE_TIMEOUT_MS = 45000;

export default async function handler(req, res) {
  try {
    // Ensure req.url has /api prefix for Express routing if Vercel strips it or rewrites it
    if (req.url && !req.url.startsWith('/api')) {
      req.url = '/api' + (req.url.startsWith('/') ? req.url : '/' + req.url);
    }

    // If the serverless runtime pre-parsed JSON into req.body and drained the request stream,
    // mark req._body = true (except for raw proxy routes) so Express body-parser never hangs.
    if (
      req.body !== undefined &&
      req.body !== null &&
      !Buffer.isBuffer(req.body) &&
      typeof req.body === 'object' &&
      !String(req.url || '').startsWith('/api/supabase')
    ) {
      req._body = true;
    }

    await new Promise((resolve, reject) => {
      let settled = false;

      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        res.removeListener('finish', finish);
        res.removeListener('close', finish);
        res.removeListener('error', onError);
        resolve();
      };

      const onError = (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timeoutId);
        res.removeListener('finish', finish);
        res.removeListener('close', finish);
        res.removeListener('error', onError);
        reject(err);
      };

      // Return structured JSON well before Vercel's 60s plain-text gateway kill
      const timeoutId = setTimeout(() => {
        if (settled) return;
        settled = true;
        res.removeListener('finish', finish);
        res.removeListener('close', finish);
        res.removeListener('error', onError);
        console.error(`[Vercel API Gateway Timeout]: ${req.method} ${req.url} exceeded ${SERVERLESS_RESPONSE_TIMEOUT_MS}ms`);
        if (!res.headersSent) {
          res.setHeader('Content-Type', 'application/json');
          res.status(504).json({
            success: false,
            message: 'The server took too long to respond. Please retry your submission.',
            error: 'UPSTREAM_REQUEST_TIMEOUT'
          });
        }
        resolve();
      }, SERVERLESS_RESPONSE_TIMEOUT_MS);
      timeoutId.unref?.();

      res.once('finish', finish);
      res.once('close', finish);
      res.once('error', onError);

      try {
        app(req, res, (err) => {
          if (err) onError(err);
          else finish();
        });
      } catch (syncErr) {
        onError(syncErr);
      }
    });
  } catch (error) {
    console.error('[Vercel API Gateway Error]:', error);
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json');
      res.status(500).json({
        success: false,
        message: 'An unexpected server error occurred. Please retry.',
        error: error?.message || 'Internal Server Error'
      });
    }
  }
}
