const assert=require("node:assert/strict");require("../garden-model.js");const M=globalThis.GardenModel;
const s=M.fresh();
for(const id of M.species){
 assert.equal(M.plant(s,id),true);assert.equal(M.plant(s,id),false);assert.equal(M.add(s,id),false);
 for(let n=0;n<=40;n++){const markup=M.flowerMarkup({...s.plants[id],stage:n/10});assert.ok(markup.length>0);assert.ok(!/NaN|Infinity|undefined/.test(markup));}
 for(let i=0;i<4;i++)assert.equal(M.water(s,id),true);
 assert.equal(M.water(s,id),false);
 const mark=M.flowerMarkup(s.plants[id]);assert.equal(mark,M.flowerMarkup(s.plants[id]));
 assert.ok(M.potSvg(s.plants[id]).includes(mark));const single=M.fresh();single.plants[id]={...s.plants[id]};assert.equal(M.add(single,id),true);assert.ok(M.bouquetSvg(single,"Garden").includes(mark));if(s.bouquet.length<M.MAX_STEMS)assert.equal(M.add(s,id),true);
}
assert.equal(s.bouquet.length,M.MAX_STEMS);assert.equal(M.move(s,"rose",1),true);assert.equal(M.remove(s,"rose"),true);assert.equal(M.add(s,"rose"),true);
assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(s))),s);
assert.ok(M.bouquetSvg(s,"<Test &>").includes("&lt;Test &amp;&gt;"));
assert.equal(M.normalize({...s,plants:{rose:{stage:3.5}}}).plants.rose,undefined);
console.log("Garden model: eighteen species, 738 visual stages, deterministic shared geometry, stage rules, saved state and SVG escaping PASS.");

const legacy={version:1,plants:s.plants,bouquet:s.bouquet.slice(),wrap:"blush",ribbon:"gold",greenery:false};
const migrated=M.normalize(legacy);assert.equal(migrated.wrapped,true);assert.equal(migrated.paperStyle,"plain");assert.equal(migrated.ribbonStyle,"bow");assert.deepEqual(migrated.bouquet,legacy.bouquet);
const unwrapped=M.bouquetSvg(s,"Garden");assert.ok(!unwrapped.includes('class="wrap-left"'));assert.equal(M.setWrapped(s,true),true);assert.equal(M.setWrapped(s,true),false);
for(const paperStyle of M.paperStyles)for(const ribbonStyle of M.ribbonStyles){s.paperStyle=paperStyle;s.ribbonStyle=ribbonStyle;const svg=M.bouquetSvg(s,"Garden");assert.ok(svg.includes('class="wrap-left"'));assert.ok(svg.includes('class="wrap-tie"'));assert.equal(svg.includes('id="paperPattern"'),paperStyle!=="plain");assert.ok(!/NaN|Infinity|undefined/.test(svg));}
assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(s))),s);assert.equal(M.move(s,s.bouquet[0],1),true);assert.equal(s.wrapped,false);assert.equal(M.setWrapped(M.fresh(),true),false);assert.deepEqual(M.bouquetLayout(["rose"]).map(x=>x.angle),[0]);assert.equal(M.bouquetLayout(M.species).length,M.species.length);assert.equal(M.normalize({...s,paperStyle:"bad",ribbonStyle:"bad"}).paperStyle,"plain");assert.equal(M.normalize({...s,paperStyle:"bad",ribbonStyle:"bad"}).ribbonStyle,"bow");console.log("Prototype 04 wrapping, migration, paper/ribbon combinations, layout PASS.");

