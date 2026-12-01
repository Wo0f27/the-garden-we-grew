/* UI controller; no third-party requests, analytics or personal data upload. */
(function(){
"use strict";
const M=window.GardenModel, el=id=>document.getElementById(id), LEGACY_KEY="the-garden-we-grew-prototype-v1",KEY="the-garden-we-grew-v9";
let copy,state=M.fresh(),noticeTimer,storageOK=true,storageBlocked=false;
let paperPreview=false,editMode=false,selectedFlower=null,drag=null,undoStack=[],redoStack=[], nurserySignature="",traySignature="",pngBusy=false;
function clearNotice(){clearTimeout(noticeTimer);el("notice").textContent="";}
function format(template,values){return template.replace(/\{([a-zA-Z]+)\}/g,(match,key)=>Object.hasOwn(values,key)?String(values[key]):match);}
function tell(message){clearNotice();el("notice").textContent=message;noticeTimer=setTimeout(clearNotice,3500);}
function persist(){
 if(storageBlocked){tell(copy.storageReadOnly);return false;}
 try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true;return true;}catch{storageOK=false;tell(copy.saveFailed);return false;}
}
function decodeGardenSave(raw){
 if(raw===null)return null;
 const parsed=JSON.parse(raw);
 if(!parsed||typeof parsed!=="object"||Array.isArray(parsed)||![1,2].includes(parsed.version)||!parsed.plants||typeof parsed.plants!=="object"||Array.isArray(parsed.plants)||!Array.isArray(parsed.bouquet))throw Error("Unsupported garden save");
 return parsed;
}
function loadGarden(){
 try{
  const current=localStorage.getItem(KEY);
  const input=decodeGardenSave(current===null?localStorage.getItem(LEGACY_KEY):current);
  state=M.normalize(input);
  if(current!==JSON.stringify(state))persist();
 }catch{
  storageBlocked=true;storageOK=false;state=M.fresh();
  el("storageWarning").hidden=false;
 }
}
function loadCopy(){
 return new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="garden-text.js?v="+Date.now();let timeout=setTimeout(()=>{script.remove();reject(new Error("Text load timed out"));},7000);
 script.onload=()=>{clearTimeout(timeout);window.GARDEN_TEXT?resolve(window.GARDEN_TEXT):reject(new Error("Invalid text file"));};
 script.onerror=()=>{clearTimeout(timeout);reject(new Error("Text file unavailable"));};document.head.appendChild(script);});
}
function node(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function button(label,action,id,cls=""){const b=node("button",cls,label);b.type="button";b.dataset.action=action;b.dataset.id=id;return b;}
// Animate only the changed pot. State is committed at the start of each watering
// action; interrupted or reduced-motion animations cannot lose progress.
function growPot(art,plant){
 const end=plant.stage;
 if(end<1||window.matchMedia("(prefers-reduced-motion: reduce)").matches||document.hidden||typeof requestAnimationFrame!=="function")return;
 const duration=end===4?950:620;
 const initial=end-1;
 let first=null,last=-Infinity;
 art.innerHTML=M.potSvg({...plant,stage:initial});
 function frame(now){
  if(!art.isConnected)return;
  if(first===null)first=now;
  const t=Math.min(1,(now-first)/duration);
  if(document.hidden||window.matchMedia("(prefers-reduced-motion: reduce)").matches||t===1){art.innerHTML=M.potSvg(plant);return;}
  if(now-last>=32){const ease=t*t*(3-2*t);art.innerHTML=M.potSvg({...plant,stage:initial+ease});last=now;}
  requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
// History is intentionally session-local and contains no plant progress.
function record(before){
 if(JSON.stringify(before)===JSON.stringify(M.bouquetSnapshot(state)))return false;
 undoStack.push(before);if(undoStack.length>30)undoStack.shift();redoStack=[];return true;
}
function bouquetChange(fn,focus){
 const before=M.bouquetSnapshot(state);if(fn()===false||!record(before))return false;
 persist();render(focus);return true;
}
function historyStep(from,to){
 if(!from.length)return;paperPreview=false;cancelDrag();to.push(M.bouquetSnapshot(state));M.restoreBouquet(state,from.pop());persist();render();
}
function stemName(id){const kind=M.stemSpecies(id);const n=id===kind?1:Number(id.split("~")[1]);return copy.flowers[kind].name+(M.stemCount(state,kind)>1?" "+n:"");}
let positionScope="flowers";
function positionItems(){return positionScope==="foliage"?M.foliageLayout(state):M.bouquetLayout(state.bouquet,state.placements,state.arrangement);}
function selectedItem(){return positionItems().find(x=>x.id===selectedFlower);}
function itemHead(item){return positionScope==="foliage"?M.foliageHead(item):M.flowerHead(M.stemPlant(state,item.id),item);}
function itemName(item){return positionScope==="foliage"?copy.foliageNames[item.kind]+" "+item.index:stemName(item.id);}
function applyPosition(id,p){return positionScope==="foliage"?M.setFoliagePlacement(state,id,p):M.setPlacement(state,id,p);}
function svgPoint(svg,e){
 try{const matrix=svg.getScreenCTM();if(!matrix)return null;const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const v=p.matrixTransform(matrix.inverse());return Number.isFinite(v.x)&&Number.isFinite(v.y)?v:null;}catch{return null;}
}
function addHandles(){
 const art=el("bouquetArt"),svg=art.querySelector("svg");
 art.classList.toggle("position-mode",editMode);
 if(!svg||!editMode)return;
 const ns="http://www.w3.org/2000/svg",layer=document.createElementNS(ns,"g");layer.setAttribute("class","position-handles");layer.setAttribute("aria-hidden","true");
 for(const item of positionItems()){
  const pt=itemHead(item),g=document.createElementNS(ns,"g");
  g.dataset.handle=item.id;g.setAttribute("class","flower-handle"+(positionScope==="foliage"?" foliage-handle":"")+(item.id===selectedFlower?" selected":""));g.setAttribute("transform","translate("+pt.x+" "+pt.y+")");
  const hit=document.createElementNS(ns,"circle");hit.setAttribute("r","23");hit.setAttribute("fill","transparent");
  const ring=document.createElementNS(ns,"circle");ring.setAttribute("r","11");ring.setAttribute("class","handle-ring");
  const cross=document.createElementNS(ns,"path");cross.setAttribute("d","M-5 0H5M0 -5V5");cross.setAttribute("class","handle-cross");
  g.append(hit,ring,cross);layer.append(g);
 }
 if(positionScope==="foliage"){const selected=layer.querySelector(".selected");if(selected)layer.append(selected);}
 svg.append(layer);
}
function renderPositionControls(){
 const foliageAvailable=M.foliageLayout(state).length>0;if(positionScope==="foliage"&&!foliageAvailable)positionScope="flowers";
 const items=positionItems();if(!items.some(x=>x.id===selectedFlower))selectedFlower=items[0]?.id||null;
 if(state.wrapped||!selectedFlower)editMode=false;
 const scope=el("positionScope");scope.value=positionScope;scope.disabled=!state.bouquet.length||state.wrapped;scope.querySelector('option[value="foliage"]').disabled=!foliageAvailable;
 const preset=el("arrangementStyle");preset.value=state.arrangement;preset.disabled=!state.bouquet.length||state.wrapped;
 const select=el("positionFlower");select.replaceChildren();for(const item of items){const o=node("option","",itemName(item));o.value=item.id;select.append(o);}select.value=selectedFlower||"";select.disabled=!selectedFlower||state.wrapped;
 const editable=!!selectedFlower&&!state.wrapped;
 const button=el("editPosition");button.disabled=!editable;button.setAttribute("aria-pressed",String(editMode));button.textContent=editMode?copy.finishPosition:positionScope==="foliage"?copy.editFoliage:copy.editPosition;button.setAttribute("aria-label",button.textContent);button.title=button.textContent;
 el("positionHint").textContent=!selectedFlower?copy.positionEmpty:state.wrapped?copy.positionWrapped:editMode?(positionScope==="foliage"?copy.foliagePositionActive:copy.positionActive):copy.positionHint;
 const item=selectedItem(),fol=positionScope==="foliage",limits=fol?{minAngle:-58,maxAngle:58,minScale:1,maxScale:1.45}:M.placementLimits(state.arrangement,item?.angle),positions=fol?state.foliagePlacements:state.placements;
 el("positionTargetLabel").textContent=fol?copy.positionFoliage:copy.positionFlower;el("resetFlower").textContent=fol?copy.resetFoliage:copy.resetFlower;
 for(const [id,disabled] of [["tiltLeft",item?.angle<=limits.minAngle],["tiltRight",item?.angle>=limits.maxAngle],["raiseFlower",item?.scale>=limits.maxScale],["lowerFlower",item?.scale<=limits.minScale],["resetFlower",!positions[selectedFlower]],["autoArrange",!Object.keys(state.placements).length&&!Object.keys(state.foliagePlacements).length&&state.arrangement==="original"]])el(id).disabled=!editable||disabled;
 el("undoBouquet").disabled=!undoStack.length;el("redoBouquet").disabled=!redoStack.length;syncVisuals();
}
let previewSignature=null;
function updatePreview(){
 const art=el("bouquetArt");art.classList.remove("wrap-sequence");const draft=studioReady&&studioPanel==="accessories"&&accessoryDraft&&accessorySignature===JSON.stringify(M.normalizeAccessories(state.accessories))&&!editMode&&state.bouquet.length>0;const source=draft?{...state,accessories:readAccessories()}:state;const preview=(paperPreview||draft)&&!state.wrapped&&!editMode&&state.bouquet.length>0;
 const signature=JSON.stringify([M.bouquetSnapshot(source),preview,copy.brand]);
 if(editMode||signature!==previewSignature||!art.firstElementChild){art.innerHTML=M.bouquetSvg(source,copy.brand,{workbench:true,previewWrap:preview});}
 previewSignature=editMode?null:signature;el("paperPreviewStatus").hidden=!preview;renderPositionControls();addHandles();
}
function cancelDrag(restore=false){
 if(!drag)return;const active=drag;drag=null;
 const art=el("bouquetArt");try{if(art.hasPointerCapture(active.pointerId))art.releasePointerCapture(active.pointerId);}catch{}
 if(restore)updatePreview();
}
function beginDrag(e){
 if(!editMode||state.wrapped||drag||e.isPrimary===false||(e.pointerType==="mouse"&&e.button!==0))return;
 const art=el("bouquetArt"),handle=e.target.closest("[data-handle]");if(!handle)return;
 const id=handle.dataset.handle,item=positionItems().find(x=>x.id===id),svg=art.querySelector("svg");
 if(!item||!svg)return;const start=svgPoint(svg,e);if(!start)return;
 const head=itemHead(item),group=svg.querySelector((positionScope==="foliage"?'[data-foliage-instance="':'[data-flower="')+id+'"]');if(!group)return;
 e.preventDefault();selectedFlower=id;el("positionFlower").value=id;
 for(const x of svg.querySelectorAll("[data-handle]"))x.classList.toggle("selected",x===handle);if(positionScope==="foliage")handle.parentElement.append(handle);
 drag={id,pointerId:e.pointerId,item,head,start,svg,group,handle,next:null};try{art.setPointerCapture(e.pointerId);}catch{drag=null;updatePreview();}
}
function moveDrag(e){
 if(!drag||e.pointerId!==drag.pointerId)return;const p=svgPoint(drag.svg,e);if(!p)return;
 e.preventDefault();const dx=p.x-drag.start.x,dy=p.y-drag.start.y;
 if(!drag.next&&Math.hypot(dx,dy)<2)return;
 const next=positionScope==="foliage"?M.foliagePlacementFromHead(drag.item,drag.head.x+dx,drag.head.y+dy):M.placementFromHead(M.stemPlant(state,drag.id),drag.item,drag.head.x+dx,drag.head.y+dy,state.arrangement);if(!next)return;
 drag.next=next;const item={...drag.item,...next},pt=itemHead(item);
 drag.group.setAttribute("transform",M.placementTransform(item));drag.handle.setAttribute("transform","translate("+pt.x+" "+pt.y+")");
}
function finishDrag(e,commit){
 if(!drag||e.pointerId!==drag.pointerId)return;const active=drag;cancelDrag();
 if(commit&&active.next&&bouquetChange(()=>applyPosition(active.id,active.next)))return;
 updatePreview();
}
function nudge(angle,scale){
 paperPreview=false;const item=selectedItem();if(!item||state.wrapped)return;bouquetChange(()=>applyPosition(item.id,{angle:item.angle+angle,scale:item.scale+scale}));
}
// UI-only navigation. No panel/filter/gallery state enters the bouquet save schema.
let studioPanel="flowers",flowerFilter="all";
const studioPanels=["flowers","arrange","materials","foliage","accessories","keepsakes"];
function showStudioPanel(id){
 if(!studioPanels.includes(id))return;
 studioPanel=id;if(studioReady){try{localStorage.setItem(KEY+"-studio-ui",id);}catch{}setPanelSize(el("studioShell").dataset.panelSize==="collapsed"?"balanced":el("studioShell").dataset.panelSize);el("studioWorkspace").scrollTop=0;}
 for(const name of studioPanels){
  el("studio-"+name).hidden=name!==id;
  el("studio-tab-"+name).setAttribute("aria-pressed",String(name===id));
 }
 // The active tab stays visible within the horizontal strip, without scrolling
 // the greenhouse or triggering a geometry change during a pointer gesture.
 const tab=el("studio-tab-"+id),nav=el("studioNav");
 const r=tab.getBoundingClientRect(),p=nav.getBoundingClientRect();
 if(r.left<p.left)nav.scrollLeft-=p.left-r.left;else if(r.right>p.right)nav.scrollLeft+=r.right-p.right;
 if(studioReady)updatePreview();
}
function filterFlowerTray(){
 const tray=el("flowerTray");let visible=0;
 for(const card of tray.querySelectorAll(".tray-flower")){
  const selected=card.dataset.selected==="true",ready=card.dataset.ready==="true",original=card.dataset.original==="true";
  const matches=flowerFilter==="all"||(flowerFilter==="selected"&&selected)||(flowerFilter==="ready"&&ready)||(flowerFilter==="original"&&original&&!selected)||(flowerFilter==="extended"&&!original&&!selected);
  card.hidden=!matches;if(matches)visible++;
 }
 for(const group of tray.querySelectorAll(".tray-group"))group.hidden=!group.querySelector(".tray-flower:not([hidden])");
 for(const b of el("flowerFilters").querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.flowerFilter===flowerFilter));
 el("flowerFilterEmpty").hidden=visible>0;
}
function initStudio(){
 el("studioNav").addEventListener("click",e=>{
  const b=e.target.closest("button[data-studio-tab]");if(!b)return;
  showStudioPanel(b.dataset.studioTab);
 });
 const filters=el("flowerFilters");for(const [value,label] of Object.entries(copy.flowerFilters)){
  const b=node("button","secondary flower-filter",label);b.type="button";b.dataset.flowerFilter=value;b.setAttribute("aria-pressed",String(value===flowerFilter));filters.append(b);
 }
 filters.addEventListener("click",e=>{const b=e.target.closest("button[data-flower-filter]");if(!b)return;flowerFilter=b.dataset.flowerFilter;filterFlowerTray();});
 let previous="flowers";try{const stored=localStorage.getItem(KEY+"-studio-ui");if(studioPanels.includes(stored))previous=stored;}catch{}showStudioPanel(previous);
}
// V9.12 experimental UI; underlying state and artwork are unchanged.
const studioVisuals={arrangementStyle:"arrangement",paperStyle:"paperStyle",ribbonStyle:"ribbonStyle",ribbonMaterial:"ribbonMaterial",accessoryCard:"card",accessoryTag:"tag",accessoryTrim:"trim",accessoryPearls:"pearls",accessoryFillers:"fillers"};
let studioReady=false,accessoryDraft=false,inspectScale=1;
function sampleState(count=6){
 const s=M.fresh();for(const id of M.originalSpecies.slice(0,count)){M.plant(s,id);for(let i=0;i<4;i++)M.water(s,id);M.add(s,id);}
 s.wrapped=true;s.wrap="blush";s.ribbon="rose";s.greenery=false;return s;
}
function sampleImage(id,value){
 const s=sampleState(id==="arrangementStyle"?6:1),key=studioVisuals[id];let crop="20 75 360 330";
 if(id.startsWith("accessory")){
  const a=M.freshAccessories();a[key]=key==="pearls"?Number(value):value;
  if(key==="card")a.cardText="A little note";if(key==="tag")a.tagText="For you";if(key==="fillers"){a.fillerCount=3;s.wrapped=false;crop="35 100 330 245";}
  else if(key==="card")crop="135 264 120 72";else if(key==="tag")crop="214 338 82 70";else if(key==="pearls")crop="135 307 130 68";else crop="65 230 270 67";
  M.setAccessories(s,a);
 }else{s[key]=value;if(id==="paperStyle")crop="135 290 130 41";if(id==="ribbonStyle"||id==="ribbonMaterial")crop="125 299 150 109";}
 const art=M.bouquetSvg(s,"",{workbench:true}).replace('viewBox="0 0 400 440"','viewBox="'+crop+'"').replace('width="400" height="440"','width="180" height="120"');
 return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(art);
}
function syncVisuals(){
 for(const id of Object.keys(studioVisuals)){
  const select=el(id),group=el(id+"Cards");
  if(!group.childElementCount)continue;
  for(const b of group.querySelectorAll("button")){b.setAttribute("aria-pressed",String(b.dataset.optionValue===select.value));b.disabled=select.disabled||!!select.closest("fieldset:disabled");}
 }
}
function initVisualOptions(){
 for(const id of Object.keys(studioVisuals)){
  const select=el(id),group=el(id+"Cards");const label=document.querySelector('label[for="'+id+'"]');
  if(label){label.id=id+"VisualLabel";group.setAttribute("aria-labelledby",label.id);group.removeAttribute("aria-label");}
  for(const opt of select.options){
   const b=node("button","visual-option");b.type="button";b.dataset.optionValue=opt.value;
   if(opt.value==="none"||opt.value==="0"){const empty=node("span","visual-none","—");empty.setAttribute("aria-hidden","true");b.append(empty);}
   else{const img=node("img","visual-option-art");img.alt="";img.width=180;img.height=120;img.loading="lazy";img.decoding="async";img.src=sampleImage(id,opt.value);b.append(img);}
   b.append(node("span","",opt.textContent));group.append(b);
  }
  group.addEventListener("click",e=>{const b=e.target.closest("button[data-option-value]");if(!b||b.disabled)return;select.value=b.dataset.optionValue;select.dispatchEvent(new Event("change",{bubbles:true}));syncVisuals();});
 }
}
function makeStepper(root,min,max,read,change,name){
 const minus=node("button","secondary quantity-minus","−"),plus=node("button","secondary quantity-plus","+"),value=node("output","quantity-value");
 minus.type=plus.type="button";minus.setAttribute("aria-label",copy.studioMinus+" — "+name);plus.setAttribute("aria-label",copy.studioPlus+" — "+name);
 value.setAttribute("aria-label",name+" "+copy.studioQuantity);root.append(minus,value,plus);
 minus.addEventListener("click",()=>change(Math.max(min,read()-1)));plus.addEventListener("click",()=>change(Math.min(max,read()+1)));
 return disabled=>{const n=read();value.textContent=String(n);minus.disabled=disabled||n<=min;plus.disabled=disabled||n>=max;};
}
const foliageSteppers={};let fillerStepper=null;
function setPanelSize(size){
 if(!["collapsed","balanced","expanded"].includes(size))return;
 el("studioShell").dataset.panelSize=size;
 for(const b of document.querySelectorAll("[data-panel-size]:is(button)"))b.setAttribute("aria-pressed",String(b.dataset.panelSize===size));
 el("studioWorkspace").inert=size==="collapsed";
}
function initStudioPolish(){
 initVisualOptions();
 const filler=el("accessoryFillerCount");
 fillerStepper=makeStepper(el("accessoryFillerCountStepper"),1,4,()=>Number(filler.value)||1,n=>{filler.value=String(n);filler.dispatchEvent(new Event("change",{bubbles:true}));},copy.accessoryFillerCountLabel);
 for(const b of document.querySelectorAll("button[data-panel-size]"))b.addEventListener("click",()=>setPanelSize(b.dataset.panelSize));
 const dialog=el("inspectDialog"),viewport=el("inspectViewport"),image=el("inspectImage"),slider=el("inspectZoom");
 const zoom=n=>{inspectScale=Math.max(1,Math.min(3,Number(n)||1));slider.value=String(inspectScale);image.style.width=(inspectScale*100)+"%";el("inspectZoomValue").textContent=Math.round(inspectScale*100)+"%";};
 slider.addEventListener("input",()=>zoom(slider.value));el("zoomIn").addEventListener("click",()=>zoom(inspectScale+.25));el("zoomOut").addEventListener("click",()=>zoom(inspectScale-.25));
 const points=new Map();let pinch=null;
 viewport.addEventListener("pointerdown",e=>{if(e.pointerType!=="touch")return;points.set(e.pointerId,[e.clientX,e.clientY]);if(points.size===2){const [a,b]=[...points.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),scale:inspectScale};}try{viewport.setPointerCapture(e.pointerId);}catch{}});
 viewport.addEventListener("pointermove",e=>{if(!points.has(e.pointerId))return;const old=points.get(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY]);if(pinch&&points.size===2){const [a,b]=[...points.values()];zoom(pinch.scale*Math.hypot(a[0]-b[0],a[1]-b[1])/Math.max(1,pinch.d));}else if(points.size===1){viewport.scrollLeft+=old[0]-e.clientX;viewport.scrollTop+=old[1]-e.clientY;}});
 for(const event of ["pointerup","pointercancel","lostpointercapture"])viewport.addEventListener(event,e=>{points.delete(e.pointerId);pinch=null;});
 el("inspectBouquet").addEventListener("click",()=>{cancelDrag(true);image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(M.bouquetSvg(state,copy.brand));zoom(1);dialog.showModal();viewport.scrollTop=viewport.scrollLeft=0;});
 el("closeInspect").addEventListener("click",()=>dialog.close());dialog.addEventListener("close",()=>{points.clear();pinch=null;image.removeAttribute("src");});
 for(const id of ["bouquetHelp","inspectBouquet","undoBouquet","redoBouquet"]){const b=el(id);b.setAttribute("aria-label",b.textContent);b.title=b.textContent;}
 studioReady=true;syncVisuals();setPanelSize("balanced");
}
function trayGroup(tray,label){
 const group=node("section","tray-group"),heading=node("h4","tray-group-title",label),grid=node("div","tray-grid");
 group.append(heading,grid);tray.append(group);return grid;
}
function render(focus){
 cancelDrag();
 const root=el("plants");const signature=M.species.map(id=>(state.plants[id]?.stage??-1)+":"+M.stemCount(state,id)+":"+(state.plants[id]?.color||"default")).join(",");
 const grown=M.originalSpecies.filter(id=>state.plants[id]?.stage===4).length,extraGrown=M.extendedSpecies.filter(id=>state.plants[id]?.stage===4).length;
 if(nurserySignature!==signature){nurserySignature=signature;root.replaceChildren();
 for(const id of M.species){
  if(id===M.extendedSpecies[0]){const head=node("div","extended-heading");head.append(node("h3","",copy.extendedTitle),node("p","",copy.extendedIntro));root.append(head);}
  const p=state.plants[id], c=copy.flowers[id], stage=p?.stage??-1;
  const card=node("article","plant-card");const art=node("div","plant-art");art.innerHTML=M.potSvg(p);if(focus?.id===id&&focus.action==="plant")art.classList.add("growth-reveal");card.append(art,node("h3","",c.name),node("div","species-meaning",c.meaning),node("div","stage",stage<0?copy.readyToPlant:copy.stages[stage]));
  const meter=node("div","stage-meter");meter.setAttribute("aria-hidden","true");for(let i=0;i<5;i++)meter.append(node("i",i<=stage?"filled":""));card.append(meter);
  if(stage===4)card.append(node("p","plant-message",c.message));
  if(p)card.append(colorControl(id,false,p.color));
  const action=stage<0?"plant":stage<4?"water":"add", added=M.stemCount(state,id)>0;
  const b=button(action==="plant"?copy.plant:action==="water"?copy.water:added?copy.added:copy.add,action,id,"action");
  b.setAttribute("aria-label",b.textContent+" — "+c.name);b.disabled=action==="add"&&(added||state.bouquet.length>=M.MAX_STEMS);card.append(b);root.append(card);if(focus?.id===id&&focus.action==="water"&&p)growPot(art,p);
 }}
 if(window.GardenScenes)window.GardenScenes.update(state,copy,grown);
 el("progressText").textContent=format(copy.nurseryProgress,{count:grown,total:M.originalSpecies.length});el("progress").max=M.originalSpecies.length;el("progress").value=grown;el("extraProgress").textContent=format(copy.extendedProgress,{count:extraGrown,total:M.extendedSpecies.length});
 const bouquetArt=el("bouquetArt");updatePreview();
 // Render final paper immediately; avoid SVG group transform animations on mobile.
 const tray=el("flowerTray"),trayKey=signature+"|"+state.bouquet.map(id=>id+":"+state.stemColors[id]).join(",");if(traySignature!==trayKey){traySignature=trayKey;tray.replaceChildren();
 const groups={selected:trayGroup(tray,copy.flowerGroupSelected),original:trayGroup(tray,copy.flowerGroupOriginal),extended:trayGroup(tray,copy.flowerGroupExtended)};
 const ids=[...state.bouquet.map(id=>({id,selected:true})),...M.species.map(id=>({id,selected:false}))];
 for(const {id,selected} of ids){const kind=M.stemSpecies(id),p=state.plants[kind],i=selected?state.bouquet.indexOf(id):-1,ready=p?.stage===4,name=selected?stemName(id):copy.flowers[kind].name;
  const card=node("article","tray-flower"+(selected?" tray-selected":""));card.dataset.flower=id;card.dataset.selected=String(selected);card.dataset.ready=String(ready&&!selected&&state.bouquet.length<M.MAX_STEMS);card.dataset.original=String(M.originalSpecies.includes(kind));
  const preview=node("div","tray-art");preview.innerHTML=M.potSvg(selected?M.stemPlant(state,id):p);
  card.append(preview,node("span","tray-name",name),node("small","tray-state",selected?copy.traySelected+" · "+(i+1):ready?copy.trayReady:copy.trayGrowing));
  if(selected){card.append(colorControl(id,true,state.stemColors[id]));const controls=node("div","tray-arrange");for(const [action,label,disabled,aria] of [["up",copy.moveEarlierSymbol,i===0,copy.moveEarlier],["down",copy.moveLaterSymbol,i===state.bouquet.length-1,copy.moveLater],["remove",copy.removeSymbol,false,copy.removeStem]]){const b=button(label,action,id,"secondary");b.disabled=disabled;b.setAttribute("aria-label",aria+" — "+name);controls.append(b);}card.append(controls);}
  if(!selected){const count=M.stemCount(state,kind),step=node("div","quantity-stepper"),minus=button("−","minusSpecies",kind,"secondary"),add=button("+","add",kind,"secondary tray-add");minus.disabled=!count;add.disabled=!ready||state.bouquet.length>=M.MAX_STEMS;minus.setAttribute("aria-label",copy.studioMinus+" — "+copy.flowers[kind].name);add.setAttribute("aria-label",copy.studioPlus+" — "+copy.flowers[kind].name);step.append(minus,node("output","quantity-value",String(count)),add);card.append(step);}
  groups[selected?"selected":M.originalSpecies.includes(kind)?"original":"extended"].append(card);
 }filterFlowerTray();}
 el("paperStyle").value=state.paperStyle;el("ribbonStyle").value=state.ribbonStyle;el("ribbonMaterial").value=state.ribbonMaterial;for(const kind of M.foliageKinds){const control=el("foliage-"+kind);control.value=String(state.foliage[kind]);control.disabled=!state.greenery;foliageSteppers[kind]?.(!state.greenery);}el("foliageTotal").textContent=format(copy.foliageTotal,{count:state.greenery?M.foliageKinds.reduce((sum,id)=>sum+state.foliage[id],0):0});
 const wrapButton=el("wrapBouquet");wrapButton.disabled=!state.bouquet.length;wrapButton.textContent=state.wrapped?copy.unwrapButton:copy.wrapButton;wrapButton.setAttribute("aria-pressed",String(state.wrapped));
 el("wrapStatus").textContent=!state.bouquet.length?copy.wrapEmpty:state.wrapped?copy.wrapReady:copy.wrapWaiting;
 el("bouquetCount").textContent=state.bouquet.length?format(copy.bouquetCount,{count:state.bouquet.length,max:M.MAX_STEMS}):copy.emptyBouquet;
 el("openCollection").textContent=format(copy.collectionOpenCount,{count:state.collection.length});
 syncMaterialColors();syncAccessories();el("greenery").checked=state.greenery;el("svg").disabled=!state.bouquet.length;el("png").disabled=pngBusy||!state.bouquet.length;el("inspectBouquet").disabled=!state.bouquet.length;syncDirectSave();el("directSaveStatus").hidden=true;syncVisuals();
 if(focus?.id){const scope=focus.scope?el(focus.scope):root,list=[...scope.querySelectorAll("button[data-id]")].filter(b=>!b.closest("[hidden]")),target=list.find(b=>b.dataset.id===focus.id&&b.dataset.action===focus.action&&!b.disabled)||list.find(b=>b.dataset.id===focus.id&&!b.disabled)||list.find(b=>!b.disabled);(target||(focus.scope==="flowerTray"?el("positionFlower"):null))?.focus({preventScroll:true});}
}
function swatch(value,label,hex,selected,context){
 const b=node("button","color-swatch");b.type="button";b.dataset.colorValue=value;b.title=label;b.setAttribute("aria-label",context+" — "+label);b.setAttribute("aria-pressed",String(selected));
 const dot=node("span","swatch-dot");dot.style.backgroundColor=hex;dot.setAttribute("aria-hidden","true");b.append(dot);return b;
}
function colorControl(id,isStem,value){
 const kind=isStem?M.stemSpecies(id):id,scope=isStem?"stem":"plant",current=value||"default",context=copy.colorLabel+" — "+(isStem?stemName(id):copy.flowers[kind].name);
 const group=node("div","flower-color-control"),choices=node("div","color-swatches");group.setAttribute("role","group");group.setAttribute("aria-label",context);
 group.append(node("span","color-current",copy.colorLabel+": "+(copy.colorNames[current]||current)));
 for(const color of M.colorOptions(kind)){const b=swatch(color,copy.colorNames[color]||color,M.palette(kind,color)[0],color===current,context);b.dataset.colorId=id;b.dataset.colorScope=scope;choices.append(b);}
 group.append(choices);return group;
}
function recolor(e){
 const target=e.target.closest("button[data-color-id]");if(!target||target.disabled)return;
 const {colorId:id,colorScope:scope,colorValue:value}=target.dataset;
 if(scope==="stem")bouquetChange(()=>M.setStemColor(state,id,value));
 else if(M.setPlantColor(state,id,value)){persist();render();}
 const replacement=[...document.querySelectorAll("button[data-color-id]")].find(x=>x.dataset.colorId===id&&x.dataset.colorScope===scope&&x.dataset.colorValue===value);replacement?.focus({preventScroll:true});
}
function syncMaterialColors(){
 for(const key of ["wrap","ribbon"]){const labels=key==="wrap"?copy.wraps:copy.ribbons,group=el(key);
  for(const b of group.querySelectorAll("button[data-color-value]"))b.setAttribute("aria-pressed",String(b.dataset.colorValue===state[key]));
  el(key+"Current").textContent=labels[state[key]];
 }
}
function initMaterialColors(){
 for(const key of ["wrap","ribbon"]){const group=el(key),labels=key==="wrap"?copy.wraps:copy.ribbons,colors=key==="wrap"?M.wraps:M.ribbons,context=key==="wrap"?copy.wrapLabel:copy.ribbonLabel;
  for(const [value,hex] of Object.entries(colors))group.append(swatch(value,labels[value]||value,hex,state[key]===value,context));
  // Do not change workbench height on focus/pointerdown: that can move the
  // pressed button before pointerup and cancel the click on sticky layouts.
  group.addEventListener("click",e=>{
   const b=e.target.closest("button[data-color-value]");if(!b||!group.contains(b))return;
   const value=b.dataset.colorValue;if(!Object.prototype.hasOwnProperty.call(colors,value))return;
   if(state.bouquet.length&&!state.wrapped&&!editMode)paperPreview=true;
   if(!bouquetChange(()=>{state[key]=value;}))updatePreview();
  });
 }
}
function act(e){const b=e.target.closest("button[data-action]");if(!b||b.disabled)return;const {id,action}=b.dataset;let changed=false;const before=M.bouquetSnapshot(state);
 if(action==="plant")changed=M.plant(state,id);
 if(action==="water")changed=M.water(state,id);
 if(action==="add")changed=M.add(state,id);
 if(action==="remove")changed=M.remove(state,id);
 if(action==="minusSpecies"){const last=state.bouquet.filter(stem=>M.stemSpecies(stem)===id).at(-1);if(last)changed=M.remove(state,last);}
 if(action==="up"||action==="down")changed=M.move(state,id,action==="up"?-1:1);
 if(changed){if(["add","remove","up","down","minusSpecies"].includes(action)){paperPreview=false;record(before);}const fromTray=!!b.closest("#flowerTray");persist();render({id,action,scope:fromTray?"flowerTray":"plants"});if(storageOK){if(action==="water")tell(format(copy.waterNotice,{flower:copy.flowers[id].name,stage:copy.stages[state.plants[id].stage]}));else if(action==="add")tell(format(copy.addNotice,{flower:copy.flowers[id].name}));}}
}
function download(blob,filename){const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
function svgBlob(source=state){return new Blob([M.bouquetSvg(source,copy.brand)],{type:"image/svg+xml;charset=utf-8"});}
function saveSvg(source=state,filename="our-garden-bouquet"){if(source.bouquet.length)download(svgBlob(source),filename+".svg");}
const mobileSave=()=>navigator.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||matchMedia("(pointer: coarse)").matches||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
let exportFile=null,exportGeneration=0;
function showSaveDialog(){
 const dialog=el("saveImageDialog");exportFile=null;
 const img=el("savedBouquetImage"),link=el("downloadBouquetImage");
 img.hidden=true;img.removeAttribute("src");link.hidden=true;link.removeAttribute("href");el("shareBouquetImage").hidden=true;el("saveImageStatus").textContent=copy.imagePreparing;
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
}
function fileFromData(data,filename){
 const split=data.indexOf(","),type=data.slice(5,split).split(";")[0],raw=data.slice(split+1);
 const bytes=data.slice(0,split).includes(";base64")?Uint8Array.from(atob(raw),c=>c.charCodeAt(0)):new TextEncoder().encode(decodeURIComponent(raw));
 return new File([bytes],filename,{type});
}
function shareSupported(file){
 try{return !!file&&typeof navigator.share==="function"&&typeof navigator.canShare==="function"&&navigator.canShare({files:[file]});}catch{return false;}
}
function showExport(data,filename,isPng){
 const img=el("savedBouquetImage"),link=el("downloadBouquetImage");
 img.src=data;img.hidden=false;link.href=data;link.download=filename;link.textContent=isPng?copy.downloadImage:copy.downloadSvgImage;link.hidden=false;
 try{exportFile=fileFromData(data,filename);}catch{exportFile=null;}
 el("shareBouquetImage").hidden=!shareSupported(exportFile);
 el("saveImageStatus").textContent=isPng?"":copy.imageSvgFallback;
}
async function shareExport(){
 if(!shareSupported(exportFile))return;
 // This call happens directly in a fresh tap, after conversion has finished.
 try{await navigator.share({files:[exportFile],title:copy.brand});}
 catch(err){if(err?.name!=="AbortError")el("saveImageStatus").textContent=copy.imageShareFailed;}
}
function closeSaveDialog(){
 exportGeneration++;exportFile=null;el("savedBouquetImage").removeAttribute("src");el("downloadBouquetImage").removeAttribute("href");
}
async function savePng(source=state,filename="our-garden-bouquet"){
 if(!source.bouquet.length||pngBusy)return;
 pngBusy=true;const b=el("png"),mobile=mobileSave(),generation=++exportGeneration;b.disabled=true;
 // A self-contained SVG data URL avoids mobile WebView blob-image decoding failures.
 const svgData="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(M.bouquetSvg(source,copy.brand));
 if(mobile)showSaveDialog();
 try{
  const img=new Image();
  await new Promise((ok,no)=>{const timer=setTimeout(()=>no(Error("Image decode timed out")),8000);img.onload=()=>{clearTimeout(timer);ok();};img.onerror=()=>{clearTimeout(timer);no(Error("Image decode failed"));};img.src=svgData;});
  const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=1320;const ctx=canvas.getContext("2d");
  if(!ctx)throw Error("Canvas unavailable");ctx.drawImage(img,0,0,1200,1320);
  const data=canvas.toDataURL("image/png");if(!data.startsWith("data:image/png;base64,")||data.length<100)throw Error("PNG unavailable");
  if(generation!==exportGeneration)return;
  if(mobile){showExport(data,filename+".png",true);}
  else{download(fileFromData(data,filename+".png"),filename+".png");tell(copy.exportReady);}
 }catch{
  if(generation!==exportGeneration)return;
  if(!mobile)showSaveDialog();
  showExport(svgData,filename+".svg",false);
 }finally{pngBusy=false;b.disabled=!state.bouquet.length;}
}
let collectionSelection=null,collectionGallerySignature="";
const GALLERY_PAGE_SIZE=6;
function selectedCollection(){return state.collection.find(e=>e.id===collectionSelection);}
function collectionStatus(msg){el("collectionStatus").textContent=msg;}
function renderCollection(){
 const entry=selectedCollection();if(!entry)collectionSelection=state.collection[0]?.id||null;
 const selected=selectedCollection(),index=state.collection.findIndex(e=>e.id===collectionSelection),page=Math.max(0,Math.floor(index/GALLERY_PAGE_SIZE)),total=Math.max(1,Math.ceil(state.collection.length/GALLERY_PAGE_SIZE));
 const gallery=el("collectionGallery"),items=state.collection.slice(page*GALLERY_PAGE_SIZE,(page+1)*GALLERY_PAGE_SIZE);
 const signature=JSON.stringify(items);
 if(signature!==collectionGallerySignature){collectionGallerySignature=signature;gallery.replaceChildren();
  for(const item of items){
   const b=node("button","collection-card");b.type="button";b.dataset.collectionId=item.id;
   const thumb=node("img","collection-thumb");thumb.alt="";thumb.width=400;thumb.height=440;thumb.decoding="async";
   thumb.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(M.bouquetSvg(M.collectionState(item.snapshot),copy.brand));
   const name=node("strong","collection-card-name",item.name),detail=node("span","collection-card-detail",format(copy.collectionDetails,{count:item.snapshot.bouquet.length}));
   const marker=node("span","collection-card-marker",copy.collectionSelected);marker.setAttribute("aria-hidden","true");
   b.append(thumb,name,detail,marker);gallery.append(b);
  }
 }
 for(const b of gallery.querySelectorAll("button[data-collection-id]"))b.setAttribute("aria-pressed",String(b.dataset.collectionId===collectionSelection));
 el("collectionGalleryEmpty").hidden=!!selected;el("collectionPager").hidden=total<=1;
 el("collectionPrev").disabled=page===0;el("collectionNext").disabled=page>=total-1;
 el("collectionPage").textContent=format(copy.collectionPage,{page:page+1,total});
 el("collectionCount").textContent=format(copy.collectionCount,{count:state.collection.length,max:M.MAX_COLLECTION});
 el("collectionName").value=selected?.name||"";el("collectionName").disabled=!selected;
 const img=el("collectionPreview");img.hidden=!selected;
 if(selected){
  const card=[...gallery.querySelectorAll("button[data-collection-id]")].find(b=>b.dataset.collectionId===selected.id);
  img.src=card.querySelector("img").src;img.alt=format(copy.collectionThumbnailAlt,{name:selected.name});
  el("collectionDetails").textContent=format(copy.collectionDetails,{count:selected.snapshot.bouquet.length});
 }else{img.removeAttribute("src");el("collectionDetails").textContent=copy.collectionEmpty;}
 el("collectionSave").disabled=!state.bouquet.length||state.collection.length>=M.MAX_COLLECTION;
 for(const id of ["collectionRename","collectionDelete","collectionPng","collectionSvg"])el(id).disabled=!selected;
 el("collectionDuplicate").disabled=!selected||state.collection.length>=M.MAX_COLLECTION;
 el("collectionRestore").disabled=!selected||!M.canRestoreCollection(state,collectionSelection);
 el("collectionRestoreHint").textContent=selected&&!M.canRestoreCollection(state,collectionSelection)?copy.collectionGrowFirst:"";
}
function syncDirectSave(){
 el("saveBouquetDirect").disabled=!state.bouquet.length||state.collection.length>=M.MAX_COLLECTION;
 el("directSaveHint").textContent=state.collection.length>=M.MAX_COLLECTION?copy.saveBouquetFull:copy.saveBouquetHint;
}
function collectionChange(change,success,status=collectionStatus){
 const before=JSON.parse(JSON.stringify(state.collection)),previous=collectionSelection,result=change();
 if(!result){status(copy.collectionInvalid);return false;}
 if(typeof result==="string")collectionSelection=result;
 if(!persist()){state.collection=before;collectionSelection=previous;renderCollection();status(copy.collectionStorageFailed);return false;}
 renderCollection();el("openCollection").textContent=format(copy.collectionOpenCount,{count:state.collection.length});syncDirectSave();status(success);return true;
}
function initCollection(){
 const dialog=el("collectionDialog");
 el("openCollection").addEventListener("click",()=>{cancelDrag(true);collectionStatus("");renderCollection();if(!dialog.open)dialog.showModal();});
 el("closeCollection").addEventListener("click",()=>dialog.close());
 el("collectionGallery").addEventListener("click",e=>{const b=e.target.closest("button[data-collection-id]");if(!b)return;collectionSelection=b.dataset.collectionId;collectionStatus("");renderCollection();});
 for(const [id,direction] of [["collectionPrev",-1],["collectionNext",1]])el(id).addEventListener("click",()=>{
  const index=state.collection.findIndex(e=>e.id===collectionSelection),page=Math.floor(index/GALLERY_PAGE_SIZE)+direction;
  const entry=state.collection[page*GALLERY_PAGE_SIZE];if(!entry)return;collectionSelection=entry.id;collectionStatus("");renderCollection();
 });
 el("collectionSave").addEventListener("click",()=>{const name=el("collectionNewName").value;if(collectionChange(()=>M.saveCollection(state,name),copy.collectionSaved))el("collectionNewName").value="";});
 const direct=el("saveBouquetDialog"),name=el("saveBouquetName"),status=msg=>{el("saveBouquetDialogStatus").textContent=msg;};
 el("saveBouquetDirect").addEventListener("click",()=>{if(!state.bouquet.length||state.collection.length>=M.MAX_COLLECTION)return;cancelDrag(true);el("directSaveStatus").hidden=true;name.value="";status("");if(!direct.open)direct.showModal();name.focus();});
 el("cancelSaveBouquet").addEventListener("click",()=>direct.close());
 el("saveBouquetForm").addEventListener("submit",e=>{e.preventDefault();if(!collectionChange(()=>M.saveCollection(state,name.value),copy.collectionSaved,status))return;direct.close();const notice=el("directSaveStatus");notice.textContent=copy.collectionSaved;notice.hidden=false;tell(copy.collectionSaved);});
 el("collectionRename").addEventListener("click",()=>collectionChange(()=>M.renameCollection(state,collectionSelection,el("collectionName").value),copy.collectionRenamed));
 el("collectionDuplicate").addEventListener("click",()=>{const entry=selectedCollection();if(!entry)return;const suffix=copy.collectionCopySuffix;const name=Array.from(entry.name).slice(0,Math.max(1,M.MAX_BOUQUET_NAME-Array.from(suffix).length)).join("")+suffix;collectionChange(()=>M.duplicateCollection(state,entry.id,name),copy.collectionDuplicated);});
 el("collectionDelete").addEventListener("click",()=>{const entry=selectedCollection();if(entry&&confirm(copy.collectionDeleteConfirm))collectionChange(()=>M.removeCollection(state,entry.id),copy.collectionDeleted);});
 el("collectionRestore").addEventListener("click",()=>{if(!M.canRestoreCollection(state,collectionSelection)||!confirm(copy.collectionRestoreConfirm))return;paperPreview=false;editMode=false;positionScope="flowers";selectedFlower=null;bouquetChange(()=>M.restoreCollection(state,collectionSelection));syncAccessories(true);dialog.close();tell(copy.collectionRestored);});
 el("collectionPng").addEventListener("click",()=>{const entry=selectedCollection();if(entry)savePng(M.collectionState(entry.snapshot),"garden-bouquet-"+entry.id);});
 el("collectionSvg").addEventListener("click",()=>{const entry=selectedCollection();if(entry)saveSvg(M.collectionState(entry.snapshot),"garden-bouquet-"+entry.id);});
}
// Apply text and accessory choices as one undoable action; drafts stay out of exports.
let accessorySignature=null;
const accessoryFields={card:"accessoryCard",cardText:"accessoryCardText",tag:"accessoryTag",tagText:"accessoryTagText",trim:"accessoryTrim",pearls:"accessoryPearls",fillers:"accessoryFillers",fillerCount:"accessoryFillerCount"};
function readAccessories(){
 const v=Object.fromEntries(Object.entries(accessoryFields).map(([key,id])=>[key,el(id).value]));v.pearls=Number(v.pearls);v.fillerCount=Number(v.fillerCount);return M.normalizeAccessories(v);
}
function accessoryAvailability(){
 const available=state.bouquet.length>0;el("accessories").disabled=!available;
 el("accessoryCardText").disabled=!available||el("accessoryCard").value==="none";
 el("accessoryTagText").disabled=!available||el("accessoryTag").value==="none";
 el("accessoryFillerCount").disabled=!available||el("accessoryFillers").value==="none";fillerStepper?.(el("accessoryFillerCount").disabled);syncVisuals();
}
function syncAccessories(force=false){
 const current=M.normalizeAccessories(state.accessories),signature=JSON.stringify(current);
 if(force||signature!==accessorySignature||!state.bouquet.length){
  for(const [key,id] of Object.entries(accessoryFields))el(id).value=String(key==="fillerCount"?current[key]||1:current[key]);
  accessorySignature=signature;accessoryDraft=false;el("accessoryStatus").textContent=state.bouquet.length?copy.accessoryReady:copy.accessoryEmpty;
 }
 accessoryAvailability();
}
function initAccessories(){
 for(const [id,values] of [["accessoryCard",copy.accessoryCards],["accessoryTag",copy.accessoryTags],["accessoryTrim",copy.accessoryTrims],["accessoryPearls",copy.accessoryPearlCounts],["accessoryFillers",copy.accessoryFillerKinds],["accessoryFillerCount",copy.accessoryFillerCounts]])fillOptions(id,values);
 el("accessories").addEventListener("input",()=>{accessoryDraft=true;accessoryAvailability();el("accessoryStatus").textContent=copy.studioDraftPreview;updatePreview();});
 el("accessories").addEventListener("change",()=>{accessoryDraft=true;accessoryAvailability();el("accessoryStatus").textContent=copy.studioDraftPreview;updatePreview();});
 el("applyAccessories").addEventListener("click",()=>{
  if(!state.bouquet.length)return;const next=readAccessories();
  if(!state.wrapped&&!editMode&&(next.card!=="none"||next.tag!=="none"||next.trim!=="none"||next.pearls))paperPreview=true;
  if(!bouquetChange(()=>M.setAccessories(state,next)))updatePreview();
  syncAccessories(true);updatePreview();el("accessoryStatus").textContent=copy.accessoryApplied;
 });
 el("clearAccessories").addEventListener("click",()=>{
  if(!state.bouquet.length)return;
  bouquetChange(()=>M.setAccessories(state,M.freshAccessories()));syncAccessories(true);updatePreview();el("accessoryStatus").textContent=copy.accessoryCleared;
 });
}
function fillOptions(id,options){for(const [value,label] of Object.entries(options)){const o=node("option","",label);o.value=value;el(id).append(o);}}
// V9.10 environmental preferences are isolated from bouquet state and exports.
const ATMOSPHERE_KEY=KEY+"-atmosphere";
const atmosphereTimes=["original","morning","afternoon","sunset","night"],atmosphereWeathers=["clear","rain","mist"];
let atmosphere={time:"original",weather:"clear",lanterns:false,bunting:false,still:false};
function normalizeAtmosphere(input){
 const a=input&&typeof input==="object"?input:{};
 return {time:atmosphereTimes.includes(a.time)?a.time:"original",weather:atmosphereWeathers.includes(a.weather)?a.weather:"clear",lanterns:a.lanterns===true,bunting:a.bunting===true,still:a.still===true};
}
function atmosphereSky(time,x,y,width){
 if(time==="original")return "";
 if(time==="night"){
  let stars="";for(let i=0;i<20;i++){const xx=32+(i*83+11)%(width-64),yy=23+(i*37)%105;stars+='<circle cx="'+xx+'" cy="'+yy+'" r="'+(i%5===0?1.8:1.05)+'" fill="#f6f0d8" opacity="'+(i%3===0?".95":".66")+'"/>';}
  return stars+'<circle cx="'+x+'" cy="'+y+'" r="30" fill="#e5e9dc" opacity=".13"/><path d="M'+x+' '+(y-24)+'a24 24 0 1 0 21 34a20 20 0 0 1 -21 -34Z" fill="#fff3cf"/>';
 }
 const r=time==="sunset"?34:time==="morning"?24:29,fill=time==="sunset"?"#ffce9a":time==="morning"?"#fff4cb":"#fff8dc";
 return '<circle cx="'+x+'" cy="'+y+'" r="'+(r+16)+'" fill="'+fill+'" opacity=".18"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
}
function atmosphereWeather(weather,w,h){
 if(weather==="clear")return "";
 if(weather==="mist"){
  return '<g class="weather-mist"><ellipse cx="'+(w*.20)+'" cy="'+(h*.61)+'" rx="'+(w*.4)+'" ry="'+(h*.12)+'" fill="#edf0e6" opacity=".22"/><ellipse cx="'+(w*.78)+'" cy="'+(h*.75)+'" rx="'+(w*.43)+'" ry="'+(h*.12)+'" fill="#f4f0e5" opacity=".30"/><ellipse cx="'+(w*.41)+'" cy="'+(h*.92)+'" rx="'+(w*.5)+'" ry="'+(h*.08)+'" fill="#edf0e6" opacity=".16"/></g>';
 }
 let out='<g class="weather-rain" fill="none" stroke="#e5f0f2" stroke-width="1.15" stroke-linecap="round">';
 for(let i=0;i<28;i++){const x=(i*91+19)%w,y=(i*67+7)%h,len=10+i%5*3;out+='<path class="rain-streak" d="M'+x+' '+y+'l-5 '+len+'" opacity="'+(i%3===0?".74":".47")+'" style="animation-delay:-'+(i%7*.29).toFixed(2)+'s"/>';}
 return out+'</g>';
}
function gardenLantern(x,y,scale){
 return '<g transform="translate('+x+' '+y+') scale('+scale+')"><ellipse class="lantern-glow" cy="-48" rx="34" ry="37" fill="#f8d78e" opacity=".13"/><path d="M0 0V-67M-9 0H9" stroke="#566451" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-13 -59L0 -70L13 -59Z" fill="#65725c" stroke="#465548"/><rect x="-10" y="-59" width="20" height="24" rx="2" fill="#f8dfaa" stroke="#64715b" stroke-width="2"/><path d="M0 -58V-36M-12 -35H12" stroke="#7c876c" stroke-width="1.5"/><path d="M-3 -39Q-7 -46 0 -50Q7 -45 3 -39Z" fill="#e6ab67"/></g>';
}
function gardenBunting(x,y,width,depth){
 let out='<g><path d="M'+x+' '+y+'Q'+(x+width/2)+' '+(y+depth*2)+' '+(x+width)+' '+y+'" fill="none" stroke="#8b8068" stroke-width="1.2"/>';
 for(let i=0;i<7;i++){const t=(i+1)/8,xx=x+t*width,yy=y+4*depth*t*(1-t);out+='<path d="M'+(xx-6).toFixed(1)+' '+yy.toFixed(1)+'l12 0 -6 15Z" fill="'+["#dda8b5","#e7d4a5","#a9bc9a","#c9b8d7"][i%4]+'" stroke="#ad9a85" stroke-width=".5"/>';}
 return out+'</g>';
}
function renderAtmosphere(){
 const a=atmosphere,body=document.body;
 // Keep the original garden styles untouched until a non-default option is chosen.
 body.dataset.gardenTime=a.time;body.dataset.gardenWeather=a.weather;body.dataset.gardenStill=String(a.still);
 for(const [id,w,baseX] of [["gateAtmosphereSky",360,250],["pathAtmosphereSky",600,452],["glassAtmosphereSky",600,505],["finalAtmosphereSky",600,439]]){
  const x=a.time==="morning"?Math.round(w*.26):a.time==="afternoon"?Math.round(w*.72):baseX,y=a.time==="afternoon"?38:a.time==="sunset"?112:a.time==="night"?64:81;
  el(id).innerHTML=atmosphereSky(a.time,x,y,w);
 }
 for(const [id,w,h] of [["gateAtmosphereWeather",360,330],["pathAtmosphereWeather",600,320],["glassAtmosphereWeather",600,300],["finalAtmosphereWeather",600,330]])el(id).innerHTML=atmosphereWeather(a.weather,w,h);
 el("pathAtmosphereDecor").innerHTML=(a.lanterns?gardenLantern(232,303,.72)+gardenLantern(420,282,.60):"")+(a.bunting?gardenBunting(75,57,163,15):"");
 el("glassAtmosphereDecor").innerHTML=(a.lanterns?gardenLantern(210,280,.77)+gardenLantern(390,280,.77):"")+(a.bunting?gardenBunting(118,104,364,19):"");
 el("finalAtmosphereDecor").innerHTML=(a.lanterns?gardenLantern(218,316,.9)+gardenLantern(430,314,.9):"")+(a.bunting?gardenBunting(286,67,248,19):"");
 // Indoor greenhouse lighting changes, but weather never falls onto the bouquet.
 el("roomAtmosphereDecor").innerHTML=(a.lanterns?gardenLantern(40,182,.62)+gardenLantern(700,182,.62):"")+(a.bunting?gardenBunting(250,21,240,18):"");
 for(const [key,id] of [["time","atmosphereTimes"],["weather","atmosphereWeathers"]])for(const b of el(id).querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.atmosphereValue===a[key]));
 el("atmosphereLanterns").checked=a.lanterns;el("atmosphereBunting").checked=a.bunting;el("atmosphereMotion").checked=a.still;
}
function changeAtmosphere(patch){
 atmosphere=normalizeAtmosphere({...atmosphere,...patch});renderAtmosphere();
 try{localStorage.setItem(ATMOSPHERE_KEY,JSON.stringify(atmosphere));el("atmosphereStatus").textContent=copy.atmosphereSaved;}
 catch{el("atmosphereStatus").textContent=copy.atmosphereUnsaved;}
}
function initAtmosphere(){
 try{atmosphere=normalizeAtmosphere(JSON.parse(localStorage.getItem(ATMOSPHERE_KEY)||"null"));}catch{atmosphere=normalizeAtmosphere(null);}
 for(const [key,id,options] of [["time","atmosphereTimes",copy.atmosphereTimes],["weather","atmosphereWeathers",copy.atmosphereWeathers]]){
  for(const [value,label] of Object.entries(options)){const b=node("button","secondary atmosphere-choice",label);b.type="button";b.dataset.atmosphereValue=value;el(id).append(b);}
  el(id).addEventListener("click",e=>{const b=e.target.closest("button[data-atmosphere-value]");if(b)changeAtmosphere({[key]:b.dataset.atmosphereValue});});
 }
 for(const [id,key] of [["atmosphereLanterns","lanterns"],["atmosphereBunting","bunting"],["atmosphereMotion","still"]])el(id).addEventListener("change",()=>changeAtmosphere({[key]:el(id).checked}));
 const dialog=el("atmosphereDialog");el("openAtmosphere").addEventListener("click",()=>{cancelDrag(true);el("atmosphereStatus").textContent="";if(!dialog.open)dialog.showModal();});
 el("closeAtmosphere").addEventListener("click",()=>dialog.close());
 el("resetAtmosphere").addEventListener("click",()=>changeAtmosphere(normalizeAtmosphere(null)));
 renderAtmosphere();el("openAtmosphere").disabled=false;
}
async function start(){
 try{copy=await loadCopy();for(const id of M.species)if(!copy.flowers?.[id]||typeof copy.flowers[id].name!=="string")throw Error("Incomplete flower text");
 document.title=copy.brand;document.querySelectorAll("[data-copy]").forEach(n=>{const v=copy[n.dataset.copy];if(typeof v==="string")n.textContent=v;});
 for(const attr of ["aria-label","alt","title"]){document.querySelectorAll("[data-copy-"+attr+"]").forEach(n=>{const v=copy[n.getAttribute("data-copy-"+attr)];if(typeof v==="string")n.setAttribute(attr,v);});}
 loadGarden();
 initMaterialColors();fillOptions("paperStyle",copy.paperStyles);fillOptions("ribbonStyle",copy.ribbonStyles);fillOptions("ribbonMaterial",copy.ribbonMaterials);initAccessories();
 for(const kind of M.foliageKinds){const label=node("label","foliage-option");label.htmlFor="foliage-"+kind;label.append(node("span","",copy.foliageNames[kind]));const select=node("select","");select.id="foliage-"+kind;select.setAttribute("aria-label",copy.foliageNames[kind]);for(let i=0;i<=M.foliageLimits[kind];i++){const option=node("option","",i?String(i):copy.foliageNone);option.value=String(i);select.append(option);}label.append(select);el("foliageOptions").append(label);select.hidden=true;const step=node("div","quantity-stepper");label.append(step);foliageSteppers[kind]=makeStepper(step,0,M.foliageLimits[kind],()=>state.foliage[kind],n=>bouquetChange(()=>M.setFoliage(state,kind,n)),copy.foliageNames[kind]);const img=node("img","foliage-sample");img.alt="";const sample=sampleState(1);sample.greenery=true;sample.wrapped=false;for(const k of M.foliageKinds)M.setFoliage(sample,k,k===kind?1:0);img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(M.bouquetSvg(sample,"",{workbench:true}).replace('viewBox="0 0 400 440"','viewBox="85 130 230 210"'));label.prepend(img);select.addEventListener("change",()=>bouquetChange(()=>M.setFoliage(state,kind,Number(select.value))));}
 const hero=el("heroFlowers");hero.innerHTML=M.originalSpecies.map((id,i)=>'<g transform="translate('+[54,105,139,232,270,311][i]+' '+[292,283,282,281,290,295][i]+') scale('+[.68,.58,.46,.48,.64,.72][i]+')">'+M.flowerMarkup({id,seed:M.seedFor(id),stage:4})+'</g>').join("");
 const room=el("workroomFlowers");room.innerHTML=M.originalSpecies.map((id,i)=>'<g transform="translate('+[74,145,214,526,595,667][i]+' 159) scale(.66)">'+M.flowerMarkup({id,seed:M.seedFor(id),stage:4})+'</g>').join("");
 el("bouquetHelp").addEventListener("click",()=>{cancelDrag(true);const dialog=el("helpDialog");if(!dialog.open)dialog.showModal();});el("closeHelp").addEventListener("click",()=>el("helpDialog").close());
 el("plants").addEventListener("click",act);el("flowerTray").addEventListener("click",act);el("plants").addEventListener("click",recolor);el("flowerTray").addEventListener("click",recolor);
 for(const key of ["paperStyle","ribbonStyle","ribbonMaterial","greenery"]){const control=el(key);const preview=()=>{if(key!=="greenery"&&state.bouquet.length&&!state.wrapped&&!editMode){paperPreview=true;updatePreview();}};control.addEventListener("focus",preview);control.addEventListener("change",()=>{if(key!=="greenery"&&!state.wrapped&&!editMode)paperPreview=true;const changed=bouquetChange(()=>{state[key]=key==="greenery"?control.checked:control.value;});if(!changed)updatePreview();});}
 el("wrapBouquet").addEventListener("click",()=>{paperPreview=false;bouquetChange(()=>M.setWrapped(state,!state.wrapped),{action:"wrap"});});
 el("editPosition").addEventListener("click",()=>{if(state.wrapped||!state.bouquet.length)return;cancelDrag();paperPreview=false;editMode=!editMode;if(editMode){el("advancedArrangement").open=true;showStudioPanel("arrange");}updatePreview();});
 el("positionFlower").addEventListener("change",()=>{cancelDrag();selectedFlower=el("positionFlower").value;updatePreview();});
 fillOptions("positionScope",copy.positionScopes);fillOptions("arrangementStyle",copy.arrangementStyles);
 el("positionScope").addEventListener("change",()=>{cancelDrag();positionScope=el("positionScope").value;selectedFlower=null;updatePreview();});
 el("arrangementStyle").addEventListener("change",()=>{cancelDrag();paperPreview=false;bouquetChange(()=>M.setArrangement(state,el("arrangementStyle").value));});
 for(const [id,angle,scale] of [["tiltLeft",-5,0],["tiltRight",5,0],["raiseFlower",0,.08],["lowerFlower",0,-.08]])el(id).addEventListener("click",()=>nudge(angle,scale));
 el("resetFlower").addEventListener("click",()=>bouquetChange(()=>positionScope==="foliage"?M.clearFoliagePlacement(state,selectedFlower):M.clearPlacement(state,selectedFlower)));
 el("autoArrange").addEventListener("click",()=>{paperPreview=false;bouquetChange(()=>M.autoArrange(state));});
 el("undoBouquet").addEventListener("click",()=>historyStep(undoStack,redoStack));el("redoBouquet").addEventListener("click",()=>historyStep(redoStack,undoStack));
 const art=el("bouquetArt");art.addEventListener("pointerdown",beginDrag);art.addEventListener("pointermove",moveDrag);art.addEventListener("pointerup",e=>finishDrag(e,true));art.addEventListener("pointercancel",e=>finishDrag(e,false));art.addEventListener("lostpointercapture",e=>finishDrag(e,false));
 window.addEventListener("blur",()=>cancelDrag(true));document.addEventListener("visibilitychange",()=>{if(document.hidden)cancelDrag(true);});
 el("png").addEventListener("click",()=>savePng());el("svg").addEventListener("click",()=>saveSvg());
 el("shareBouquetImage").addEventListener("click",shareExport);
 el("closeImageDialog").addEventListener("click",()=>el("saveImageDialog").close());
 el("saveImageDialog").addEventListener("close",closeSaveDialog);
 initCollection();initStudio();initAtmosphere();initStudioPolish();
 el("reset").addEventListener("click",()=>{if(!confirm(copy.collectionResetConfirm))return;cancelDrag();undoStack=[];redoStack=[];paperPreview=false;editMode=false;selectedFlower=null;const collection=state.collection;state=M.fresh();state.collection=collection;flowerFilter="all";showStudioPanel("flowers");persist();render();syncAccessories(true);tell(copy.resetDone);});
 if(window.GardenScenes)window.GardenScenes.init(copy);
 el("openLetter").addEventListener("click",clearNotice);
 render();el("loading").hidden=true;el("app").hidden=false;el("reset").disabled=false;if(!storageOK)tell(copy.storageUnavailable);
 }catch(err){el("loading").textContent="The garden text could not be loaded. Please refresh this page. If you edited garden-text.js, check its quotation marks and commas.";console.error(err);}
}
start();
})();
