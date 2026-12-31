// 仅由 campus.py pack 对独立发布目录调用。Git 和本机 web/ 保留 Blender 原始产物。
import {existsSync,readFileSync,readdirSync,realpathSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {brotliCompressSync,constants,crc32} from 'node:zlib';
import {pathToFileURL} from 'node:url';

const root=realpathSync(process.argv[2]);
if(root===realpathSync('web')||!existsSync(join(root,'index.html')))throw Error('需要独立的站点打包目录');
const asset=name=>join(root,'assets',name);
const decoder=join(root,'vendor/brotli/brotli_dec_wasm');
const {default:init}=await import(pathToFileURL(decoder+'.js'));
const {decodeGLB}=await import(pathToFileURL(join(root,'indoor/brotli.js')));
await init({module_or_path:readFileSync(decoder+'_bg.wasm')});

let before=0,after=0;
for(const id of readdirSync(asset('')).sort()){
 const dir=asset(id),path=join(dir,id+'.glb');
 if(!existsSync(path))continue;
 const original=readFileSync(path),manifest=join(dir,'manifest.json');
 const data=JSON.parse(readFileSync(manifest,'utf8'));
 const hash=createHash('sha256').update(original).digest('hex');
 if(data.sha256!==hash||data.localArtwork||data.bytes!=null&&data.bytes!==original.length)
  throw Error('请检查模型清单或本机专用内容 '+id);
 const packed=brotliCompressSync(original,{params:{[constants.BROTLI_PARAM_QUALITY]:5}});
 if(packed.length>=original.length)continue;
 const crc=crc32(original);
 const check=decodeGLB(packed,original.length,crc);
 if(!original.equals(new Uint8Array(check)))throw Error('Brotli 往返不一致 '+id);
 const file=id+'.'+hash.slice(0,16)+'.br.bin';
 writeFileSync(join(dir,file),packed,{flag:'wx'});
 data.bytes=original.length;
 data.brotli={file,bytes:packed.length,crc};
 writeFileSync(manifest,JSON.stringify(data)+'\n');
 before+=original.length;after+=packed.length;
 console.log(id,original.length,'->',packed.length,'bytes')
}
if(!after)throw Error('没有生成压缩模型');
console.log('GLB total',before,'->',after,'bytes');
