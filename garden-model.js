/* Dependency-free garden model; botanical outlines adapted from BLOOM° (MIT). */
(function(root){
"use strict";
const originalSpecies=Object.freeze(["rose","peony","tulip","daisy","sunflower","gypsophila"]),extendedSpecies=Object.freeze(["lily","carnation","lavender","orchid","hydrangea","ranunculus","dahlia","cosmos","daffodil","lisianthus","forgetmenot","magnolia"]),species=Object.freeze([...originalSpecies,...extendedSpecies]),MAX_STEMS=12;
function stemSpecies(id){if(typeof id!=="string")return null;const match=/^([a-z]+)(?:~([2-9]|1[0-2]))?$/.exec(id);return match&&species.includes(match[1])?match[1]:null;}
function stemPlant(s,id){const kind=stemSpecies(id),plant=s.plants[kind];return plant?{...plant,color:validColor(kind,s.stemColors?.[id]),seed:id===kind?plant.seed:seedFor(id)}:null;}
function stemCount(s,kind){return s.bouquet.filter(id=>stemSpecies(id)===kind).length;}
function nextStem(s,kind){if(s.bouquet.length>=MAX_STEMS||s.plants[kind]?.stage!==4)return null;for(let n=1;n<=MAX_STEMS;n++){const id=n===1?kind:kind+"~"+n;if(!s.bouquet.includes(id))return id;}return null;}
const colors={rose:["#d998a5","#b7657b","#f0bdc4"],peony:["#e4aeb9","#c48198","#f7d0d7"],tulip:["#d88c9c","#a95876","#f3b5bc"],daisy:["#fffdf1","#d8d6bc","#fffef7"],sunflower:["#e5bd50","#c98e32","#f6d780"],gypsophila:["#fff9e9","#ddcfbc","#ffffff"],lily:["#e6a0b5","#b95d81","#ffe8ef"],carnation:["#e7a4b4","#b86483","#f9d2da"],lavender:["#a99acb","#756499","#d8cdea"],orchid:["#cb91c9","#995ba0","#f3d2ec"],hydrangea:["#93aacd","#6e84af","#c8d7ef"],ranunculus:["#e9b299","#bc796e","#ffe2c8"],dahlia:["#d88fae","#a75a85","#f4c5db"],cosmos:["#e9a1bb","#b96a91","#f9d3e3"],daffodil:["#f2d16b","#c99735","#fff0ad"],lisianthus:["#c6b3dc","#967ab3","#f1e5f8"],forgetmenot:["#8aafd8","#597fae","#c8e1f4"],magnolia:["#f4e8da","#c2a49d","#fffaf0"]};
// Original palettes remain byte-identical; all new palettes and geometry authored locally.
const variants={
 rose:{red:["#c95161","#8e273c","#f1848a"],ivory:["#fff4db","#d6bb97","#fffdf3"],yellow:["#e9c45e","#bf913c","#fff0a6"]},
 peony:{white:["#fff7eb","#dac8bb","#fffdf8"],coral:["#ed998b","#c26563","#ffd0b7"]},
 tulip:{purple:["#a58ac9","#74539a","#dcc7ee"],yellow:["#f0cc5d","#c39b35","#fff3a5"]},
 daisy:{pink:["#eaa4bc","#b77396","#ffe0ec"],lavender:["#b7a3d7","#8b74aa","#e9dafa"]},
 sunflower:{rust:["#cb7750","#923e31","#edab70"],lemon:["#f1da82","#c1a644","#fff4b9"]},
 gypsophila:{pink:["#e9b0c7","#c88da8","#ffe3ef"],lilac:["#c8b4e2","#a58fc2","#f1e5ff"]},
 lily:{white:["#fff7e7","#cfbfab","#fffef8"],orange:["#ed9a57","#bc603a","#ffd7a0"]},
 carnation:{red:["#d35c70","#963b51","#fa9fac"],white:["#fff6e9","#d5c6b4","#fffef6"]},
 lavender:{blue:["#8c9fce","#566caa","#c9d6f1"],pink:["#d9a7c0","#a777a0","#f5d7e8"]},
 orchid:{white:["#fff9ee","#d6b9cb","#fffdf9"],purple:["#a67abb","#75458e","#d8b4e3"]},
 hydrangea:{pink:["#d8a4bd","#ae7496","#f5d0e2"],white:["#f4f3e0","#bfc8ae","#fffff6"],purple:["#a997c6","#76639e","#dcd1eb"]},
 ranunculus:{white:["#fff6e4","#d4bea5","#fffdf4"],yellow:["#edc660","#bf943d","#fff0a5"],red:["#c95b6b","#963950","#f5a1a5"]},
 dahlia:{coral:["#e9a089","#bd665c","#ffd2b6"],purple:["#af8ac6","#78558f","#dfc7e9"],white:["#fff5e6","#d1bfb0","#fffdf7"]},
 cosmos:{white:["#fff8e8","#d9c7bd","#fffef8"],purple:["#b67aaf","#814d86","#e9bce0"]},
 daffodil:{white:["#fff8e5","#d5b66c","#fffdf5"],orange:["#f4ce77","#ce7538","#fff0bb"]},
 lisianthus:{white:["#fff8ed","#c9bdb4","#fffdf8"],pink:["#e4a4bb","#ad6a92","#f9d5e2"]},
 forgetmenot:{pink:["#e6acc5","#bd7ca2","#fbd9e7"],white:["#fff8eb","#d6cfbf","#ffffff"]},
 magnolia:{pink:["#e5aec4","#ac7295","#fae0e9"],purple:["#ae80b4","#7c4b83","#dec3e2"]}
};
function validColor(kind,value){return species.includes(kind)&&typeof value==="string"&&Object.prototype.hasOwnProperty.call(variants[kind],value)?value:"default";}
function palette(kind,value){return validColor(kind,value)==="default"?colors[kind]:variants[kind][value];}
function colorOptions(kind){return species.includes(kind)?["default",...Object.keys(variants[kind])]:[];}
function setPlantColor(s,kind,value){const p=s.plants[kind];if(!p||!colorOptions(kind).includes(value)||p.color===value)return false;p.color=value;return true;}
function setStemColor(s,id,value){const kind=stemSpecies(id);if(!s.bouquet.includes(id)||!colorOptions(kind).includes(value)||validColor(kind,s.stemColors[id])===value)return false;s.stemColors[id]=value;return true;}
const wraps={ivory:"#e9d8bc",blush:"#e3b6bd",sage:"#aebda4",lavender:"#c9bdd9",mist:"#b7cddd",kraft:"#c5a47d",peach:"#edc1ab",burgundy:"#9c5266"},ribbons={rose:"#b16c83",gold:"#c2a168",forest:"#55775c",ivory:"#e9dfc6",lilac:"#a38bb8",blue:"#789cba",wine:"#8e4059",peach:"#d59879"};
const paperStyles=["plain","botanical","stripe","dots","gingham","lace","speckle"],ribbonStyles=["bow","long","knot","double","slim","rosette"],ribbonMaterials=["satin","matte","organza","lace"];
const foliageKinds=Object.freeze(["classic","eucalyptus","fern","olive","ruscus"]);
const foliageLimits=Object.freeze({classic:4,eucalyptus:3,fern:3,olive:3,ruscus:3});
const freshFoliage=()=>({classic:4,eucalyptus:0,fern:0,olive:0,ruscus:0});
function normalizedFoliage(input){const out=freshFoliage();for(const id of foliageKinds){const v=input?.[id];if(Number.isInteger(v))out[id]=Math.min(foliageLimits[id],Math.max(0,v));}return out;}
function setFoliage(s,id,count){if(!foliageKinds.includes(id)||!Number.isInteger(count)||count<0||count>foliageLimits[id]||s.foliage[id]===count)return false;s.foliage[id]=count;for(let i=count+1;i<=foliageLimits[id];i++)delete s.foliagePlacements["fol-"+id+"~"+i];return true;}
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const num=n=>Number(n.toFixed(3));
function seedFor(id){let x=2166136261;for(const c of id){x=Math.imul(x^c.charCodeAt(0),16777619);}return x>>>0;}
function rng(seed){let t=seed>>>0;return ()=>{t=(t+0x6D2B79F5)>>>0;let x=Math.imul(t^(t>>>15),t|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)/4294967296;};}
// Optional decorations, bounded independently of flowers and foliage.
const accessoryChoices=Object.freeze({card:Object.freeze(["none","ivory","blush","kraft"]),tag:Object.freeze(["none","ivory","sage","kraft"]),trim:Object.freeze(["none","ivory","gold"]),pearls:Object.freeze([0,3,5]),fillers:Object.freeze(["none","wheat","berries","goldtwig"])});
const ACCESSORY_CARD_MAX=48,ACCESSORY_TAG_MAX=24;
function cleanAccessoryText(value,max){
 if(typeof value!=="string")return "";
 // Reject control characters, lone surrogates and XML noncharacters; never
 // put user text into SVG attributes, markup, style or external URLs.
 return Array.from(Array.from(value.slice(0,512)).filter(ch=>{const x=ch.codePointAt(0);return x===9||x===10||x===13||(x>=32&&x!==127&&!(x>=0xd800&&x<=0xdfff)&&!(x>=0xfdd0&&x<=0xfdef)&&(x&0xffff)!==0xfffe&&(x&0xffff)!==0xffff&&!(x>=0x202a&&x<=0x202e)&&!(x>=0x2066&&x<=0x2069));}).join("").replace(/\s+/gu," ").trim()).slice(0,max).join("").trim();
}
function freshAccessories(){return {card:"none",cardText:"",tag:"none",tagText:"",trim:"none",pearls:0,fillers:"none",fillerCount:0};}
function normalizeAccessories(input){
 const a=freshAccessories();if(!input||typeof input!=="object")return a;
 for(const key of ["card","tag","trim","pearls","fillers"])if(accessoryChoices[key].includes(input[key]))a[key]=input[key];
 a.cardText=cleanAccessoryText(input.cardText,ACCESSORY_CARD_MAX);a.tagText=cleanAccessoryText(input.tagText,ACCESSORY_TAG_MAX);
 if(a.fillers!=="none"&&Number.isInteger(input.fillerCount))a.fillerCount=clamp(input.fillerCount,1,4);else if(a.fillers!=="none")a.fillerCount=1;
 return a;
}
function setAccessories(s,input){
 if(!s.bouquet.length)return false;
 const next=normalizeAccessories(input);if(JSON.stringify(next)===JSON.stringify(normalizeAccessories(s.accessories)))return false;
 s.accessories=next;return true;
}
function accessoryLines(text,maxWidth,maxLines){
 const chars=Array.from(text);const lines=[];
 while(chars.length&&lines.length<maxLines){
  let take=Math.min(chars.length,maxWidth);
  if(chars.length>take&&lines.length<maxLines-1){const last=chars.slice(0,take+1).lastIndexOf(" ");if(last>maxWidth/2)take=last;}
  const line=chars.splice(0,take).join("").trim();while(chars[0]===" ")chars.shift();lines.push(line);
 }
 // Prefer preserving every character over word-boundary wrapping.
 if(chars.length)return Array.from({length:maxLines},(_,i)=>Array.from(text).slice(i*maxWidth,(i+1)*maxWidth).join("").trim()).filter(Boolean);
 return lines;
}
function accessoryTextMarkup(text,x,y,chars,lines,width,size,ink){
 const rows=accessoryLines(text,chars,lines);return rows.map((row,i)=>'<text x="'+x+'" y="'+num(y+(i-(rows.length-1)/2)*(size+3))+'" text-anchor="middle" font-family="Georgia,serif" font-size="'+size+'" fill="'+ink+'"'+(Array.from(row).length>chars*.68?' textLength="'+width+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+escape(row)+'</text>').join("");
}
function accessoryFillerMarkup(kind){
 let out='<path d="M0 0Q-4 -70 0 -127" fill="none" stroke="'+(kind==="goldtwig"?"#aa8b4d":"#a69469")+'" stroke-width="1.45" stroke-linecap="round"/>';
 if(kind==="wheat"){for(let i=0;i<6;i++){const y=-69-i*10;for(const side of [-1,1])out+='<ellipse cx="'+side*5+'" cy="'+y+'" rx="3.8" ry="8" transform="rotate('+(side*32)+' '+side*5+' '+y+')" fill="'+(i%2?"#c6a16b":"#d7b77b")+'" stroke="#ab8c56" stroke-width=".55"/>';}out+='<path d="M0 -118L0 -139" stroke="#ae905c" stroke-width="1"/>';}
 else if(kind==="berries"){for(let i=0;i<5;i++){const y=-50-i*15,side=i%2?1:-1,x=side*(15-i);out+='<path d="M0 '+y+'Q'+side*7+' '+(y-12)+' '+x+' '+(y-18)+'" fill="none" stroke="#80906a" stroke-width="1"/><circle cx="'+x+'" cy="'+(y-18)+'" r="4.7" fill="'+(i%2?"#c58498":"#dba6b1")+'" stroke="#a36f82" stroke-width=".65"/><circle cx="'+(x-1.5)+'" cy="'+(y-19.5)+'" r="1.1" fill="#fff1e5" opacity=".8"/>';}out+='<circle cy="-129" r="4.5" fill="#dba6b1" stroke="#a36f82" stroke-width=".65"/>';}
 else if(kind==="goldtwig"){for(let i=0;i<6;i++){const y=-37-i*15,side=i%2?1:-1,x=side*(24-i*2.5);out+='<path d="M0 '+y+'Q'+side*9+' '+(y-9)+' '+x+' '+(y-23)+'" fill="none" stroke="#b69758" stroke-width="1.3"/><path d="M'+x+' '+(y-23)+'q'+side*5+' -8 '+side*6+' -10q'+(-side*2)+' 8 '+(-side*6)+' 10" fill="#cfb36e"/>';}}
 return out;
}
function accessoryFillers(s,a){
 if(a.fillers==="none"||!a.fillerCount)return "";
 const angles={original:[-34,32,-15,14],compact:[-23,22,-10,10],airy:[-43,41,-22,24],asymmetric:[-23,37,4,22],round:[-35,34,-13,14],handtied:[-28,27,-9,16],crescent:[-24,40,8,25],cascade:[-29,39,-8,26],minimalist:[-15,16,-6,7]}[s.arrangement]||[-34,32,-15,14];
 return '<g class="bouquet-ornamental-fillers">'+angles.slice(0,a.fillerCount).map((angle,i)=>'<g data-ornament="'+a.fillers+'" transform="translate(200 333) rotate('+angle+') scale('+num(1.22+(i%2)*.1)+')">'+accessoryFillerMarkup(a.fillers)+'</g>').join("")+'</g>';
}
function accessoryTrim(a,g){
 if(a.trim==="none")return "";
 const color=a.trim==="gold"?"#c0a05f":"#fff8e9",outline=a.trim==="gold"?"#9b7945":"#d3c6af";
 return '<g class="bouquet-lace-trim" fill="none" stroke-linecap="round"><path d="'+g.rimD+'" stroke="'+outline+'" stroke-width="5.5" stroke-linejoin="round"/><path d="'+g.rimD+'" stroke="'+color+'" stroke-width="3.8"/><path d="'+g.rimD+'" stroke="'+color+'" stroke-width="9" stroke-dasharray=".5 8" opacity=".9"/></g>';
}
function accessoryFinishes(a){
 const colors={ivory:["#fff8e8","#ac987c","#625747"],blush:["#f1d8db","#bd8998","#754e60"],kraft:["#d9b78a","#9d7b57","#60452e"],sage:["#dce5cf","#9aab88","#4e694f"]};let out="";
 if(a.card!=="none"){const [fill,edge,ink]=colors[a.card];out+='<g class="bouquet-message-card" transform="translate(194 300) rotate(-7)"><rect x="-49" y="-25" width="98" height="50" rx="3" fill="'+fill+'" stroke="'+edge+'" stroke-width="1"/><rect x="-45" y="-21" width="90" height="42" rx="2" fill="none" stroke="'+edge+'" stroke-width=".55" opacity=".7"/><path d="M-7 -19Q0 -24 7 -19Q0 -14 -7 -19Z" fill="'+edge+'" opacity=".8"/>'+accessoryTextMarkup(a.cardText,0,4,16,3,82,8.4,ink)+'</g>';}
 if(a.tag!=="none"){const [fill,edge,ink]=colors[a.tag];out+='<g class="bouquet-gift-tag"><path d="M207 342Q240 343 239 359" fill="none" stroke="#967c62" stroke-width="1.45"/><g transform="translate(251 372) rotate(12)"><path d="M-26 -17L-16 -24H26V22H-16L-26 15Z" fill="'+fill+'" stroke="'+edge+'" stroke-width="1"/><circle cx="-18" cy="-14" r="2.3" fill="#fffaf0" stroke="'+edge+'" stroke-width=".65"/>'+accessoryTextMarkup(a.tagText,2,2,12,2,39,7.2,ink)+'</g></g>';}
 if(a.pearls){const dots=a.pearls===3?[[190,341],[200,339],[210,341]]:[[184,338],[192,342],[200,339],[208,342],[216,338]];out+='<g class="bouquet-pearl-accents">'+dots.map(([x,y])=>'<g><circle cx="'+x+'" cy="'+y+'" r="3.2" fill="#fff4dd" stroke="#b5a58f" stroke-width=".65"/><circle cx="'+(x-1)+'" cy="'+(y-1)+'" r="1.15" fill="#ffffff" opacity=".9"/></g>').join("")+'</g>';}
 return out;
}
function fresh(){return {version:2,plants:{},bouquet:[],stemColors:{},wrap:"ivory",ribbon:"rose",greenery:true,foliage:freshFoliage(),paperStyle:"plain",ribbonStyle:"bow",ribbonMaterial:"satin",wrapped:false,placements:{},foliagePlacements:{},arrangement:"original",accessories:freshAccessories(),collection:[]};}
function normalize(input){
 const s=fresh();if(!input||typeof input!=="object"||(input.version!==1&&input.version!==2))return s;
 for(const id of species){const p=input.plants&&input.plants[id];if(p&&Number.isInteger(p.stage)&&p.stage>=0&&p.stage<=4)s.plants[id]={id,stage:p.stage,seed:seedFor(id),color:input.version===2?validColor(id,p.color):"default"};}
 if(Array.isArray(input.bouquet))s.bouquet=[...new Set(input.bouquet.filter(id=>stemSpecies(id)&&s.plants[stemSpecies(id)]?.stage===4))].slice(0,MAX_STEMS);
 if(own(wraps,input.wrap))s.wrap=input.wrap;if(own(ribbons,input.ribbon))s.ribbon=input.ribbon;s.greenery=input.greenery!==false;s.foliage=normalizedFoliage(input.foliage);if(ribbonMaterials.includes(input.ribbonMaterial))s.ribbonMaterial=input.ribbonMaterial;if(paperStyles.includes(input.paperStyle))s.paperStyle=input.paperStyle;if(ribbonStyles.includes(input.ribbonStyle))s.ribbonStyle=input.ribbonStyle;s.wrapped=s.bouquet.length>0&&(typeof input.wrapped==="boolean"?input.wrapped:true);if(arrangementStyles.includes(input.arrangement))s.arrangement=input.arrangement;for(const id of s.bouquet){s.stemColors[id]=input.version===2?validColor(stemSpecies(id),input.stemColors?.[id]):"default";const p=validPlacement(input.placements?.[id],s.arrangement);if(p)s.placements[id]=p;}for(const item of foliageLayout(s,true)){const p=validFoliagePlacement(input.foliagePlacements?.[item.id]);if(p)s.foliagePlacements[item.id]=p;}s.accessories=normalizeAccessories(input.accessories);s.collection=normalizeCollection(input.collection);return s;
}
function plant(s,id){if(!species.includes(id)||s.plants[id])return false;s.plants[id]={id,stage:0,seed:seedFor(id),color:"default"};return true;}
function water(s,id){const p=s.plants[id];if(!p||p.stage>=4)return false;p.stage++;return true;}
function add(s,kind){const id=nextStem(s,kind);if(!id)return false;s.bouquet.push(id);s.stemColors[id]=validColor(kind,s.plants[kind].color);s.wrapped=false;return true;}
function remove(s,id){const i=s.bouquet.indexOf(id);if(i<0)return false;s.bouquet.splice(i,1);delete s.placements[id];delete s.stemColors[id];s.wrapped=false;return true;}
function move(s,id,delta){if(delta!==1&&delta!==-1)return false;const i=s.bouquet.indexOf(id),j=i+delta;if(i<0||j<0||j>=s.bouquet.length)return false;[s.bouquet[i],s.bouquet[j]]=[s.bouquet[j],s.bouquet[i]];s.wrapped=false;return true;}
function escape(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));}
function leaf(x,y,side,size){return '<path d="M'+x+' '+y+' q'+(side*size)+' '+(-size*.95)+' '+(side*size*1.28)+' '+(-size*.7)+' q'+(-side*size*.1)+' '+size*.72+' '+(-side*size*1.28)+' '+size*.7+'" fill="#73916f" stroke="#547553" stroke-width=".65"/><path d="M'+x+' '+y+' l'+(side*size*.96)+' '+(-size*.58)+'" stroke="#d4dfb8" stroke-width=".65" opacity=".6"/>';}
/* petalPath and smoothClosed adapted from BLOOM° index.html at f052a78915c30ec3a1b22eab90fb508795bcadf0.
   Copyright (c) 2026 Alessio Sabatino; MIT; vendor/BLOOM/LICENSE.
   Bounded sample counts and project-seeded randomness are supplied by our renderer. */
function petalPath(o) {
  const len = o.len || 70;
  const wid = o.wid || 30;
  const fullAt = o.fullAt === undefined ? 0.46 : o.fullAt;
  const plump = o.plump === undefined ? 0.85 : o.plump;
  const curl = o.curl || 0;
  const lean = o.lean || 0;
  const ruffle = o.ruffle || 0;
  const ruffleFreq = o.ruffleFreq || 3;
  const tip = o.tip || 'round';
  const asym = o.asym || 0;
  // Sample in proportion to the petal's size: a 17px heart petal needs a
  // fraction of the curve segments a 92px guard petal does.
  const steps = o.steps || Math.max(7, Math.min(15, Math.round(len / 7)));
  const rnd = o.rnd || Math.random;

  // Tipped petals stop short of the apex so the blade still has width
  // there; the tip cap is then carved in explicitly.
  const blunt = (tip === 'cleft' || tip === 'notch' || tip === 'fringe');
  const tEnd = blunt ? 0.84 : 1;
  const L = len / tEnd;

  const e = Math.log(0.5) / Math.log(Math.max(0.08, Math.min(0.92, fullAt)));
  const phaseR = rnd() * Math.PI * 2;
  const phaseL = rnd() * Math.PI * 2;

  const profile = (t) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, e))), plump);
  // Centreline: bends sideways (curl) and tilts (lean) for a 3-D read.
  const axisX = (t) => curl * Math.sin(Math.PI * t) + lean * t * t;
  const axisY = (t) => -L * t;

  const right = [], left = [];
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * tEnd;
    const base = wid * profile(t);
    const waveR = 1 + ruffle * Math.sin(ruffleFreq * Math.PI * t + phaseR) * t;
    const waveL = 1 + ruffle * Math.sin(ruffleFreq * Math.PI * t + phaseL) * t;
    right.push([axisX(t) + base * waveR * (1 + asym), axisY(t)]);
    left.push([axisX(t) - base * waveL * (1 - asym), axisY(t)]);
  }

  const pts = [[0, 0]];
  for (let i = 1; i <= steps; i++) pts.push(right[i]);

  const rx = right[steps][0], lx = left[steps][0];
  const ax = axisX(tEnd);
  const apex = -len;

  if (tip === 'notch') {
    pts.push([rx * 0.6 + ax * 0.4, apex]);
    pts.push([ax, apex * 0.90]);
    pts.push([lx * 0.6 + ax * 0.4, apex]);
  } else if (tip === 'cleft') {
    pts.push([rx * 0.72 + ax * 0.28, apex * 1.01]);
    pts.push([ax, apex * 0.86]);
    pts.push([lx * 0.72 + ax * 0.28, apex * 1.01]);
  } else if (tip === 'fringe') {
    // Three small teeth, the way a daisy ray or a cornflower is toothed.
    const teeth = 3;
    for (let k = 0; k <= teeth * 2; k++) {
      const f = k / (teeth * 2);
      const px = rx + (lx - rx) * f;
      const peak = (k % 2 === 0) ? apex * 1.02 : apex * 0.84;
      pts.push([px, peak]);
    }
  } else if (tip === 'point') {
    pts.push([ax, apex * 1.08]);
  }

  for (let i = steps; i >= 1; i--) pts.push(left[i]);
  return smoothClosed(pts);
}

