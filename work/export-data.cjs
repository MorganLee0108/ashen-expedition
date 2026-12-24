// Export the tables used by the offline game, without reading browser or save data.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash}=require('node:crypto');
const src=path.join(__dirname,'game'),out=path.join(__dirname,'..','raw-data');
const modules=['logic','expedition','icons','art','traits'];
const code=modules.map(name=>fs.readFileSync(path.join(src,name+'.js'),'utf8')).join('\n');
// art.js initializes its canvases when loaded. No drawing is needed here.
const canvas=()=>({getContext:()=>({})});
const tables=vm.runInNewContext(code+`
;({
 heroes:HEROES,
 enemies:DB.filter(d=>d.foe),
 synergies:{steps:TRAIT_STEPS,traits:TAGS,members:traitMembers.map(group=>group.map(h=>h.id))},
 combat:{ranks:RANKS,initialFormation:HOME,preferredSlots:Object.fromEntries(HERO_IDS.map(id=>[id,rankPreference(id)])),patterns:PATTERNS,enemyFirst},
 chapters:{chapters:CHAPTERS,foes:CHAPTER_FOES,final:FINAL_GATE,nodeTypes:TYPES},
 equipment:{slots:GEAR_SLOTS,items:START_ITEMS,emblems:EMBLEMS,emblemLimit:EMBLEM_LIMIT,
  recipes:RECIPES.map((ingredients,i)=>({ingredients,result:i+3})),gearByTier},
 relics:{items:RELICS,upgrades:RELIC_UPGRADES,colors:relicColors},
 economy:{heroTiers:HERO_TIERS,heroPools:HERO_POOLS,xpThresholds:BORDER,xpPrice:XP_PRICE,rerollPrice:REROLL_PRICE,
  initialUnlocks:freshBook(),fightDrops:FIGHT_DROPS,heroOdds:[3,4,5,6].map(level=>({level,
   shop:heroOdds(level),battle:heroOdds(level,'battle'),elite:heroOdds(level,'elite'),boss:heroOdds(level,'boss')}))},
 sprites:{rects,face,sizeMod,strikeMod,sovereignRects,sovereignFaces,hostRects,eliteFaces,companyRects,newFaces,techniqueCrops},
 icons:{paths,crest}
})`,{document:{createElement:canvas,getElementById:canvas}});
const images=path.join(src,'assets');
tables.images=fs.readdirSync(images).filter(s=>s.endsWith('.png')).sort().map(name=>{
 const data=fs.readFileSync(path.join(images,name));
 return {file:'work/game/assets/'+name,width:data.readUInt32BE(16),height:data.readUInt32BE(20),
  bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')};
});
fs.mkdirSync(out,{recursive:true});
for(const [name,value] of Object.entries(tables)){
 fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(value,null,2)+'\n');
}
console.log(Object.keys(tables).length+' tables, '+tables.images.length+' PNGs');
