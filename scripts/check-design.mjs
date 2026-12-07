import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, join, relative, isAbsolute } from 'node:path';
import { createServer } from 'node:http';

const root = resolve(import.meta.dirname, '..');
const out = join(root, '.tools', 'design-qa');
const profile = join(out, `profile-${Date.now()}`);
await mkdir(profile, { recursive: true });
const staticRoot = join(root, 'docs', 'design');
const http = createServer(async (req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).slice(1);
    const file = resolve(staticRoot, name || 'index.html');
    const rel = relative(staticRoot, file);
    if (rel.startsWith('..') || isAbsolute(rel)) { res.writeHead(403, {'Content-Type':'text/plain'}).end('Forbidden'); return; }
    const body = await readFile(file);
    if (file.endsWith('.svg') && new URL(req.url, 'http://localhost').searchParams.has('view')) {
      res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
      res.end('<!doctype html><html><style>body{margin:0}svg{display:block}</style>' + body.toString('utf8') + '</html>');
      return;
    }
    const type = file.endsWith('.svg') ? 'image/svg+xml' : file.endsWith('.html') ? 'text/html' : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' }); res.end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => http.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${http.address().port}/`;
const browser = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
  '--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
], { windowsHide: true, stdio: 'ignore' });
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
let ws;
try {
  let port;
  for (let i = 0; i < 100; i++) {
    try { port = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; break; }
    catch { await pause(200); }
  }
  if (!port) throw new Error('Browser debug port not ready');
  const [page] = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.addEventListener('open', resolve, { once: true }); ws.addEventListener('error', reject, { once: true }); });
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', ({ data }) => {
    const result = JSON.parse(data);
    if (!pending.has(result.id)) return;
    const item = pending.get(result.id); pending.delete(result.id); clearTimeout(item.timeout);
    result.error ? item.reject(new Error(result.error.message)) : item.resolve(result.result);
  });
  function send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const key = ++id;
      const timeout = setTimeout(() => { pending.delete(key); reject(new Error(`Timeout: ${method}`)); }, 20000);
      pending.set(key, { resolve, reject, timeout }); ws.send(JSON.stringify({ id: key, method, params }));
    });
  }
  await send('Page.enable');
  async function evaluate(expression) {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    return res.result.value;
  }
  async function navigate(file, width, height) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
    const source = await readFile(file, 'utf8');
    const html = file.endsWith('.svg') ? '<!doctype html><html><head><style>body{margin:0}svg{display:block}</style></head><body>'+source+'</body></html>' : source;
    const { frameTree } = await send('Page.getFrameTree');
    await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html });
    if (!file.endsWith('.svg')) await evaluate(`(() => {const b=document.createElement('base'); b.href=${JSON.stringify(base)}; document.head.prepend(b);})()`);
    await evaluate('document.fonts.ready.then(() => true)');
  }
  const manifest = JSON.parse(await readFile(join(root, 'docs/design/manifest.json'), 'utf8'));
  const results = [];
  for (const board of manifest) {
    await navigate(join(root, 'docs/design', board.file), board.width, board.height);
    if (!await evaluate('Boolean(document.querySelector("svg"))')) throw new Error(JSON.stringify({file:board.file,document:await evaluate('({url:location.href,body:document.documentElement.outerHTML.slice(0,1200)})')}));
    const metrics = await evaluate(`(() => {
      const svg = document.querySelector('svg');
      const shapes = [...svg.querySelectorAll('rect,circle,text')];
      const issues = [], pairs = new Map();
      const luminance = c => {
        const rgb = c === 'white' ? [255,255,255] : c.match(/[a-f\\d]{2}/gi).map(v => parseInt(v,16));
        return rgb.map(v => { v/=255; return v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4; }).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
      };
      const texts = shapes.filter(e => e.tagName === 'text' && e.textContent.trim());
      for(const el of texts) {
        const box = el.getBBox(), index = shapes.indexOf(el);
        const x = box.x + 1, y = box.y + box.height / 2;
        const bg = shapes.slice(0,index).reverse().find(e => {
          if(e.tagName !== 'rect' && e.tagName !== 'circle') return false;
          const b=e.getBBox(); return x>=b.x && x<=b.x+b.width && y>=b.y && y<=b.y+b.height;
        });
        if(box.x < -1 || box.y < -1 || box.x+box.width > ${board.width}+1 || box.y+box.height > ${board.height}+1) issues.push({type:'canvas-overflow',text:el.textContent});
        if(bg) {
          const b=bg.getBBox();
          if(box.x+box.width>b.x+b.width+2) issues.push({type:'container-overflow',text:el.textContent,overflow:Math.round(box.x+box.width-b.x-b.width)});
          const fg=el.getAttribute('fill'), back=bg.getAttribute('fill');
          const a=luminance(fg), c=luminance(back), ratio=(Math.max(a,c)+.05)/(Math.min(a,c)+.05);
          const size=Number(el.getAttribute('font-size')), bold=Number(el.getAttribute('font-weight'))>=700;
          const min=size>=24 || (bold && size>=18.66) ? 3 : 4.5;
          pairs.set(fg+'/'+back,{foreground:fg,background:back,ratio:Number(ratio.toFixed(2))});
          if(ratio<min) issues.push({type:'contrast',text:el.textContent,ratio:Number(ratio.toFixed(2)),min});
        }
      }
      for(let i=0;i<texts.length;i++) for(let j=i+1;j<texts.length;j++) {
        const a=texts[i].getBBox(), b=texts[j].getBBox();
        if(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)>2 && Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)>2) issues.push({type:'text-overlap',text:texts[i].textContent,other:texts[j].textContent});
      }
      return {issues,pairs:[...pairs.values()],textCount:texts.length};
    })()`);
    results.push({ file: board.file, ...metrics });
    await writeFile(join(out,'boards.json'),JSON.stringify(results,null,2));
  }
  const gallery = [];
  for (const width of [320,390,768,1024,1440]) {
    await navigate(join(root,'docs/design/index.html'),width,900);
    const result = await evaluate(`({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,links:[...document.querySelectorAll('a[href]')].map(a=>({href:a.getAttribute('href'),name:a.getAttribute('aria-label')||a.textContent.trim()||a.querySelector('img')?.alt})),headings:document.querySelectorAll('h1').length})`);
    gallery.push(result);
  }
  const links = gallery[0].links.filter(l=>!l.href.startsWith('#'));
  for(const link of links) await readFile(join(staticRoot,link.href));
  const keyboard = [];
  await evaluate('document.activeElement?.blur()');
  for(let i=0;i<4;i++) {
    await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
    await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
    keyboard.push(await evaluate(`({name:document.activeElement.getAttribute('aria-label')||document.activeElement.textContent.trim(),outline:getComputedStyle(document.activeElement).outlineStyle,outlineWidth:getComputedStyle(document.activeElement).outlineWidth})`));
  }
  const evidence={boards:results,gallery,keyboard,localLinkTargets:links.length};
  await writeFile(join(out,'results.json'),JSON.stringify(evidence,null,2));
  await mkdir(join(root,'anti-slop'),{recursive:true});
  await writeFile(join(root,'anti-slop','validation-2026-12-06.json'),JSON.stringify(evidence,null,2));
  console.log(JSON.stringify({boards:results.length,issues:results.filter(r=>r.issues.length).map(r=>({file:r.file,issues:r.issues})),gallery:gallery.map(({width,scrollWidth})=>({width,scrollWidth}))},null,2));
  await send('Browser.close');
} finally {
  ws?.close();
  if (browser.exitCode === null) browser.kill();
  http.closeAllConnections(); http.close();
}
