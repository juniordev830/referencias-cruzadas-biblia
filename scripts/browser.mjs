import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { chromium } from 'playwright';
import { performance } from 'node:perf_hooks';

const root = resolve('dist');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.woff2':'font/woff2', '.txt':'text/plain' };
const server = createServer(async (req,res) => {
  try {
    const path = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
    const file = path === root ? resolve(root,'index.html') : path;
    if (!file.startsWith(root + sep)) throw Error();
    res.setHeader('Content-Type',types[extname(file)] || 'application/octet-stream');
    res.end(await readFile(file));
  } catch { res.writeHead(404).end(); }
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const url = 'http://127.0.0.1:' + server.address().port;
let browser;
const storageKey = 'referencias-favoritos-v1';
const saved = {book:'MT',chapter:4,start:4,end:4};
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args:['--no-sandbox'] });
  const context = await browser.newContext({ acceptDownloads:true, viewport:{width:390,height:844} });
  await context.route('**/*', route=>route.request().url().startsWith(url+'/') ? route.continue() : route.abort());
  const page = await context.newPage();
  await page.goto(url);
  await page.getByRole('heading',{name:'Mateus 4:4',exact:true}).waitFor();
  await page.getByLabel('Tema').selectOption('Promessa e fé');
  await page.getByText('O tema selecionado não tem conexões para esta passagem.').waitFor();
  await page.getByRole('button',{name:'Limpar filtro de tema'}).click();
  const exportEvent = page.waitForEvent('download');
  await page.getByRole('button',{name:'Exportar só referências'}).click();
  const exported = await exportEvent;
  assert.equal(await readFile(await exported.path(),'utf8'),'# Referências de Mateus 4:4\n\n- Deuteronômio 8:3\n');
  const stale = await context.newPage();
  await stale.goto(url);
  await stale.getByRole('heading',{name:'Mateus 4:4',exact:true}).waitFor();
  await stale.evaluate(k=>new Promise(resolve=>{
    navigator.locks.request('referencias-biblicas:' + k, ()=>new Promise(release=>{
      window.releaseFavoriteLock=release;
      resolve();
    }));
  }),storageKey);
  await page.getByRole('button',{name:'Favorito',exact:true}).click();
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),storageKey),null);
  await stale.evaluate(()=>window.releaseFavoriteLock());
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||'[]').length===1,storageKey);
  await stale.getByRole('button',{name:'Deuteronômio 8:3',exact:true}).first().click();
  await stale.getByRole('button',{name:'Favorito',exact:true}).click();
  await stale.getByRole('alert').filter({hasText:'Outra aba alterou'}).waitFor();
  assert.deepEqual(JSON.parse(await page.evaluate(k=>localStorage.getItem(k),storageKey)),[saved]);
  const backupEvent=page.waitForEvent('download');
  await page.getByRole('button',{name:'Baixar cópia de favoritos'}).click();
  assert.deepEqual(JSON.parse(await readFile(await (await backupEvent).path(),'utf8')),{version:1,kind:'favoritos',entries:[saved]});
  const input=page.getByLabel('Restaurar favoritos de uma cópia');
  await input.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,kind:'favoritos',entries:[saved,saved]}))});
  await page.getByText('Cópia inválida ou acima de 8 MB.').waitFor();
  assert.deepEqual(JSON.parse(await page.evaluate(k=>localStorage.getItem(k),storageKey)),[saved]);
  await input.setInputFiles({name:'bad-utf8.json',mimeType:'application/json',buffer:Buffer.from([0xff,0xfe])});
  await page.getByText('Cópia inválida ou acima de 8 MB.').waitFor();
  await input.setInputFiles({name:'wrong-kind.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,kind:'historico',entries:[]}))});
  await page.getByText('Cópia inválida ou acima de 8 MB.').waitFor();
  page.once('dialog',d=>d.accept());
  await input.setInputFiles({name:'good.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,kind:'favoritos',entries:[]}))});
  await page.waitForFunction(k=>localStorage.getItem(k)==='[]',storageKey);
  await page.reload();
  await page.getByText('Salve uma passagem para voltar a ela.').waitFor();
  await page.getByRole('button',{name:'Deuteronômio 8:3',exact:true}).first().click();
  const historyKey='referencias-historico-v1';
  await page.waitForFunction(k=>JSON.parse(localStorage.getItem(k)||'[]').length===1,historyKey);
  const historyEvent=page.waitForEvent('download');
  await page.getByRole('button',{name:'Baixar cópia de histórico'}).click();
  const historyBackup=JSON.parse(await readFile(await (await historyEvent).path(),'utf8'));
  assert.deepEqual(historyBackup,{version:1,kind:'historico',entries:[{book:'DT',chapter:8,start:3,end:3}]});
  const historyInput=page.getByLabel('Restaurar histórico de uma cópia');
  page.once('dialog',d=>d.accept());
  await historyInput.setInputFiles({name:'history.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:1,kind:'historico',entries:[]}))});
  await page.waitForFunction(k=>localStorage.getItem(k)==='[]',historyKey);
  await page.goto(url);
  await page.getByRole('heading',{name:'Mateus 4:4',exact:true}).waitFor();
  for (const width of [320,390,768,1440]) {
    await page.setViewportSize({width,height:900});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+width);
  }
  const fallback = await context.newPage();
  await fallback.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
  await fallback.goto(url);
  await fallback.getByRole('button',{name:'Favorito',exact:true}).click();
  await fallback.getByRole('alert').filter({hasText:'não oferece Web Locks'}).waitFor();
  assert.equal(await fallback.evaluate(k=>localStorage.getItem(k),storageKey),'[]');
  const samples=[];
  for(let i=0;i<5;i++){
    const start=performance.now();
    await page.reload();
    await page.getByRole('heading',{name:'Mateus 4:4',exact:true}).waitFor();
    samples.push(performance.now()-start);
  }
  console.log('Browser E2E: filtros, exportação, concorrência, backup, restauração, responsividade e Web Locks: OK. Chromium '+browser.version());
  console.log('Mediana de 5 recargas até título visível: '+samples.sort((a,b)=>a-b)[2].toFixed(2)+' ms');
}finally{
  await browser?.close();
  await new Promise(ok=>server.close(ok));
}