const prior=M.bouquetSnapshot(s),growth=JSON.stringify(s.plants),id=s.bouquet[0],item=M.bouquetLayout(s.bouquet,s.placements).find(v=>v.id===id),head=M.flowerHead(s.plants[id],item);
assert.deepEqual(M.placementFromHead(s.plants[id],item,head.x,head.y),{angle:item.angle,scale:item.scale});
assert.equal(M.setPlacement(s,id,{angle:999,scale:999}),true);assert.deepEqual(s.placements[id],{angle:40,scale:1.68});
assert.equal(M.setPlacement(s,id,{angle:NaN,scale:1}),false);assert.equal(M.setPlacement(s,"not-a-flower",{angle:0,scale:1}),false);assert.equal(M.setPlacement(s,id,{angle:40,scale:1.68}),false);
const custom=M.bouquetSnapshot(s);assert.ok(M.bouquetSvg(s,"Garden").includes('rotate(40) scale(1.68)'));assert.ok(!M.bouquetSvg(s,"Garden").includes("position-handles"));assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(s))),s);
M.restoreBouquet(s,prior);assert.deepEqual(M.bouquetSnapshot(s),prior);assert.equal(JSON.stringify(s.plants),growth);
M.restoreBouquet(s,custom);assert.deepEqual(M.bouquetSnapshot(s),custom);assert.equal(JSON.stringify(s.plants),growth);assert.equal(M.clearPlacement(s,id),true);assert.equal(M.clearPlacement(s,id),false);
assert.equal(M.setPlacement(s,id,{angle:-35,scale:1.2}),true);assert.equal(M.autoArrange(s),true);assert.deepEqual(s.placements,{});assert.equal(M.autoArrange(s),false);
assert.equal(M.setPlacement(s,id,{angle:10,scale:1.1}),true);assert.equal(M.remove(s,id),true);assert.equal(s.placements[id],undefined);assert.equal(M.add(s,id),true);
assert.deepEqual(M.normalize({...s,placements:{[id]:{angle:Infinity,scale:2},unknown:{angle:10,scale:1.2}}}).placements,{});
const planted=M.fresh();M.plant(planted,"rose");const empty=M.bouquetSnapshot(planted);M.water(planted,"rose");M.restoreBouquet(planted,empty);assert.equal(planted.plants.rose.stage,1);
console.log("Prototype 07 position bounds, exact head inverse, migration, export, and bouquet-only history PASS.");

// 8.12: the live workbench does not include the exported keepsake frame.
{
 const s=M.fresh();M.plant(s,"rose");for(let i=0;i<4;i++)M.water(s,"rose");M.add(s,"rose");
 const live=M.bouquetSvg(s,"QA",{workbench:true}), exported=M.bouquetSvg(s,"QA");
 if(!live.includes('data-flower="rose"')||live.includes('<text x="200" y="420"')||!exported.includes('<text x="200" y="420"'))throw Error("Workbench/keepsake rendering separation failed");
}

// Repeat stems, independent instance placements, persistence and bounded quantity.
{
 const s=M.fresh();M.plant(s,"rose");for(let i=0;i<4;i++)M.water(s,"rose");
 for(let i=0;i<12;i++)assert.equal(M.add(s,"rose"),true);assert.equal(M.add(s,"rose"),false);assert.equal(M.add(s,"daisy"),false);
 assert.equal(new Set(s.bouquet).size,12);assert.equal(M.stemCount(s,"rose"),12);assert.equal(M.stemSpecies("rose~12"),"rose");assert.equal(M.stemSpecies("rose~13"),null);
 assert.equal(M.setPlacement(s,"rose~2",{angle:11,scale:1.2}),true);assert.equal(s.placements.rose,undefined);assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(s))),s);
 const svg=M.bouquetSvg(s,"QA");assert.equal((svg.match(/data-flower=/g)||[]).length,12);assert.ok(svg.includes('data-flower="rose~2"'));assert.ok(!/NaN|Infinity|undefined/.test(svg));
 const before=M.bouquetSnapshot(s);assert.equal(M.remove(s,"rose~2"),true);assert.equal(s.placements["rose~2"],undefined);M.restoreBouquet(s,before);assert.deepEqual(M.bouquetSnapshot(s),before);
}

// 8.15: workbench-only material preview and final wrapped geometry.
{
 const s=M.fresh();M.plant(s,"rose");for(let i=0;i<4;i++)M.water(s,"rose");M.add(s,"rose");s.wrap="blush";s.paperStyle="botanical";
 const preview=M.bouquetSvg(s,"QA",{workbench:true,previewWrap:true});assert.ok(preview.includes('class="wrap-left"')&&preview.includes('#e3b6bd')&&preview.includes('id="paperPattern"'));assert.equal(s.wrapped,false);assert.ok(!M.bouquetSvg(s,"QA",{previewWrap:true}).includes('class="wrap-left"'));M.setWrapped(s,true);assert.ok(M.bouquetSvg(s,"QA",{workbench:true}).includes('class="wrap-tie"'));
}