/** Closed Catmull-Rom → cubic Bézier, rounded to keep the markup light. */
function smoothClosed(pts) {
  const n = pts.length;
  const f = (v) => Math.round(v * 10) / 10;
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${f(c1x)} ${f(c1y)}, ${f(c2x)} ${f(c2y)}, ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + ' Z';
}
const bloomCache=new Map();
function bloomShape(id,seed,color="default"){
 const key=id+":"+seed+":"+validColor(id,color);if(bloomCache.has(key)){const v=bloomCache.get(key);bloomCache.delete(key);bloomCache.set(key,v);return v;}
 const random=rng(seed),[mid,dark,light]=palette(id,color);
 const circle=(cx,cy,r,fill,opacity=1)=>'<circle cx="'+num(cx)+'" cy="'+num(cy)+'" r="'+num(r)+'" fill="'+fill+'" opacity="'+opacity+'"/>';
 let p="";
 function petals(n,length,width,fill,{offset=0,base=0,ruffle=.06,tip="round",curl=0,fullAt=.57,lean=0,stroke=dark}={}){
  let s="";
  for(let i=0;i<n;i++){
   const a=i*360/n+offset+(random()-.5)*9;
   const len=length*(.90+random()*.19),wid=width*(.89+random()*.20);
   const d=petalPath({len,wid,fullAt,plump:.74,curl:curl+(random()-.5)*1.7,lean:lean+(random()-.5)*2,ruffle,ruffleFreq:3,tip,asym:(random()-.5)*.19,steps:5,rnd:random});
   s+='<g transform="rotate('+num(a)+') translate(0 '+num(-base)+')"><path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".48" stroke-opacity=".32" stroke-linejoin="round" opacity=".94"/><path d="M0 -2 Q'+num(curl*.3)+' '+num(-len*.55)+' '+num(lean*.6)+' '+num(-len*.82)+'" fill="none" stroke="'+light+'" stroke-width=".7" opacity=".30"/></g>';
  }return s;
 }
 if(id==="rose"){
  p=petals(7,23,10,dark,{base:7,offset:10,curl:3,ruffle:.08,fullAt:.67})+petals(7,21,9,mid,{base:4,offset:31,curl:4,ruffle:.12,fullAt:.65})+petals(6,15,7,light,{base:2,offset:14,curl:3,fullAt:.65})+petals(5,9,4,dark,{offset:35,curl:2})+petals(4,6,2.8,mid,{offset:13,curl:1.5});
 }else if(id==="peony"){
  p=petals(9,24,10,dark,{base:7,ruffle:.17,tip:"cleft",fullAt:.72})+petals(9,23,10,mid,{base:4,offset:22,ruffle:.22,tip:"cleft",fullAt:.72})+petals(7,18,8,light,{base:2,offset:9,ruffle:.22,tip:"notch",fullAt:.68})+petals(5,10,5,mid,{offset:32,ruffle:.18})+circle(0,0,4,"#d4ac70");
  for(let i=0;i<10;i++){const a=random()*Math.PI*2,rr=2+random()*3;p+=circle(Math.cos(a)*rr,Math.sin(a)*rr,.9,"#e8c98a");}
 }else if(id==="tulip"){
  const tulip=(angle,fill,len,wid,lean)=>'<path transform="rotate('+angle+')" d="'+petalPath({len,wid,fullAt:.69,plump:.65,curl:lean*.65,lean,ruffle:.025,steps:7,rnd:random})+'" fill="'+fill+'" stroke="'+dark+'" stroke-width=".55" stroke-opacity=".48"/>';
  p='<g transform="translate(0 12)">'+tulip(-29,dark,42,11,-5)+tulip(29,dark,42,11,5)+tulip(0,light,44,12,0)+tulip(-17,mid,38,13,-2)+tulip(18,light,38,13,2)+'<path d="M0 -34 Q-4 -16 0 -2 M-16 -26 Q-8 -12 -3 -2 M15 -27 Q8 -12 3 -2" stroke="'+dark+'" opacity=".24" fill="none" stroke-width=".7"/></g>';
 }else if(id==="daisy"||id==="sunflower"){
  const sun=id==="sunflower",rad=sun?12:7;
  p=petals(sun?19:13,sun?21:23,sun?4.9:3.8,dark,{base:rad-2,tip:sun?"point":"fringe",ruffle:.035,fullAt:.62})+petals(sun?16:12,sun?20:22,sun?4.4:3.5,mid,{base:rad-2,offset:13,tip:sun?"point":"fringe",ruffle:.04,fullAt:.62})+circle(0,0,rad,sun?"#775536":"#d6ad57");
  const dots=sun?40:19;for(let i=0;i<dots;i++){const a=i*2.399963229728653,rr=Math.sqrt((i+.5)/dots)*(rad-1.4);p+=circle(Math.cos(a)*rr,Math.sin(a)*rr,sun?1.05:.8,sun?["#a57b48","#d3a563","#5a412d"][i%3]:["#f3d689","#ad833f"][i%2]);}
 }else if(id==="lily"){
  p=petals(3,34,9,dark,{offset:60,tip:"point",curl:2,fullAt:.57})+petals(3,37,12,mid,{tip:"point",curl:-2,fullAt:.53})+circle(0,0,5,light);
  for(let i=0;i<6;i++){const a=i*Math.PI/3,x=Math.sin(a)*17,y=-Math.cos(a)*17;p+='<path d="M0 0 Q'+num(x*.5)+' '+num(y*.28)+' '+num(x)+' '+num(y)+'" stroke="#d6b36c" stroke-width="1.5" fill="none"/>'+circle(x,y,2.3,"#a96a3c");for(let k=0;k<3;k++)p+=circle(Math.sin(a+.18)* (8+k*4),-Math.cos(a+.18)*(8+k*4),.9,dark,.68);}
  p+=circle(0,0,2.2,"#7a9769");
 }else if(id==="carnation"){
  p=petals(9,24,10,dark,{base:5,ruffle:.25,tip:"fringe",fullAt:.74})+petals(10,21,9,mid,{base:4,offset:15,ruffle:.28,tip:"fringe",fullAt:.72})+petals(8,17,7,light,{offset:31,ruffle:.24,tip:"cleft",fullAt:.72})+petals(7,10,5,mid,{offset:11,ruffle:.25,tip:"fringe"});
 }else if(id==="lavender"){
  p='<path d="M0 28Q-2 0 0 -32" stroke="#718560" stroke-width="1.5" fill="none"/>';
  for(let k=0;k<8;k++){const y=24-k*7,w=7*(1-k*.067);for(const side of [-1,1]){const x=side*w;p+='<g transform="translate('+num(x)+' '+y+') rotate('+side*35+')"><ellipse rx="3.3" ry="6.5" fill="'+dark+'"/><ellipse cy="-2" rx="3.2" ry="4.1" fill="'+mid+'"/><ellipse cx="-1" cy="-4" rx="1.4" ry="2" fill="'+light+'"/></g>';}}
  p+=circle(0,-32,2.6,light);
 }else if(id==="orchid"){
  p='<path d="M0 2C-8 -8 -19 -26 -6 -34C7 -42 13 -26 3 -5C14 -24 37 -25 35 -7C34 9 17 12 5 5C21 17 17 32 3 23C-9 34 -23 18 -7 6C-22 15 -39 5 -35 -10C-31 -26 -12 -22 0 2Z" fill="'+dark+'" stroke="'+dark+'" stroke-width=".7"/><path d="M0 -1C-12 -25 -36 -29 -37 -10C-39 7 -18 14 0 3C18 14 39 7 37 -10C36 -29 12 -25 0 -1Z" fill="'+mid+'" stroke="'+dark+'" stroke-width=".6"/><path d="M0 2C-6 -9 -13 -3 -10 6C-23 14 -12 23 0 17C12 23 23 14 10 6C13 -3 6 -9 0 2Z" fill="'+light+'" stroke="'+dark+'" stroke-width="1"/><path d="M-5 6Q0 15 5 6L3 14Q0 19 -3 14Z" fill="'+dark+'"/>'+circle(0,1,3.1,"#efd48e");
 }else if(id==="hydrangea"){
  // Overlapping four-sepal florets on a rounded cluster, bounded at 19.
  const spots=[[0,-24],[-13,-20],[13,-20],[-23,-9],[0,-12],[23,-9],[-28,5],[-14,2],[14,2],[28,5],[-22,16],[-8,15],[8,15],[22,16],[-11,27],[11,27],[0,2],[-15,-8],[15,-8]];
  for(const [xx,yy] of spots){const x=xx+(random()-.5)*2,y=yy+(random()-.5)*2;p+='<g transform="translate('+num(x)+' '+num(y)+') rotate('+num(random()*80)+')">';for(let k=0;k<4;k++)p+='<ellipse transform="rotate('+(k*90)+')" cy="-4" rx="4.8" ry="6" fill="'+(k%2?mid:light)+'" stroke="'+dark+'" stroke-width=".65"/>';p+=circle(0,0,2.2,dark)+'</g>';}
 }else if(id==="ranunculus"){
  // Concentric cup-shaped layers, compact center; intentionally distinct from rose.
  for(const [n,len,wid,base,offset,fill] of [[12,15,9,16,0,dark],[11,14,8,12,15,mid],[10,12,7.5,9,4,light],[9,10,6,6,19,mid],[7,8,4.8,3,7,light],[6,5,3,1,23,mid]])p+=petals(n,len,wid,fill,{base,offset,fullAt:.8,ruffle:.025,curl:1});
  p+=circle(0,0,2.2,"#b7a76d");
 }else if(id==="dahlia"){
  // Decorative ball-dahlia silhouette: pointed, folded rays in staggered tiers.
  for(const [n,len,wid,base,offset,fill] of [[13,21,5.5,10,0,dark],[12,20,5.2,7,14,mid],[10,16,4.5,4,2,light],[8,11,3.6,2,20,mid],[6,7,2.4,0,0,light]])p+=petals(n,len,wid,fill,{base,offset,tip:"point",fullAt:.46,curl:1.1,ruffle:.02});
  p+=circle(0,0,2.4,dark);
 }else if(id==="cosmos"){
  p=petals(8,30,10,mid,{base:3,offset:5,tip:"notch",fullAt:.75,ruffle:.06})+circle(0,0,6.4,"#ad7937");
  for(let k=0;k<13;k++){const a=k*2.399963,r=Math.sqrt((k+.5)/13)*5;p+=circle(Math.cos(a)*r,Math.sin(a)*r,1.35,"#efd080");}
 }else if(id==="daffodil"){
  p=petals(6,30,10,mid,{offset:30,tip:"point",fullAt:.56,ruffle:.025});
  p+='<path d="M-9 -6Q-15 -3 -14 7Q-9 16 4 15Q17 15 17 4Q15 -7 5 -8Z" fill="'+dark+'" stroke="'+dark+'" stroke-width="1"/><path d="M-10 -4Q-17 1 -11 9Q-6 14 1 11Q6 15 13 9Q21 2 13 -4Q8 -9 1 -6Q-6 -10 -10 -4Z" fill="'+light+'" stroke="'+dark+'" stroke-width="1.1"/><ellipse cx="2" cy="2" rx="8" ry="5" fill="'+dark+'"/><ellipse cx="2" cy="1" rx="3" ry="2" fill="#e7b45a"/>';
 }else if(id==="lisianthus"){
  p=petals(5,30,13,dark,{base:4,offset:0,fullAt:.73,ruffle:.08})+petals(5,26,12,mid,{base:2,offset:36,fullAt:.76,ruffle:.13})+petals(5,18,9,light,{offset:10,fullAt:.71,ruffle:.11})+circle(0,0,4.5,"#b7bc82")+circle(1,-1,2.1,dark);
 }else if(id==="forgetmenot"){
  const spots=[[-17,-18],[2,-25],[20,-12],[-25,1],[-7,-3],[12,6],[-12,19],[22,19]];
  for(const [x,y] of spots){p+='<path d="M0 24Q'+num(x*.5)+' 3 '+x+' '+y+'" stroke="#6c906b" fill="none" stroke-width="1"/><g transform="translate('+x+' '+y+')">';for(let k=0;k<5;k++)p+='<ellipse cy="-4.7" rx="4.2" ry="5" transform="rotate('+(k*72)+')" fill="'+(k%2?mid:light)+'" stroke="'+dark+'" stroke-width=".55"/>';p+=circle(0,0,2.6,"#f2ce65")+circle(0,0,.9,"#a88345")+'</g>';}
 }else if(id==="magnolia"){
  p=petals(3,34,12,dark,{offset:0,fullAt:.59,ruffle:.015,curl:2})+petals(3,36,14,mid,{offset:60,fullAt:.64,ruffle:.015,curl:-1})+petals(3,26,10,light,{offset:25,fullAt:.66,ruffle:.01});
  p+='<ellipse cy="-1" rx="5" ry="9" fill="#b9aa72"/>';for(let k=0;k<9;k++)p+=circle((k%3-1)*2.5,-6+Math.floor(k/3)*4,1.35,"#d5bc82");
 }else{
  for(let i=0;i<10;i++){const a=i*2.399963,rr=10+random()*19,cx=Math.cos(a)*rr,cy=Math.sin(a)*rr; p+='<path d="M0 12 Q'+num(cx*.45)+' '+num(cy*.4)+' '+num(cx)+' '+num(cy)+'" stroke="#77916b" fill="none" stroke-width=".8"/>';for(let k=0;k<5;k++){const ang=k*Math.PI*2/5;p+=circle(cx+Math.cos(ang)*2.6,cy+Math.sin(ang)*2.6,2.8,k%2?mid:light,.96);}p+=circle(cx,cy,1.5,"#c6ad76");}
 }
 if(bloomCache.size>=64)bloomCache.delete(bloomCache.keys().next().value);bloomCache.set(key,p);return p;
}
function bloom(id,seed,x,y,opening=1,color="default"){
 return '<g transform="translate('+num(x)+' '+num(y)+') scale('+num(opening)+')">'+bloomShape(id,seed,color)+'</g>';
}
function flowerMarkup(p,part="all"){
 if(!p||!species.includes(p.id))return "";
 const id=p.id,color=validColor(id,p.color),stage=clamp(Number.isFinite(p.stage)?p.stage:0,0,4),random=rng(p.seed),lean=num((random()-.5)*25),heights=[0,32,78,112,120],low=Math.floor(stage),high=Math.min(4,low+1),height=heights[low]+(heights[high]-heights[low])*(stage-low);
 if(stage===0)return '<ellipse cx="0" cy="-3" rx="5" ry="3" fill="#92734f" transform="rotate(-25)"/>';
 const x=lean*height/120,y=-height;
 let s='<path d="M0 0 Q'+num(-x*.4)+' '+num(y*.5)+' '+num(x)+' '+num(y)+'" fill="none" stroke="#5e805d" stroke-width="'+num(1.3+2*Math.min(1,stage))+'" stroke-linecap="round"/>';
 function growingLeaf(lx,ly,side,size,amount){if(amount<=0)return "";return '<g transform="translate('+num(lx)+' '+num(ly)+') scale('+num(amount)+')">'+leaf(0,0,side,size)+'</g>';}
 if(id==="orchid"){
  s+=growingLeaf(0,-height*.07,-1,27,Math.min(1,stage*.58))+growingLeaf(0,-height*.12,1,27,clamp(stage-1,0,1));
 }else if(id==="magnolia"||id==="hydrangea"){
  // Cut flowering branch with broad leaves; scaled to the shared stem anchor.
  s+=growingLeaf(0,-height*.25,-1,28,Math.min(1,stage*.58))+growingLeaf(x*.3,-height*.5,1,27,clamp(stage-1,0,1))+growingLeaf(x*.6,-height*.72,-1,19,clamp(stage-1.45,0,1));
 }else if(id==="cosmos"){
  for(let k=0;k<3;k++){const a=clamp(stage-k*.55,0,1),yy=-height*(.25+.2*k),xx=x*(.2+.18*k);if(a>0)s+='<g transform="translate('+num(xx)+' '+num(yy)+') scale('+num(a)+')" stroke="#6c906b" stroke-width="1" stroke-linecap="round" fill="none"><path d="M0 0L-22 -20M0 0L22 -20M-7 -6L-18 -8M-12 -11L-14 -21M7 -6L18 -8M12 -11L14 -21"/></g>';}
 }else if(id==="daffodil"){
  for(let k=0;k<3;k++){const a=clamp(stage-k*.4,0,1),side=k%2?1:-1;if(a>0)s+='<g transform="scale('+num(a)+')"><path d="M0 0Q'+side*23+' -35 '+side*(12+k*6)+' -82Q'+side*5+' -43 0 0Z" fill="#75956e" stroke="#53764f" stroke-width=".7"/></g>';}
 }else if(id==="lavender"||id==="carnation"||id==="lily"){
  for(let i=0;i<4;i++){const a=clamp(stage-i*.55,0,1);if(a>0){const yy=-height*(.15+i*.16),xx=x*(.12+i*.13),side=i%2?1:-1;s+='<g transform="translate('+num(xx)+' '+num(yy)+') scale('+num(a)+')"><path d="M0 0Q'+side*9+' -21 '+side*(id==="lily"?24:13)+' -26Q'+side*12+' -6 0 0Z" fill="#73916f" stroke="#547553" stroke-width=".55"/></g>';}}
 }else{
  s+=growingLeaf(0,-height*.23,-1,21,Math.min(1,stage*.58));
  s+=growingLeaf(x*.25,-height*.48,1,23,clamp(stage-1,0,1))+growingLeaf(x*.6,-height*.74,-1,14,clamp(stage-1.45,0,1));
 }
 if(part==="stem")return s;if(part==="head")s="";
 const bud=clamp(stage-2,0,1),opening=clamp(stage-3,0,1);
 if(bud>0&&opening<1)s+='<g transform="translate('+num(x)+' '+num(y)+') scale('+num(bud*(1-opening*.6))+')" opacity="'+num(1-opening)+'"><ellipse cx="0" cy="-5" rx="9" ry="14" fill="'+palette(id,color)[0]+'"/><path d="M-9 1Q0 15 9 1L0 7Z" fill="#73916f"/></g>';
 if(opening>0)s+=bloom(id,p.seed,x,y,.28+.72*opening,color);
 return s;
}
function potSvg(p){
 const art=p?flowerMarkup(p):'<ellipse cx="0" cy="0" rx="2" ry="1" fill="#8d7657"/>';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -22 180 227" aria-hidden="true"><ellipse cx="90" cy="190" rx="46" ry="7" fill="#b8a88d" opacity=".23"/><path d="M52 148H128L119 185Q90 194 61 185Z" fill="#b77f64" stroke="#98674f"/><path d="M61 155L68 181" stroke="#e2b49a" stroke-width="5" opacity=".5"/><rect x="47" y="143" width="86" height="11" rx="3" fill="#c79075" stroke="#a36c55"/><ellipse cx="90" cy="143" rx="38" ry="5" fill="#79614a"/><g transform="translate(90 142)">'+art+'</g></svg>';
}
function setWrapped(s,value){if(!s.bouquet.length||typeof value!=="boolean"||s.wrapped===value)return false;s.wrapped=value;return true;}
const arrangementStyles=Object.freeze(["original","compact","airy","asymmetric","round","handtied","crescent","cascade","minimalist"]);
const classicAngles=[[],[-41],[-49,47],[-49,-37,47],[-49,-37,33,47]];
const sprigArrangements={eucalyptus:[[-53,1.27],[49,1.27],[-25,1.37]],fern:[[54,1.2],[-48,1.22],[36,1.27]],olive:[[-39,1.39],[41,1.34],[-17,1.43]],ruscus:[[46,1.22],[-43,1.22],[24,1.32]]};
function validFoliagePlacement(p){if(!p||!Number.isFinite(p.angle)||!Number.isFinite(p.scale))return null;return {angle:num(clamp(p.angle,-58,58)),scale:num(clamp(p.scale,1,1.45))};}
function foliageLayout(s,includeHidden=false){
 if(!includeHidden&&(!s.greenery||!s.bouquet.length))return [];
 const f=normalizedFoliage(s.foliage),out=[];
 for(const kind of foliageKinds)for(let i=0;i<f[kind];i++){let [angle,scale]=kind==="classic"?[classicAngles[f.classic][i],1.37]:sprigArrangements[kind][i];
 if(s.arrangement==="round"){angle*=.85;scale*=1.04;}else if(s.arrangement==="handtied"){angle*=.83;scale*=.94;}else if(s.arrangement==="crescent"){angle=angle*.87+12;scale*=angle>0?1.05:.88;}else if(s.arrangement==="cascade"){angle=angle*.9+9;scale*=angle>0?1.04:.91;}else if(s.arrangement==="minimalist"){angle*=.55;scale*=.81;}
 angle=num(clamp(angle,-58,58));scale=num(clamp(scale,1,1.45));const id="fol-"+kind+"~"+(i+1);out.push({id,kind,index:i+1,x:200,y:338,angle,scale,...validFoliagePlacement(s.foliagePlacements?.[id])});}
 return out;
}
function setFoliagePlacement(s,id,p){const item=foliageLayout(s).find(x=>x.id===id),value=validFoliagePlacement(p);if(!item||!value||(item.angle===value.angle&&item.scale===value.scale))return false;s.foliagePlacements[id]=value;s.wrapped=false;return true;}
function clearFoliagePlacement(s,id){if(!own(s.foliagePlacements,id))return false;delete s.foliagePlacements[id];s.wrapped=false;return true;}
function foliageHead(item){const a=item.angle*Math.PI/180;return {x:item.x+item.scale*112*Math.sin(a),y:item.y-item.scale*112*Math.cos(a)};}
function foliagePlacementFromHead(item,x,y){if(!Number.isFinite(x)||!Number.isFinite(y))return null;const dx=x-item.x,dy=Math.min(-1,y-item.y);return validFoliagePlacement({angle:Math.atan2(dx,-dy)*180/Math.PI,scale:Math.hypot(dx,dy)/112});}
function setArrangement(s,style){if(!arrangementStyles.includes(style)||!s.bouquet.length||(s.arrangement===style&&!Object.keys(s.placements).length))return false;s.arrangement=style;s.placements={};s.wrapped=false;return true;}
function placementLimits(style,angle=0){return {minAngle:-40,maxAngle:style==="cascade"?82:40,minScale:style==="cascade"?.85:1.10,maxScale:style==="cascade"&&angle>40?1.20:1.68};}
function validPlacement(p,style="original"){
 if(!p||!Number.isFinite(p.angle)||!Number.isFinite(p.scale))return null;
 const limits=placementLimits(style,p.angle),angle=num(clamp(p.angle,limits.minAngle,limits.maxAngle));
 return {angle,scale:num(clamp(p.scale,limits.minScale,placementLimits(style,angle).maxScale))};
}
function setPlacement(s,id,p){
 if(!s.bouquet.includes(id))return false;const value=validPlacement(p,s.arrangement);if(!value)return false;
 const current=bouquetLayout(s.bouquet,s.placements,s.arrangement).find(x=>x.id===id);
 if(current.angle===value.angle&&current.scale===value.scale)return false;
 s.placements[id]=value;s.wrapped=false;return true;
}
function clearPlacement(s,id){if(!own(s.placements,id))return false;delete s.placements[id];s.wrapped=false;return true;}
function autoArrange(s){if(!Object.keys(s.placements).length&&!Object.keys(s.foliagePlacements).length&&s.arrangement==="original")return false;s.placements={};s.foliagePlacements={};s.arrangement="original";s.wrapped=false;return true;}
const bouquetFields=["bouquet","stemColors","wrap","ribbon","greenery","foliage","paperStyle","ribbonStyle","ribbonMaterial","wrapped","placements","foliagePlacements","arrangement","accessories"];
function bouquetSnapshot(s){return JSON.parse(JSON.stringify(Object.fromEntries(bouquetFields.map(k=>[k,s[k]]))));}
function restoreBouquet(s,snapshot){const n=normalize({...s,...snapshot});for(const k of bouquetFields)s[k]=n[k];return s;}
// Collection entries are bounded, self-contained arrangement snapshots, not plant progress.
const MAX_COLLECTION=30,MAX_BOUQUET_NAME=60;
function cleanBouquetName(value){return typeof value==="string"?Array.from(value.trim().replace(/[\u0000-\u001f\u007f]/g," ")).slice(0,MAX_BOUQUET_NAME).join("").trim():"";}
function collectionState(snapshot){
 const plants={};
 for(const id of Array.isArray(snapshot?.bouquet)?snapshot.bouquet.slice(0,MAX_STEMS*2):[]){const kind=stemSpecies(id);if(kind)plants[kind]={id:kind,stage:4,seed:seedFor(kind),color:"default"};}
 // Explicitly omit collection from nested normalization to prevent recursion.
 const fields=Object.fromEntries(bouquetFields.map(k=>[k,snapshot?.[k]]));
 return normalize({...fields,version:2,plants,collection:[]});
}
function normalizeCollection(input){
 if(!Array.isArray(input))return [];const out=[],seen=new Set();
 for(const entry of input.slice(0,MAX_COLLECTION*2)){
  if(out.length>=MAX_COLLECTION)break;
  const id=entry?.id,name=cleanBouquetName(entry?.name);
  if(typeof id!=="string"||!/^b(?:[1-9]|[12][0-9]|30)$/.test(id)||seen.has(id)||!name||!entry?.snapshot)continue;
  const state=collectionState(entry.snapshot);if(!state.bouquet.length)continue;
  seen.add(id);out.push({id,name,snapshot:bouquetSnapshot(state)});
 }return out;
}
function saveCollection(s,name,snapshot=bouquetSnapshot(s)){
 const clean=cleanBouquetName(name);if(!clean||s.collection.length>=MAX_COLLECTION)return null;
 const saved=collectionState(snapshot);if(!saved.bouquet.length)return null;
 let id;for(let i=1;i<=MAX_COLLECTION;i++){const candidate="b"+i;if(!s.collection.some(e=>e.id===candidate)){id=candidate;break;}}
 if(!id)return null;s.collection.push({id,name:clean,snapshot:bouquetSnapshot(saved)});return id;
}
function renameCollection(s,id,name){const entry=s.collection.find(e=>e.id===id),clean=cleanBouquetName(name);if(!entry||!clean||entry.name===clean)return false;entry.name=clean;return true;}
function duplicateCollection(s,id,name){const entry=s.collection.find(e=>e.id===id);return entry?saveCollection(s,name,entry.snapshot):null;}
function removeCollection(s,id){const i=s.collection.findIndex(e=>e.id===id);if(i<0)return false;s.collection.splice(i,1);return true;}
function canRestoreCollection(s,id){const entry=s.collection.find(e=>e.id===id);return !!entry&&entry.snapshot.bouquet.every(stem=>s.plants[stemSpecies(stem)]?.stage===4);}
function restoreCollection(s,id){const entry=s.collection.find(e=>e.id===id);if(!entry||!canRestoreCollection(s,id))return false;restoreBouquet(s,entry.snapshot);return true;}
function bouquetLayout(ids,placements={},style="original"){
 const n=ids.length;
 // Asymmetrical, tiered fan: preserve sequence from left to right, vary height.
 return ids.map((id,i)=>{const u=n===1?0:2*i/(n-1)-1;let angle=u*34,scale=1.43+(1-Math.abs(u))*.20+(i%2)*.09,x=200+u*13;
 if(style==="compact"){angle=u*23;scale=1.25+(1-Math.abs(u))*.30+(i%2)*.06;}
 else if(style==="airy"){angle=u*39;scale=1.32+(1-Math.abs(u))*.29+(i%2)*.07;}
 else if(style==="asymmetric"){angle=u*31+6;scale=1.12+(1-u)*.25+(i%2)*.06;}
 else if(style==="round"){angle=u*31;scale=1.36+(1-u*u)*.27+(i%2)*.045;x=200+u*10;}
 else if(style==="handtied"){angle=u*27+(i%2?4:-4);scale=1.34+(1-Math.abs(u))*.22+(i%3)*.035;x=200+u*8;}
 else if(style==="crescent"){angle=u*30+9;scale=1.10+(1-Math.pow((u-.28)/1.28,2))*.5+(i%2)*.05;x=200+u*10;}
 else if(style==="cascade"){if(u>.25&&n>1){const v=(u-.25)/.75;angle=41+v*41;scale=1.19-v*.19;x=194+u*6;}else{angle=u*31;scale=1.48+(1-Math.abs(u))*.17;x=196+u*9;}}
 else if(style==="minimalist"){angle=u*12;scale=1.56+(i%2)*.08-Math.abs(u)*.12;x=200+u*5;}
 return {id,x:num(x),y:332,...validPlacement({angle,scale},style),...validPlacement(placements[id],style)};});
}
// The same transform is used in preview, pointer editing and standalone export.
function placementTransform(item){return "translate("+item.x+" "+item.y+") rotate("+item.angle+") scale("+item.scale+")";}
function flowerHead(plant,item){
 const lean=num((rng(plant.seed)()-.5)*25),a=item.angle*Math.PI/180;
 return {x:item.x+item.scale*(lean*Math.cos(a)+120*Math.sin(a)),y:item.y+item.scale*(lean*Math.sin(a)-120*Math.cos(a))};
}
function placementFromHead(plant,item,x,y,style="original"){
 if(!Number.isFinite(x)||!Number.isFinite(y))return null;
 const lean=num((rng(plant.seed)()-.5)*25),dx=x-item.x,dy=Math.min(-1,y-item.y);
 return validPlacement({angle:(Math.atan2(dx,-dy)-Math.atan2(lean,120))*180/Math.PI,scale:Math.hypot(dx,dy)/Math.hypot(lean,120)},style);
}
// Original bounded SVG foliage; all sprigs share the bouquet anchor.
function foliageMarkup(kind){
 let out='<path d="M0 0Q-5 -55 0 -112" stroke="#718664" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
 if(kind==="eucalyptus"){
  for(let i=0;i<6;i++){const y=-27-i*14,x=(i%2?1:-1)*(13-i*.8);out+='<path d="M0 '+y+'Q'+num(x*.5)+' '+(y-3)+' '+num(x)+' '+(y-6)+'" stroke="#728d7f" fill="none" stroke-width="1"/><ellipse cx="'+num(x)+'" cy="'+(y-7)+'" rx="'+num(11-i*.65)+'" ry="'+num(8-i*.35)+'" transform="rotate('+(i%2?25:-25)+' '+num(x)+' '+(y-7)+')" fill="'+(i%2?"#8aa99a":"#9db7a8")+'" stroke="#64887a" stroke-width=".65"/><path d="M0 '+y+'L'+num(x)+' '+(y-7)+'" stroke="#d1e0ce" stroke-width=".6" opacity=".68"/>';}
  out+='<ellipse cy="-113" rx="6" ry="9" fill="#9db7a8" stroke="#64887a" stroke-width=".65"/>';
 }else if(kind==="fern"){
  for(let i=0;i<9;i++){const y=-19-i*10,l=24-i*2.15;for(const side of [-1,1])out+='<path d="M0 '+y+'Q'+num(side*l*.6)+' '+(y-13)+' '+num(side*l)+' '+(y-12)+'Q'+num(side*l*.6)+' '+(y+2)+' 0 '+y+'Z" fill="'+(i%2?"#7e9b67":"#608557")+'" stroke="#50764f" stroke-width=".45"/><path d="M0 '+y+'L'+num(side*l*.77)+' '+(y-9)+'" stroke="#bdd29b" stroke-width=".45"/>';}
  out+='<path d="M0 -100Q-5 -110 1 -121Q6 -113 0 -100Z" fill="#72965c"/>';
 }else if(kind==="olive"){
  for(let i=0;i<5;i++){const y=-27-i*16;for(const side of [-1,1]){const x=side*(20-i*1.5);out+='<path d="M0 '+y+'Q'+num(x*.5)+' '+(y-15)+' '+num(x)+' '+(y-22)+'Q'+num(x*.72)+' '+(y-5)+' 0 '+y+'Z" fill="'+(side<0?"#9ba991":"#7b9477")+'" stroke="#617c60" stroke-width=".6"/><path d="M0 '+y+'L'+num(x*.84)+' '+(y-18)+'" stroke="#d7debd" stroke-width=".55"/>';}}
  out+='<path d="M0 -102Q-9 -113 1 -124Q8 -114 0 -102Z" fill="#879d80"/>';
 }else if(kind==="ruscus"){
  for(let i=0;i<6;i++){const side=i%2?1:-1,y=-20-i*15,l=23-i*1.6;out+='<path d="M0 '+y+'Q'+num(side*l*.8)+' '+(y-19)+' '+num(side*l)+' '+(y-25)+'Q'+num(side*l*1.15)+' '+(y+2)+' 0 '+y+'Z" fill="'+(i%2?"#648c62":"#779971")+'" stroke="#47734c" stroke-width=".7"/><path d="M0 '+y+'L'+num(side*l*.84)+' '+(y-21)+'" stroke="#b6cda1" stroke-width=".65"/>';}
  out+='<path d="M0 -105Q-9 -119 3 -125Q11 -117 0 -105Z" fill="#648c62"/>';
 }
 return out;
}
// Shape-aware folded-paper geometry. The front panels share a slightly overlapping
// central seam, meet the grip at y=332, and leave the crown open.
function wrapperGeometry(style,count){
 const profiles={original:[76,324,251,251,281,188],compact:[105,295,256,256,283,208],airy:[61,339,250,250,280,183],asymmetric:[87,329,261,242,283,195],round:[70,330,244,244,275,188],handtied:[101,311,250,264,285,199],crescent:[93,342,267,239,285,191],cascade:[88,321,255,273,290,197],minimalist:[132,268,266,266,286,219]};
 const p=profiles[style]||profiles.original;let [l,r,ly,ry,cy,by]=p;
 if(count===1&&style!=="cascade"){l=Math.max(l,122);r=Math.min(r,278);ly=Math.max(ly,258);ry=Math.max(ry,258);by=Math.max(by,207);}
 const leftRim="Q"+num((l+200)/2)+" "+(ly+8)+" 200 "+cy,rightRim="Q"+num((r+200)/2)+" "+(ry+8)+" 200 "+cy;
 const backD="M"+l+" "+ly+"L"+(l-15)+" "+by+"Q"+(l+50)+" "+(by-8)+" 200 "+(by+22)+"Q"+(r-50)+" "+(by-8)+" "+(r+15)+" "+by+"L"+r+" "+ry+"Q242 312 231 332L220 387H180L169 332Q158 312 "+l+" "+ly+"Z";
 const leftD="M"+l+" "+ly+leftRim+"L202 387H180L169 332Q"+(l+22)+" 306 "+l+" "+ly+"Z";
 const rightD="M"+r+" "+ry+rightRim+"L198 387H220L231 332Q"+(r-22)+" 306 "+r+" "+ry+"Z";
 // Everything below the paper mouth is hidden, even outside the paper silhouette.
 // Cascade permits a deliberately lowered right-hand opening for trailing stems.
 const clipD="M0 0H400V"+(style==="cascade"?332:ry)+"L"+r+" "+ry+rightRim+"Q"+num((l+200)/2)+" "+(ly+8)+" "+l+" "+ly+"L0 "+ly+"Z";
 const rimD="M"+l+" "+ly+leftRim+"M"+r+" "+ry+rightRim;
 return {backD,leftD,rightD,clipD,rimD};
}
function bouquetSvg(s,title,{workbench=false,previewWrap=false}={}){
 const n=s.bouquet.length,wrapped=n>0&&(s.wrapped||(workbench&&previewWrap));let plants="",extra="",heads="";const a=normalizeAccessories(s.accessories),ornaments=n?accessoryFillers(s,a):"";
 const paper=wraps[s.wrap]||wraps.ivory,ribbon=ribbons[s.ribbon]||ribbons.rose;
 const newPatterns={dots:'<pattern id="paperPattern" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r="1.8" fill="#fffaf1" opacity=".72"/></pattern>',gingham:'<pattern id="paperPattern" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 0H10V20H0Z M0 0H20V10H0Z" fill="#fffaf1" opacity=".26"/><rect width="10" height="10" fill="#fffaf1" opacity=".24"/></pattern>',lace:'<pattern id="paperPattern" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M0 11Q5 0 11 11T22 11M11 0Q0 5 11 11T11 22" fill="none" stroke="#fffaf1" stroke-width="1.1" opacity=".7"/><circle cx="11" cy="11" r="2" fill="#fffaf1" opacity=".62"/></pattern>',speckle:'<pattern id="paperPattern" width="24" height="26" patternUnits="userSpaceOnUse"><path d="M3 5l3 1M15 12l-2 3M8 21l4 -1M21 3l-1 3M20 23l2 1" stroke="#75624e" stroke-width=".75" stroke-linecap="round" opacity=".28"/></pattern>'};
 const pattern=s.paperStyle==="botanical"?'<pattern id="paperPattern" width="23" height="28" patternUnits="userSpaceOnUse"><path d="M5 26Q14 15 17 2M10 19Q2 17 3 10Q11 10 10 19M14 11Q21 11 21 5Q14 4 14 11" fill="none" stroke="#756a55" stroke-width=".9" opacity=".27"/></pattern>':s.paperStyle==="stripe"?'<pattern id="paperPattern" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(23)"><path d="M0 0V13" stroke="#fffaf1" stroke-width="3" opacity=".5"/></pattern>':(own(newPatterns,s.paperStyle)?newPatterns[s.paperStyle]:"");
 const material=ribbonMaterials.includes(s.ribbonMaterial)?s.ribbonMaterial:"satin";
 const ribbonTexture=material==="organza"?'<pattern id="ribbonTexture" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M0 0H4M0 0V4" stroke="#fffaf1" stroke-width=".55" opacity=".65"/></pattern>':material==="lace"?'<pattern id="ribbonTexture" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 5Q2.5 0 5 5T10 5M5 0Q0 2.5 5 5T5 10" stroke="#fffaf1" stroke-width=".9" fill="none" opacity=".85"/><circle cx="5" cy="5" r=".8" fill="#fffaf1"/></pattern>':"";
 const geometry=wrapperGeometry(s.arrangement,n);
 const containment=wrapped?'<clipPath id="bouquetMouth" clipPathUnits="userSpaceOnUse"><path d="'+geometry.clipD+'"/></clipPath>':"";
 const defs='<defs><linearGradient id="paperShade" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fffaf0" stop-opacity=".55"/><stop offset=".48" stop-color="#fffaf0" stop-opacity=".06"/><stop offset="1" stop-color="#6e5c44" stop-opacity=".22"/></linearGradient><linearGradient id="ribbonShine" x2="0" y2="1"><stop stop-color="#fff8e8" stop-opacity=".45"/><stop offset="1" stop-color="#493c37" stop-opacity=".18"/></linearGradient>'+pattern+ribbonTexture+containment+'</defs>';
 const {backD,leftD,rightD}=geometry;
 const paperShape=(d,fill)=>'<path d="'+d+'" fill="'+fill+'" stroke="#ad9579" stroke-width="1.1" stroke-linejoin="round"/><path d="'+d+'" fill="url(#paperShade)"/>'+ (pattern?'<path d="'+d+'" fill="url(#paperPattern)"/>':"");
 if(s.greenery&&n){
  for(const item of foliageLayout(s)){const kind=item.kind,instance=workbench?' data-foliage-instance="'+item.id+'"':"";
   if(kind==="classic")extra+='<g'+instance+' transform="'+placementTransform(item)+'"><path d="M0 0Q-3 -56 0 -115" fill="none" stroke="#6f8967" stroke-width="2"/>'+leaf(0,-40,-1,18)+leaf(0,-65,1,21)+leaf(0,-85,-1,15)+'</g>';
   else extra+='<g data-foliage="'+kind+'"'+instance+' transform="'+placementTransform(item)+'">'+foliageMarkup(kind)+'</g>';
  }
 }
 for(const item of bouquetLayout(s.bouquet,s.placements,s.arrangement)){
  const plant=stemPlant(s,item.id),transform=placementTransform(item);
  if(wrapped){plants+='<g data-stem="'+item.id+'" transform="'+transform+'">'+flowerMarkup(plant,"stem")+'</g>';heads+='<g data-flower="'+item.id+'" transform="'+transform+'">'+flowerMarkup(plant,"head")+'</g>';}
  else plants+='<g data-flower="'+item.id+'" transform="'+transform+'">'+flowerMarkup(plant)+'</g>';
 }
 const back=wrapped?'<g class="wrap-back">'+paperShape(backD,paper)+'</g>':"";
 let front="",tie="";
 if(wrapped){
 const loops=s.ribbonStyle==="knot"?'M200 340Q177 325 174 337Q176 350 200 340Q223 325 226 337Q224 349 200 340':s.ribbonStyle==="double"?'M200 340Q139 294 140 326Q142 350 200 340Q260 294 260 326Q258 350 200 340M200 340Q159 310 156 337Q158 355 200 340Q242 310 244 337Q241 355 200 340':s.ribbonStyle==="slim"?'M200 340Q156 319 151 332Q151 343 200 340Q244 319 249 332Q249 343 200 340':s.ribbonStyle==="rosette"?'M200 340C173 348 156 334 170 324C153 307 179 301 187 318C183 294 209 294 207 317C224 299 247 311 230 325C249 340 228 350 200 340Z':"M200 340Q146 303 145 331Q148 356 200 340Q254 303 255 331Q252 356 200 340";
 const tails=s.ribbonStyle==="long"?'M198 342Q182 369 153 401L177 393L183 404Q201 377 204 344Q219 380 242 400L239 384L250 382Q221 356 205 342Z':s.ribbonStyle==="slim"?'M198 341Q187 362 179 395L185 390Q193 362 201 343L216 393L222 388Q209 354 204 341Z':s.ribbonStyle==="rosette"?'M195 342L182 361L192 357L200 346L210 362L220 358L205 342Z':'M198 342L177 371L191 364L202 345L216 373L222 362L205 342Z';
 const overlay=material==="satin"?'<path d="'+loops+'" fill="url(#ribbonShine)"/>':ribbonTexture?'<path d="'+loops+'" fill="url(#ribbonTexture)"/><path d="'+tails+'" fill="url(#ribbonTexture)"/>':"";
 front='<g class="wrap-left">'+paperShape(leftD,paper)+'</g><g class="wrap-right">'+paperShape(rightD,paper)+'</g>';
 tie='<g class="wrap-tie"><path d="M169 331Q200 342 231 331L227 345Q200 355 173 345Z" fill="'+ribbon+'"/><path d="'+tails+'" fill="'+ribbon+'" stroke="#79565a" stroke-width=".7"/><path d="'+loops+'" fill="'+ribbon+'" stroke="#79565a" stroke-width="1"/>'+overlay+'<ellipse cx="201" cy="341" rx="8" ry="6" fill="'+ribbon+'" stroke="#79565a" stroke-width=".7"/></g>';
 }else if(n){front='<path d="M185 330Q200 336 215 330M185 334Q200 340 215 334" stroke="#af946b" stroke-width="2.8" fill="none"/>';}
 else front='<path d="M133 237Q200 260 267 237L219 376Q200 385 181 376Z" fill="#ede0cb" stroke="#c3b199" stroke-dasharray="5 4"/><path d="M177 338Q200 345 223 338" stroke="#bfa184" stroke-width="5" fill="none"/>';
 const composition=wrapped?back+'<g class="bouquet-interior" clip-path="url(#bouquetMouth)"><g class="bouquet-foliage">'+extra+ornaments+'</g><g class="bouquet-stems">'+plants+'</g></g>'+front+accessoryTrim(a,geometry)+'<g class="bouquet-heads">'+heads+'</g>'+tie+accessoryFinishes(a):extra+ornaments+plants+front;
 if(workbench)return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 440" width="400" height="440" role="img" aria-label="'+escape(title)+'">'+defs+(n?composition:"")+'</svg>';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 440" width="400" height="440" role="img" aria-label="'+escape(title)+'">'+defs+'<rect width="400" height="440" rx="12" fill="#fffaf0"/><path d="M24 406V137a176 112 0 0 1 352 0v269Z" fill="none" stroke="#c5a371" stroke-width="1.2"/><path d="M32 398V137a168 104 0 0 1 336 0v261Z" fill="none" stroke="#e2d3b6" stroke-width=".75"/>'+composition+'<text x="200" y="420" text-anchor="middle" font-family="Georgia,serif" font-size="13" fill="#54705a">'+escape(title)+'</text></svg>';
}
root.GardenModel={accessoryChoices,ACCESSORY_CARD_MAX,ACCESSORY_TAG_MAX,freshAccessories,normalizeAccessories,setAccessories,cleanAccessoryText,MAX_COLLECTION,MAX_BOUQUET_NAME,cleanBouquetName,collectionState,saveCollection,renameCollection,duplicateCollection,removeCollection,canRestoreCollection,restoreCollection,species,originalSpecies,extendedSpecies,colorOptions,palette,setPlantColor,setStemColor,MAX_STEMS,stemSpecies,stemPlant,stemCount,nextStem,wraps,ribbons,foliageKinds,foliageLimits,setFoliage,foliageLayout,setFoliagePlacement,clearFoliagePlacement,foliageHead,foliagePlacementFromHead,arrangementStyles,setArrangement,placementLimits,wrapperGeometry,ribbonMaterials,fresh,normalize,plant,water,add,remove,move,seedFor,flowerMarkup,potSvg,bouquetSvg,paperStyles,ribbonStyles,setWrapped,bouquetLayout,setPlacement,clearPlacement,autoArrange,bouquetSnapshot,restoreBouquet,placementTransform,flowerHead,placementFromHead};
})(typeof window!=="undefined"?window:globalThis);
