const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const DATA={};
for(const id of ['ruin','idle','strike','enemy','valley','regent','elites','brazier','menu','sovereigns','court','night','realms','hosts','recruits','company','techniques']){
 DATA[id]='data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'assets',id+'.png')).toString('base64');
}
const js=['logic.js','expedition.js','icons.js','art.js','route.js','menu.js','traits.js','ui.js'].map(read).join('\n');
new vm.Script(js);
const page=read('shell.html').replace('%%STYLE%%',()=>read('ui.css')+'\n'+read('route.css')+'\n'+read('menu.css')+'\n'+read('traits.css')).replace('%%IMAGES%%',()=>JSON.stringify(DATA)).replace('%%CODE%%',()=>js);
const output=path.resolve(__dirname,'../../outputs/잿빛_원정대.html');
fs.mkdirSync(path.dirname(output),{recursive:true});
fs.writeFileSync(output,page);
console.log('HTML '+(Buffer.byteLength(page)/1048576).toFixed(2)+' MB');