// V9 catalog, independent colors, migration and bounded IDs.
{
 const legacy={version:1,plants:Object.fromEntries(M.originalSpecies.map(id=>[id,{stage:4}])),bouquet:["rose","rose~2","tulip"],placements:{"rose~2":{angle:8,scale:1.32}},wrap:"blush",wrapped:true};
 const s=M.normalize(legacy);assert.equal(s.version,2);assert.deepEqual(s.bouquet,legacy.bouquet);assert.deepEqual(s.placements,legacy.placements);assert.equal(s.wrapped,true);
 assert.equal(M.originalSpecies.length,6);assert.equal(M.extendedSpecies.length,12);assert.equal(M.species.length,18);assert.equal(M.stemSpecies("constructor"),null);assert.equal(M.stemSpecies("orchid~12"),"orchid");
 for(const id of M.originalSpecies){assert.equal(s.plants[id].color,"default");}
 assert.equal(M.setPlantColor(s,"rose","red"),true);assert.equal(M.stemPlant(s,"rose").color,"default");assert.equal(M.setStemColor(s,"rose~2","ivory"),true);assert.equal(M.stemPlant(s,"rose~2").color,"ivory");assert.ok(M.bouquetSvg(s,"QA").includes("#fff4db"));assert.equal(M.setStemColor(s,"rose","invalid"),false);assert.equal(M.add(s,"rose"),true);assert.equal(s.stemColors["rose~3"],"red");
 const snap=M.bouquetSnapshot(s);M.setStemColor(s,"rose~2","yellow");M.restoreBouquet(s,snap);assert.equal(s.stemColors["rose~2"],"ivory");assert.equal(s.plants.rose.color,"red");
 for(const id of M.extendedSpecies){assert.equal(M.plant(s,id),true);for(let i=0;i<4;i++)M.water(s,id);if(s.bouquet.length<M.MAX_STEMS)assert.equal(M.add(s,id),true);else assert.equal(M.add(s,id),false); }
 for(const id of M.species){const p=s.plants[id];for(const color of M.colorOptions(id)){const markup=M.flowerMarkup({...p,color});assert.ok(markup.length>0&&!/NaN|Infinity|undefined/.test(markup));assert.equal(markup,M.flowerMarkup({...p,color}));if(color!=="default")assert.notEqual(markup,M.flowerMarkup({...p,color:"default"}));}}
 assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(s))),s);const invalid=M.normalize({...s,stemColors:{rose:"fake",unknown:"red"},plants:{...s.plants,rose:{...s.plants.rose,color:"fake"}}});assert.equal(invalid.stemColors.rose,"default");assert.equal(invalid.plants.rose.color,"default");assert.equal(invalid.stemColors.unknown,undefined);
 console.log("V9 catalog, palettes, legacy save, independent stems, history, and invalid colors PASS.");
}

// Full extended-only bouquet, all 12 new species, no anniversary flowers required for arranging.
{const s=M.fresh();for(const id of M.extendedSpecies){M.plant(s,id);for(let i=0;i<4;i++)M.water(s,id);assert.equal(M.add(s,id),true);assert.equal(M.setStemColor(s,id,M.colorOptions(id)[1]),true);}assert.equal(s.bouquet.length,12);M.setWrapped(s,true);const svg=M.bouquetSvg(s,"QA");assert.equal((svg.match(/data-flower=/g)||[]).length,12);assert.ok(!/NaN|Infinity|undefined/.test(svg));assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(s))),s);console.log("Full extended catalog mixed bouquet PASS.");}

