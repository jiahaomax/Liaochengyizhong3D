// 从网页模型的原始文件往返解码，覆盖无原生 Base64 解码器的浏览器。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {gzipSync} from 'node:zlib';

const read=name=>readFileSync(new URL('../web/'+name,import.meta.url));
const script=read('indoor/model.js').toString()+'\ndecodeModelBuffer';
test('本机离线模型无损解压，保留原始包的读取能力',async()=>{
  const unpack=runInNewContext(script+'\nunpackModel',{atob,Blob,DecompressionStream,Response});
  const src=read('assets/zhumeng/zhumeng.glb');
  for(const gzip of [true,false]){
    const bin=(gzip?gzipSync(src):src).toString('base64');
    assert.ok(Buffer.from(await unpack({bin,gzip})).equals(src));
  }
});
test('离线兼容解码与三栋楼、西门和猫的 GLB 逐字节相同',()=>{
  const decode=runInNewContext('Uint8Array.fromBase64=undefined;\n'+script,{atob});
  for(const id of ['zhumeng','zhuimeng','yuanmeng','westgate','cat']){
    const src=read('assets/'+id+'/'+id+'.glb');
    const result=Buffer.from(decode(src.toString('base64')));
    assert.ok(result.equals(src),id);
  }
});
