// 模块 Worker 和发布脚本共用同一份解码逻辑。限制输出长度，避免损坏的流无限扩容。
import init,{BrotliDecStream,BrotliStreamResultCode} from '../vendor/brotli/brotli_dec_wasm.js';

const table=Uint32Array.from({length:256},(_,value)=>{
 for(let bit=0;bit<8;bit++)value=(value>>>1)^((value&1)?0xedb88320:0);
 return value
});
function checksum(bytes){
 let crc=0xffffffff;
 for(let i=0;i<bytes.length;i++)crc=table[(crc^bytes[i])&255]^(crc>>>8);
 return ~crc>>>0
}

export function decodeGLB(input,bytes,crc){
 if(!Number.isSafeInteger(bytes)||bytes<28||bytes>128*1024*1024)throw Error('模型长度异常');
 const out=new Uint8Array(bytes),stream=new BrotliDecStream();
 let from=0,to=0;
 try{
  for(;;){
   const chunk=input.subarray(from,from+65536);
   const result=stream.dec(chunk,262144);
   try{
    const read=result.input_offset,part=result.buf,code=result.code;
    if(read>chunk.length||to+part.length>bytes)throw Error('Brotli 数据越界');
    out.set(part,to);from+=read;to+=part.length;
    if(code===BrotliStreamResultCode.ResultSuccess)break;
    if((!read&&!part.length)||(code===BrotliStreamResultCode.NeedsMoreInput&&from===input.length)){
     throw Error('Brotli 数据不完整')
    }
   }finally{result.free()}
  }
 }finally{stream.free()}
 if(from!==input.length||to!==bytes||checksum(out)!==crc)throw Error('模型校验不符');
 return out.buffer
}

if(typeof self!=='undefined'&&typeof self.postMessage==='function'){
 // 按字节载入，不要求静态托管设置 application/wasm 或 Content-Encoding。
 let ready;
 async function prepare(){
  const res=await fetch(new URL('../vendor/brotli/brotli_dec_wasm_bg.wasm',import.meta.url));
  if(!res.ok)throw Error('解码器 HTTP '+res.status);
  await init({module_or_path:await res.arrayBuffer()})
 }
 self.onmessage=async({data:{key,input,bytes,crc}})=>{
  try{
   await (ready??=prepare());
   const buffer=decodeGLB(new Uint8Array(input),bytes,crc);
   self.postMessage({key,buffer},[buffer])
  }catch(error){self.postMessage({key,error:String(error)})}
 }
}
