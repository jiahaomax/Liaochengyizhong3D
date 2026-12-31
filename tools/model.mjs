// 各楼独立写入自己的工程、GLB 与清单。--parallel 可并行构建多栋楼。
import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const mac = '/Applications/Blender.app/Contents/MacOS/Blender';
const app = process.env.BLENDER_BIN || (existsSync(mac) ? mac : 'blender');
const scripts = {zhumeng:'build.py', zhuimeng:'wing_build.py', yuanmeng:'wing_build.py', westgate:'westgate_build.py', cat:'cat_build.py'};
const buildings = Object.keys(scripts);
const args = process.argv.slice(2);
const parallel = args.includes('--parallel');
// --assemble 单独使用时只链接本地工程。也可跟在要重建的楼名后面。
const assemble = args.includes('--assemble');
const local = args.includes('--local');
const selected = [...new Set(args.filter(arg => arg !== '--parallel' && arg !== '--assemble' && arg !== '--local'))];
const targets = selected.length || assemble ? selected : buildings;
// 先校验整批参数，避免输错最后一项时先改写前面的工程。
for (const id of targets) if (!buildings.includes(id)) throw Error('未知模型 '+id);

if (local && (targets.length !== 1 || targets[0] !== 'westgate')) {
  throw Error('本机素材仅用于 node tools/model.mjs westgate --local [--assemble]');
}

function build(id) {
  const script = scripts[id] || 'assemble.py';
  let argument = id;
  if (id === 'campus') {
    const plan = readFileSync(new URL('../web/plan.js', import.meta.url),'utf8');
    const site = runInNewContext(plan+'\nsitePlan');
    const corner = key => [site[key][0],site[key][2]];
    argument = JSON.stringify({zhumeng:corner('build'),zhuimeng:corner('chase'),yuanmeng:corner('yuanN'),westgate:[0,0]});
  }
  const child = spawn(app, ['--background', '--factory-startup',
    '--python-exit-code', '1', '--python', 'modeling/'+script, '--', argument, ...(local && id === 'westgate' ? ['--local'] : [])],
    {cwd:root, stdio:'inherit'});
  return new Promise(resolve => {
    child.once('error', error => {
      console.error(id, 'Blender 未能启动，请设置 BLENDER_BIN 指向 Blender 可执行文件', error.message);
    });
    child.once('close', (code, signal) => {
      if (code !== 0) console.error(id, '构建失败', signal ?? code);
      resolve(code === 0 ? 0 : code > 0 ? code : 1);
    });
  });
}

if (parallel) {
  const results = await Promise.all(targets.map(build));
  process.exitCode = results.find(code => code !== 0) ?? 0;
} else {
  for (const id of targets) {
    const code = await build(id);
    if (code) { process.exitCode = code; break; }
  }
}
if (assemble && !process.exitCode) process.exitCode = await build('campus');
