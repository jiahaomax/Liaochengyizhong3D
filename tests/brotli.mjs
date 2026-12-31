// 复用浏览器的 WASM 字节与解码代码，网络和 Worker 消息由内存代替。
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {brotliCompressSync,constants,crc32} from 'node:zlib';
import init from '../web/vendor/brotli/brotli_dec_wasm.js';
import {decodeGLB} from '../web/indoor/brotli.js';

const read=file=>readFileSync(new URL('../web/'+file,import.meta.url));
await init({module_or_path:read('vendor/brotli/brotli_dec_wasm_bg.wasm')});
const glb=read('assets/cat/cat.glb'),meta=JSON.parse(read('assets/cat/manifest.json'));
const compressed=brotliCompressSync(glb,{params:{[constants.BROTLI_PARAM_QUALITY]:5}});
const file='cat.'+meta.sha256.slice(0,16)+'.br.bin';
const br={file,bytes:compressed.length,crc:crc32(glb)};
const loader=read('indoor/model.js')+'\nloadModelData';
const base='assets/cat/';

test('发布解码器恢复原字节，拒绝截断、多余数据、错误长度与校验值',()=>{
 assert.deepEqual(Buffer.from(decodeGLB(compressed,glb.length,br.crc)),glb);
 assert.throws(()=>decodeGLB(compressed.subarray(0,-12),glb.length,br.crc));
 assert.throws(()=>decodeGLB(Buffer.concat([compressed,Buffer.from([1])]),glb.length,br.crc));
 assert.throws(()=>decodeGLB(compressed,glb.length-1,br.crc));
 assert.throws(()=>decodeGLB(compressed,glb.length,br.crc^1))
});

for(const mode of ['compressed','old','404','corrupt','blocked']){
 test('模型请求 '+mode+' 使用相对地址，按需回退一次',async()=>{
  const requests=[],warnings=[];
  class Worker{
   constructor(url,options){
    assert.equal(url,'indoor/brotli.js');
    assert.equal(options.type,'module');
    if(mode==='blocked')throw Error('Worker disabled')
   }
   postMessage({key,input,bytes,crc}){
    queueMicrotask(()=>{
     let data;
     try{data={key,buffer:decodeGLB(new Uint8Array(input),bytes,crc)}}
     catch(e){data={key,error:String(e)}}
     this.onmessage({data})
    })
   }
  }
  const load=runInNewContext(loader,{Worker,WebAssembly,TextDecoder,clearTimeout,setTimeout:()=>0,
   console:{warn:(...args)=>warnings.push(args)},
   fetch:async url=>{
    requests.push(url);
    if(url===base+'manifest.json')return {ok:true,json:()=>mode==='old'?meta:{...meta,brotli:br}};
    if(url===base+'cat.glb')return {ok:true,arrayBuffer:()=>Uint8Array.from(glb).buffer};
    assert.equal(url,base+file);
    const bytes=Uint8Array.from(compressed);
    if(mode==='corrupt')bytes[bytes.length-52]^=8;
    return {ok:mode!=='404',status:404,arrayBuffer:()=>bytes.buffer}
   }});
  const {buffer}=await load('cat');
  assert.deepEqual(Buffer.from(buffer),glb);
  assert.deepEqual(requests,[base+'manifest.json',...(mode==='old'?[]:[base+file]),
   ...(mode==='compressed'?[]:[base+'cat.glb'])]);
  assert.equal(warnings.length,['old','compressed'].includes(mode)?0:1)
 })
}
