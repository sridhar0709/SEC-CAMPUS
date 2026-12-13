import {readFile,readdir,mkdir,writeFile,copyFile} from 'node:fs/promises';
const read=p=>readFile(new URL(p,import.meta.url),'utf8');
const embedded=await Promise.all([['HTML','index.html'],['STYLE','style.css'],['CLIENT','app.js'],['EXCEL_CLIENT','vendor/excel/exceljs.min.js']].map(async([k,p])=>'const '+k+'='+JSON.stringify(await read(p))+';'));
const mods=await Promise.all((await readdir('vendor/qr')).filter(f=>f.endsWith('.js')).map(async f=>JSON.stringify('./'+f.slice(0,-3))+':function(require,module,exports){'+await read('vendor/qr/'+f)+'\n}'));
const qr='const qrMap={'+mods.join(',')+'};const qrCache={};function qrRequire(k){if(!qrCache[k]){let m={exports:{}};qrMap[k](qrRequire,m,m.exports);qrCache[k]=m.exports}return qrCache[k]}';
const college = JSON.parse(await read('college.json'));
const logo=(await readFile(new URL('college-logo.png',import.meta.url))).toString('base64');
async function bundledLibrary(name,file){
 const source=await read('vendor/pdf/'+file);
 return 'let cached'+name+';function '+name+'(){if(cached'+name+')return cached'+name+';const module={exports:{}};const exports=module.exports;'+source+'\nreturn cached'+name+'=module.exports}';
}
const font=(await readFile(new URL('vendor/pdf/tamil.ttf',import.meta.url))).toString('base64');
const worker=[await bundledLibrary('loadPdfLibrary','pdf-lib.min.js'),await bundledLibrary('loadLetterFontkit','fontkit.umd.min.js'),'const LETTER_FONT='+JSON.stringify(font)+';',await read('signatures.js'),await read('letters.js'),'const LOGO='+JSON.stringify(logo)+';',qr,'const college='+JSON.stringify(college)+';',...embedded,await read('catalog.js'),await read('intelligence.js'),await read('domain.js'),await read('mail.js'),await read('server.js')].join('\n');
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await writeFile('dist/server/index.js',worker);await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
