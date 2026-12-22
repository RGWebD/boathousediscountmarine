import {chromium} from 'playwright-core'; import {readFileSync} from 'fs'; import {execSync} from 'child_process';
const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
execSync('npx esbuild src/test.js --bundle --minify --outfile=/tmp/s/test.js --log-level=error');
for(const [n,w,h] of [['boat',1440,860],['boat-m',390,780]]){const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:n=='boat'?1.2:2});
await p.setContent('<style>body{margin:0;background:transparent}div{width:100vw;height:100vh}canvas{width:100%;height:100%;display:block}</style><div><canvas></canvas></div>');await p.addScriptTag({content:readFileSync('/tmp/s/test.js','utf8')});await p.evaluate(()=>shot(0));
await p.screenshot({path:`/tmp/s/${n}.png`,omitBackground:true});execSync(`convert /tmp/s/${n}.png -quality 80 site/img/${n}.webp`);}
await b.close();