// V9.3 foliage and material state, bounded input, reversible styling.
{
 const s=M.fresh();M.plant(s,"rose");for(let i=0;i<4;i++)M.water(s,"rose");M.add(s,"rose");M.setWrapped(s,true);const baseline=M.bouquetSvg(s,"QA"),legacy=M.normalize({version:2,plants:s.plants,bouquet:s.bouquet,wrapped:true,greenery:true});assert.equal(M.bouquetSvg(legacy,"QA"),baseline);assert.deepEqual(s.foliage,{classic:4,eucalyptus:0,fern:0,olive:0,ruscus:0});
 assert.equal(M.setFoliage(s,"classic",0),true);for(const id of M.foliageKinds.slice(1)){assert.equal(M.setFoliage(s,id,3),true);assert.equal(M.setFoliage(s,id,4),false);assert.equal(M.setFoliage(s,id,3),false);assert.equal(M.setFoliage(s,id,1.5),false);}assert.equal(M.setFoliage(s,"__proto__",1),false);
 let svg=M.bouquetSvg(s,"QA");for(const id of M.foliageKinds.slice(1))assert.equal((svg.match(new RegExp('data-foliage="'+id+'"','g'))||[]).length,3);s.greenery=false;assert.ok(!M.bouquetSvg(s,"QA").includes("data-foliage="));s.greenery=true;assert.equal(M.bouquetSvg(s,"QA"),svg);
 const history=M.bouquetSnapshot(s);M.setFoliage(s,"fern",0);s.ribbonMaterial="lace";M.restoreBouquet(s,history);assert.deepEqual(M.bouquetSnapshot(s),history);assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(s))),s);
 assert.deepEqual(M.normalize({...s,foliage:{classic:100,fern:-2,olive:1.5,ruscus:"3",unknown:4},ribbonMaterial:"bad"}).foliage,{classic:4,eucalyptus:0,fern:0,olive:0,ruscus:0});assert.equal(M.normalize({...s,ribbonMaterial:"bad"}).ribbonMaterial,"satin");
 const paperArt=new Set(),ribbonArt=new Set(),finishArt=new Set();for(const paperStyle of M.paperStyles){s.paperStyle=paperStyle;paperArt.add(M.bouquetSvg(s,"QA"));}assert.equal(paperArt.size,M.paperStyles.length);for(const ribbonStyle of M.ribbonStyles){s.ribbonStyle=ribbonStyle;ribbonArt.add(M.bouquetSvg(s,"QA"));}assert.equal(ribbonArt.size,M.ribbonStyles.length);for(const ribbonMaterial of M.ribbonMaterials){s.ribbonMaterial=ribbonMaterial;finishArt.add(M.bouquetSvg(s,"QA"));}assert.equal(finishArt.size,M.ribbonMaterials.length);
 for(const wrap of Object.keys(M.wraps))for(const ribbon of Object.keys(M.ribbons))for(const paperStyle of M.paperStyles){s.wrap=wrap;s.ribbon=ribbon;s.paperStyle=paperStyle;const out=M.bouquetSvg(s,"QA");assert.ok(out.includes(M.wraps[wrap])&&out.includes(M.ribbons[ribbon])&&!/NaN|Infinity|undefined/.test(out));}
 console.log("V9.3 foliage counts, migration, history, distinct material geometry and 448 color/pattern combinations PASS.");
}

