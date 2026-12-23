// Makes resume and cover letter PDFs for the main site and every country in content.json.
// Usage: node tools/make-pdfs.js [chrome path]
const http=require('http'),fs=require('fs'),path=require('path'),puppeteer=require('puppeteer-core');
const root=path.join(__dirname,'..','public');
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.css':'text/css','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(b)})});
(async()=>{
 await new Promise(ok=>srv.listen(0,ok));const port=srv.address().port;
 const d=JSON.parse(fs.readFileSync(path.join(root,'content.json'),'utf8'));
 const slugs=['',...((d.places&&d.places.list)||[]).map(p=>p.slug).filter(Boolean)];
 const b=await puppeteer.launch({executablePath:process.argv[2]||process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
 const pg=await b.newPage();
 for(const s of slugs)for(const doc of ['resume','cover-letter']){
  await pg.goto(`http://localhost:${port}/${doc}.html${s?'?for='+s:''}`,{waitUntil:'networkidle0'});
  await pg.waitForSelector('html[data-ready]',{timeout:15000});await pg.evaluate(()=>document.fonts.ready);
  const out=path.join(root,`${doc}${s?'-'+s:''}.pdf`);
  await pg.pdf({path:out,preferCSSPageSize:true,printBackground:true});console.log('made',path.basename(out));
 }
 await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
