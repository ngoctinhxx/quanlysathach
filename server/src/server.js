import app from './app.js';
import { env } from './config/env.js';

export function startServer() {
  return app.listen(env.port, () => console.log(`SSR + API server listening on ${env.port}`));
}