// V9.4: presets and independently positioned foliage, history and export isolation.
{
 const s=M.fresh();for(const id of ["rose","lily","orchid"]){M.plant(s,id);for(let i=0;i<4;i++)M.water(s,id);M.add(s,id);}M.setFoliage(s,"eucalyptus",2);M.setFoliage(s,"fern",2);
 const before=M.bouquetSnapshot(s),original=M.bouquetSvg(s,"QA"),layouts=new Set();for(const style of M.arrangementStyles){M.setArrangement(s,style);layouts.add(JSON.stringify(M.bouquetLayout(s.bouquet,s.placements,s.arrangement)));}assert.equal(layouts.size,M.arrangementStyles.length);
 const id="fol-eucalyptus~2",item=M.foliageLayout(s).find(x=>x.id===id),head=M.foliageHead(item);assert.deepEqual(M.foliagePlacementFromHead(item,head.x,head.y),{angle:item.angle,scale:item.scale});assert.equal(M.setFoliagePlacement(s,id,{angle:-999,scale:999}),true);assert.deepEqual(s.foliagePlacements[id],{angle:-58,scale:1.45});assert.equal(M.setFoliagePlacement(s,"unknown",{angle:0,scale:1}),false);assert.equal(M.setFoliagePlacement(s,id,{angle:NaN,scale:1}),false);
 const positioned=M.bouquetSnapshot(s),svg=M.bouquetSvg(s,"QA");assert.ok(svg.includes("rotate(-58) scale(1.45)"));assert.ok(!svg.includes("data-foliage-instance"));assert.ok(M.bouquetSvg(s,"QA",{workbench:true}).includes('data-foliage-instance="'+id+'"'));assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(s))),s);
 s.greenery=false;assert.equal(M.foliageLayout(s).length,0);assert.deepEqual(M.normalize(s).foliagePlacements,s.foliagePlacements);s.greenery=true;M.setFoliage(s,"eucalyptus",1);assert.equal(s.foliagePlacements[id],undefined);M.restoreBouquet(s,positioned);assert.deepEqual(M.bouquetSnapshot(s),positioned);
 assert.equal(M.clearFoliagePlacement(s,id),true);assert.equal(M.clearFoliagePlacement(s,id),false);M.restoreBouquet(s,positioned);assert.equal(M.autoArrange(s),true);assert.equal(s.arrangement,"original");assert.deepEqual(s.foliagePlacements,{});M.restoreBouquet(s,before);assert.equal(M.bouquetSvg(s,"QA"),original);
 const invalid=M.normalize({...s,arrangement:"invalid",foliagePlacements:{"fol-eucalyptus~2":{angle:999,scale:-1},"fol-fern~9":{angle:0,scale:1}}});assert.equal(invalid.arrangement,"original");assert.deepEqual(invalid.foliagePlacements,{"fol-eucalyptus~2":{angle:58,scale:1}});
 console.log("V9.4 arrangement presets, independent foliage positioning, migration, history and cleanup PASS.");
}

// V9.5: bounded isolated snapshots, collection persistence, restore gate and malicious input.
{
 const s=M.fresh();for(const id of ["rose","lily"]){M.plant(s,id);for(let i=0;i<4;i++)M.water(s,id);M.add(s,id);}M.setStemColor(s,"rose","ivory");M.setFoliage(s,"fern",2);M.setFoliagePlacement(s,"fol-fern~2",{angle:-35,scale:1.3});M.setArrangement(s,"compact");s.ribbonMaterial="lace";M.setWrapped(s,true);
 const snapshot=M.bouquetSnapshot(s),art=M.bouquetSvg(s,"QA");assert.equal(M.saveCollection(s,"  First bouquet  "),"b1");assert.equal(s.collection[0].name,"First bouquet");assert.deepEqual(s.collection[0].snapshot,snapshot);assert.equal(M.bouquetSvg(M.collectionState(s.collection[0].snapshot),"QA"),art);assert.equal(M.saveCollection(s," "),null);
 M.setStemColor(s,"rose","red");assert.equal(s.collection[0].snapshot.stemColors.rose,"ivory");assert.equal(M.duplicateCollection(s,"b1","Duplicate"),"b2");assert.equal(M.renameCollection(s,"b2","Renamed"),true);assert.equal(M.renameCollection(s,"b2",""),false);assert.equal(M.restoreCollection(s,"b1"),true);assert.deepEqual(M.bouquetSnapshot(s),snapshot);assert.equal(s.collection.length,2);
 const reset=M.fresh();reset.collection=s.collection;assert.equal(M.canRestoreCollection(reset,"b1"),false);assert.equal(M.restoreCollection(reset,"b1"),false);assert.deepEqual(reset.plants,{});assert.equal(M.bouquetSvg(M.collectionState(reset.collection[0].snapshot),"QA"),art);
 assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(s))),s);assert.equal(M.removeCollection(s,"b2"),true);assert.deepEqual(M.bouquetSnapshot(s),snapshot);
 for(let i=1;i<M.MAX_COLLECTION;i++)assert.ok(M.duplicateCollection(s,"b1","Copy "+i));assert.equal(s.collection.length,30);assert.equal(M.duplicateCollection(s,"b1","Over cap"),null);assert.equal(M.cleanBouquetName("x".repeat(90)).length,60);
 const corrupt=M.normalize({...s,collection:[{id:"__proto__",name:"bad",snapshot},{id:"b1",name:"valid",snapshot},{id:"b1",name:"duplicate",snapshot},{id:"b2",name:"empty",snapshot:{bouquet:[]}},{id:"b3",name:"nested",snapshot:{...snapshot,collection:[{id:"b4",name:"ignore",snapshot}]}}]});assert.equal(corrupt.collection.length,2);assert.equal(corrupt.collection[1].snapshot.collection,undefined);
 console.log("V9.5 collection snapshots, exact exports, restore gate, names, capacity and invalid entries PASS.");
}

