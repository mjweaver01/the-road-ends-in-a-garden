// A small server for looking at the page on this computer: npm start, then open the address it prints.
import http from 'http';
import fs from 'fs';
const port = process.env.PORT || 4173;
http.createServer((q, r) => {
  const m = /^\/stills\/(\d\d)\.jpg$/.exec(q.url), f = m ? `stills/${m[1]}.jpg` : 'index.html';
  if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', m ? 'image/jpeg' : 'text/html; charset=utf-8'); r.end(fs.readFileSync(f));
}).listen(port, () => console.log(`http://localhost:${port}`));
