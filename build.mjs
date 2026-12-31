// 执行 node build.mjs，生成可以双击打开的单文件网页。无需安装 npm 依赖。
import fs from 'node:fs';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
const localArt=process.argv.includes('--local');
const src=name=>fs.readFileSync(new URL('web/'+name,import.meta.url),'utf8');
const bundle = src('index.html')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+src('style.css')+'\n</style>')
 .replace(/<script src="([^"]+)"><\/script>/g,(_,file)=>{
   let js=src(file);
   if(file==='indoor/model.js'){
     const pack={};
     for(const id of ['zhumeng','zhuimeng','yuanmeng','westgate','cat']){
       const localGate=localArt&&id==='westgate';
       const dir=new URL(localGate?'modeling/build/local/':'web/assets/'+id+'/',import.meta.url);
       const meta=JSON.parse(fs.readFileSync(new URL('manifest.json',dir),'utf8'));
       const binary=fs.readFileSync(new URL(id+'.glb',dir));
       if(!!meta.localArtwork!==localGate||localGate&&binary.length!==meta.bytes)throw Error('请核对本机与通用模型 '+id);
       // 本机审阅页单独保存在 output，解压缩推迟到首次请求模型时。
       const bin=(localArt?gzipSync(binary):binary).toString('base64');
       pack[id]={meta,bin,gzip:localArt};
     }
     js=js.replace('const INDOOR_PACK=null;',()=> 'const INDOOR_PACK='+JSON.stringify(pack)+';');
   }
   if(/<\/script/i.test(js))throw Error('检查脚本中的 HTML 结束标签 '+file);
   return '<script>\n'+(file.startsWith('vendor/')?'/*\n'+src('vendor/THREE-LICENSE.txt')+'\n*/\n':'')+js+'\n</script>';
 });
if(localArt)fs.mkdirSync(new URL('output/',import.meta.url),{recursive:true});
const dest=fileURLToPath(new URL(localArt?'output/西门题字本机审阅.html':'聊城一中老校区漫游.html',import.meta.url));
fs.writeFileSync(dest,bundle);
console.log(dest, Buffer.byteLength(bundle),'bytes');