// V9.7: joined wrapper geometry, independent crown, containment, presets and save roundtrip.
{
 const s=M.fresh();for(const id of M.species){M.plant(s,id);for(let i=0;i<4;i++)M.water(s,id);if(s.bouquet.length<M.MAX_STEMS)M.add(s,id);}
 for(const id of M.foliageKinds)M.setFoliage(s,id,M.foliageLimits[id]);
 const layouts=new Set(),wrappers=new Set();
 for(const style of M.arrangementStyles){
  M.setArrangement(s,style);M.setWrapped(s,true);
  const art=M.bouquetSvg(s,"QA"),g=M.wrapperGeometry(style,s.bouquet.length),layout=M.bouquetLayout(s.bouquet,s.placements,style);
  layouts.add(JSON.stringify(layout));wrappers.add(g.backD+g.leftD+g.rightD);
  assert.ok(art.includes('clip-path="url(#bouquetMouth)"'));assert.ok(art.includes('d="'+g.clipD+'"'));
  assert.equal((art.match(/data-flower="/g)||[]).length,12);assert.equal((art.match(/data-stem="/g)||[]).length,12);
  assert.ok(art.indexOf('class="wrap-back"')<art.indexOf('class="bouquet-interior"')&&art.indexOf('class="bouquet-interior"')<art.indexOf('class="wrap-left"')&&art.indexOf('class="wrap-right"')<art.indexOf('class="bouquet-heads"')&&art.indexOf('class="bouquet-heads"')<art.indexOf('class="wrap-tie"'));
  assert.ok(!/NaN|Infinity|undefined/.test(art));assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(s))),s);
  for(const item of layout){const plant=M.stemPlant(s,item.id);assert.equal(M.flowerMarkup(plant,"stem")+M.flowerMarkup(plant,"head"),M.flowerMarkup(plant));}
  M.setWrapped(s,false);const free=M.bouquetSvg(s,"QA");assert.ok(!free.includes("bouquetMouth")&&!free.includes('class="bouquet-heads"'));
  assert.ok(M.bouquetSvg(s,"QA",{workbench:true,previewWrap:true}).includes('class="bouquet-heads"'));
 }
 assert.equal(layouts.size,M.arrangementStyles.length);assert.equal(wrappers.size,M.arrangementStyles.length);
 M.setArrangement(s,"cascade");const id=s.bouquet[s.bouquet.length-1];assert.equal(M.setPlacement(s,id,{angle:74,scale:1.12}),true);assert.deepEqual(M.normalize(s).placements[id],{angle:74,scale:1.12});const item=M.bouquetLayout(s.bouquet,s.placements,s.arrangement).find(x=>x.id===id),head=M.flowerHead(M.stemPlant(s,id),item);assert.deepEqual(M.placementFromHead(M.stemPlant(s,id),item,head.x,head.y,"cascade"),{angle:74,scale:1.12});
 M.setWrapped(s,true);const saved=M.bouquetSnapshot(s);assert.ok(M.saveCollection(s,"Cascade"));assert.deepEqual(M.bouquetSnapshot(M.collectionState(s.collection[0].snapshot)),saved);
 M.setArrangement(s,"minimalist");assert.equal(s.bouquet.length,12);assert.ok(M.restoreCollection(s,"b1"));assert.deepEqual(M.bouquetSnapshot(s),saved);
 const single=M.fresh();M.plant(single,"rose");for(let i=0;i<4;i++)M.water(single,"rose");M.add(single,"rose");for(const style of M.arrangementStyles){M.setArrangement(single,style);M.setWrapped(single,true);assert.ok(M.bouquetSvg(single,"QA").includes('class="bouquet-heads"'));}
 console.log("V9.7 nine shape presets, wrapped crown and interior clipping, collection and single stem PASS.");
}

