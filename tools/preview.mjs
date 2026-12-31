// 默认只提供 web/。--local 仅在回环地址替换两份西门资源。
import {createServer} from 'node:http';
import {createReadStream,readFileSync} from 'node:fs';
import {createBrotliCompress,constants} from 'node:zlib';
import {readdir,stat} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';
import {fileURLToPath} from 'node:url';
import {extname,join} from 'node:path';

const root=fileURLToPath(new URL('../web/',import.meta.url));
const localArt=process.argv.includes('--local');
const port=Number(process.argv.find(v=>v.startsWith('--port='))?.slice(7)??(localArt?5188:4178));
if(!Number.isInteger(port)||port<1||port>65535)throw Error('预览端口无效');
const types={
  '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
  '.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8',
  '.glb':'model/gltf-binary','.bin':'application/octet-stream','.wasm':'application/wasm','.txt':'text/plain; charset=utf-8'
};
const files=new Map();
async function index(folder,prefix){
  for(const entry of await readdir(folder,{withFileTypes:true})){
    const local=join(folder,entry.name), key=prefix+entry.name;
    if(entry.isDirectory())await index(local,key+'/');
    else if(entry.isFile()&&types[extname(local)])files.set(key,local);
  }
}
await index(root,'/');
files.set('/',files.get('/index.html'));
if(localArt){
  const folder=fileURLToPath(new URL('../modeling/build/local/',import.meta.url));
  const manifest=join(folder,'manifest.json'),model=join(folder,'westgate.glb');
  const meta=JSON.parse(readFileSync(manifest,'utf8'));
  if(!meta.localArtwork||meta.bytes!==(await stat(model)).size)throw Error('请先重建西门本机版');
  files.set('/assets/westgate/manifest.json',manifest);
  files.set('/assets/westgate/westgate.glb',model);
}

const server=createServer(async (request,response)=>{
  if(!['GET','HEAD'].includes(request.method)){
    response.writeHead(405,{Allow:'GET, HEAD'}).end();return;
  }
  const file=files.get(request.url.split('?')[0]);
  if(!file){response.writeHead(404).end();return;}
  try{
    const info=await stat(file);
    // 保持 GLB 逐字节不变，浏览器在解码模型前自动还原 HTTP 内容。
    const br=info.size>1024&&(request.headers['accept-encoding']||'').split(',').some(v=>v.trim()==='br');
    const etag='"'+info.size+'-'+info.mtimeMs+(br?'-br':'')+'"';
    response.setHeader('Vary','Accept-Encoding');
    if(br)response.setHeader('Content-Encoding','br');
    response.setHeader('Cache-Control','no-cache');
    response.setHeader('ETag',etag);
    if(request.headers['if-none-match']===etag){response.writeHead(304).end();return;}
    response.setHeader('Content-Type',types[extname(file)]);
    if(!br)response.setHeader('Content-Length',info.size);
    if(request.method==='HEAD'){response.end();return;}
    const transforms=br?[createBrotliCompress({params:{[constants.BROTLI_PARAM_QUALITY]:5}})]:[];
    await pipeline(createReadStream(file),...transforms,response);
  }catch(error){
    if(!response.headersSent&&!response.destroyed)response.writeHead(error.code==='ENOENT'?404:500).end();
  }
});
server.on('error',error=>{
  console.error(error.code==='EADDRINUSE'?port+' 端口已占用，请先查看现有的本地预览。':error.message);
  process.exitCode=1;
});
server.listen({host:'127.0.0.1',port,backlog:128},()=>{
  console.log('双街老校区漫游 http://127.0.0.1:'+port+'/',localArt?'含本机题字，仅供本机审阅':'');
});
