import { Writable } from 'node:stream';
import { renderToPipeableStream } from 'react-dom/server';
import App from './App';
import { setServerLocation } from './content/router';

/**
 * Used only at build time (plugins/prerender.ts): draws one page of the app to HTML in Node, so every
 * page is sent with its real, visible content. The browser then starts the app over it (main.tsx).
 * Waits for every lazily loaded page, so the HTML is complete.
 */
export function render(href: string): Promise<string> {
  setServerLocation(href);
  return new Promise((resolve, reject) => {
    let html = '';
    const sink = new Writable({
      write(chunk, _encoding, done) {
        html += String(chunk);
        done();
      },
      final(done) {
        resolve(html);
        done();
      },
    });
    const stream = renderToPipeableStream(<App />, {
      onAllReady: () => stream.pipe(sink),
      onShellError: reject,
      onError: (error) => reject(error),
    });
  });
}