// V9.8: optional accessories, bounded text, safe SVG, wrapping isolation and saved collection.
{
 const s=M.fresh(),blank=M.freshAccessories();assert.deepEqual(s.accessories,blank);assert.equal(M.setAccessories(s,{card:"ivory"}),false);
 for(const id of ["rose","lily","lavender"]){M.plant(s,id);for(let i=0;i<4;i++)M.water(s,id);M.add(s,id);}
 const legacy=JSON.parse(JSON.stringify(s));delete legacy.accessories;assert.deepEqual(M.normalize(legacy).accessories,blank);
 const before=M.bouquetSnapshot(s),base=M.bouquetSvg(s,"QA");
 const decorated={card:"blush",cardText:"For you & <love>",tag:"sage",tagText:"Always",trim:"ivory",pearls:5,fillers:"berries",fillerCount:4};
 assert.equal(M.setAccessories(s,decorated),true);assert.deepEqual(s.accessories,decorated);assert.equal(M.setAccessories(s,decorated),false);
 const free=M.bouquetSvg(s,"QA");assert.ok(free.includes('class="bouquet-ornamental-fillers"')&&!free.includes('class="bouquet-message-card"'));
 const preview=M.bouquetSvg(s,"QA",{workbench:true,previewWrap:true});assert.ok(preview.includes('class="bouquet-message-card"')&&preview.includes('class="bouquet-gift-tag"'));assert.equal(s.wrapped,false);
 M.setWrapped(s,true);const wrapped=M.bouquetSvg(s,"QA");for(const name of ["bouquet-message-card","bouquet-gift-tag","bouquet-pearl-accents","bouquet-lace-trim","bouquet-ornamental-fillers"])assert.ok(wrapped.includes('class="'+name+'"'));
 assert.ok(wrapped.includes("For you &amp; &lt;love&gt;")||wrapped.includes("&lt;love&gt;"));assert.ok(!wrapped.includes("<love>"));
 assert.ok(wrapped.indexOf('class="bouquet-ornamental-fillers"')<wrapped.indexOf('class="wrap-left"'));assert.ok(wrapped.indexOf('class="bouquet-lace-trim"')<wrapped.indexOf('class="bouquet-heads"'));assert.ok(wrapped.indexOf('class="bouquet-gift-tag"')>wrapped.indexOf('class="wrap-tie"'));
 const snap=M.bouquetSnapshot(s);assert.equal(M.saveCollection(s,"Decorated"),"b1");assert.deepEqual(M.bouquetSnapshot(M.collectionState(s.collection[0].snapshot)),snap);assert.equal(M.bouquetSvg(M.collectionState(s.collection[0].snapshot),"QA"),wrapped);
 M.restoreBouquet(s,before);assert.deepEqual(s.accessories,blank);assert.equal(M.bouquetSvg(s,"QA"),base);assert.equal(M.restoreCollection(s,"b1"),true);assert.deepEqual(s.accessories,decorated);
 const dirty=M.normalizeAccessories({card:"__proto__",tag:"fake",trim:"bad",pearls:999,fillers:"wheat",fillerCount:999,cardText:"a".repeat(100),tagText:"<script>&"+"\ud800"+"\u0001"});
 assert.equal(dirty.card,"none");assert.equal(dirty.tag,"none");assert.equal(dirty.trim,"none");assert.equal(dirty.pearls,0);assert.equal(dirty.fillerCount,4);assert.equal(dirty.cardText.length,48);assert.equal(dirty.tagText,"<script>&");assert.ok(!/NaN|Infinity|undefined/.test(M.bouquetSvg(s,"QA")));assert.deepEqual(M.normalize(JSON.parse(JSON.stringify(s))),s);
 const arts=new Set();for(const style of M.arrangementStyles){M.setArrangement(s,style);for(const fillers of M.accessoryChoices.fillers){for(const trim of M.accessoryChoices.trim){M.setAccessories(s,{...decorated,fillers,trim,fillerCount:4});M.setWrapped(s,true);const a=M.bouquetSvg(s,"QA");assert.ok(!/NaN|Infinity|undefined|--[0-9]/.test(a));assert.ok(a.includes('class="bouquet-message-card"'));arts.add(a);}}}assert.equal(arts.size,108);
 console.log("V9.8 accessories, 108 wrapped combinations, safe text, history and collection PASS.");
}
