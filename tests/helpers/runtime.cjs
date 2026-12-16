// Dependency-free logic/DOM-stub regression checks. This is not browser visual QA.
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
module.exports = function createRuntime(sourceDir = path.join(__dirname, '../..')) {
let source = fs.readFileSync(path.join(sourceDir, 'index.js'), 'utf8');
const storage = new Map(), timers = new Map(), nodes = new Map();
let timerId = 0, opens = 0;
class Element {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase(); this.children = []; this.attrs = {}; this.dataset = {}; this.events = {};
    this.style = {setProperty(k,v){this[k]=v;}}; this.className = ''; this.textContent = ''; this.disabled = false; this.isConnected = true; this.clientWidth=320;this.clientHeight=420;this.scrollWidth=540;this.scrollHeight=540;this.scrollLeft=0;this.scrollTop=0;
    this.classList = {contains: c => this.className.split(' ').includes(c), add: c => {if(!this.classList.contains(c))this.className += ' '+c;},
      remove: c => {this.className=this.className.split(' ').filter(x=>x!==c).join(' ');},
      toggle: (c,on) => {on ??= !this.classList.contains(c); this.classList[on?'add':'remove'](c);}};
  }
  setAttribute(k,v){this.attrs[k]=String(v); if(k==='id')nodes.set(v,this); if(k==='hidden')this.hidden=true;}
  getAttribute(k){return this.attrs[k]??null;}
  removeAttribute(k){delete this.attrs[k];}
  append(...items){for(const item of items)if(item&&typeof item==='object')item.parentNode=this;this.children.push(...items);}
  prepend(...items){this.children.unshift(...items);}
  replaceChildren(...items){this.children=[];this.append(...items);}
  set innerHTML(v){this.children=[];this.html=v;if(v.includes('<em>'))this.children.push(new Element('em'));} get innerHTML(){return this.html||'';}
  addEventListener(k,fn){(this.events[k]??=[]).push(fn);}
  removeEventListener(k,fn){this.events[k]=(this.events[k]||[]).filter(f=>f!==fn);}
  contains(node){return all(this).includes(node);}
  closest(selector){if(selector.startsWith('.')?this.classList.contains(selector.slice(1)):this.tagName===selector.toUpperCase())return this;return this.parentNode?.closest(selector)||null;}
  scrollTo({left=0,top=0}){this.scrollLeft=left;this.scrollTop=top;}
  scrollBy({left=0,top=0}){this.scrollTo({left:(this.scrollLeft||0)+left,top:(this.scrollTop||0)+top});}
  getContext(){const ctx=new Proxy({},{get:()=>()=>ctx});return ctx;}
  dispatch(type, fields={}){const e={type,button:0,isPrimary:true,pointerId:1,detail:1,target:this,clientX:0,clientY:0,stopPropagation(){},preventDefault(){this.prevented=true;},...fields};for(const fn of this.events[type]||[])fn(e);return e;}
  click(){if(!this.disabled)this.dispatch('click',{detail:0});}
  getBoundingClientRect(){return {left:parseFloat(this.style.left)||0,top:parseFloat(this.style.top)||0,width:48,height:48};}
  setPointerCapture(id){this.capture=id;} hasPointerCapture(id){return this.capture===id;}
  releasePointerCapture(id){this.capture=null;this.dispatch('lostpointercapture',{pointerId:id});}
  querySelector(selector){return this.querySelectorAll(selector)[0]||null;}
  querySelectorAll(selector){return this.children.flatMap(all).filter(n=>selector.startsWith('.')?n.classList?.contains(selector.slice(1)):n.tagName===selector.toUpperCase());}
}
class Option extends Element {constructor(text,value){super('option');this.textContent=text;this.value=value;}}
const documentEvents=new Map();
const context = vm.createContext({console, Option, performance:{now:()=>0},HTMLInputElement:class{},HTMLTextAreaElement:class{},ResizeObserver:class{observe(){}disconnect(){}},getComputedStyle:()=>({getPropertyValue:()=>''}),cancelAnimationFrame(){}, structuredClone, localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},
  document:{currentScript:null,readyState:'loading',addEventListener:(k,fn)=>{const list=documentEvents.get(k)||[];list.push(fn);documentEvents.set(k,list);},removeEventListener:(k,fn)=>documentEvents.set(k,(documentEvents.get(k)||[]).filter(f=>f!==fn)),getElementById:k=>nodes.get(k)||null,querySelector:()=>null,querySelectorAll:()=>[],createElement:tag=>new Element(tag),body:new Element('body')},
  window:{innerWidth:390,innerHeight:844,devicePixelRatio:1,addEventListener(){},removeEventListener(){},matchMedia:()=>({addEventListener(){},removeEventListener(){}})},
  setTimeout:fn=>{timers.set(++timerId,fn);return timerId;},clearTimeout:id=>timers.delete(id),
  setInterval:fn=>{timers.set(++timerId,fn);return timerId;},clearInterval:id=>timers.delete(id),requestAnimationFrame:()=>0,
  countOpen:()=>opens++,URL,AbortController});
context.window.clearTimeout=context.clearTimeout;context.window.setInterval=context.setInterval;context.window.setTimeout=context.setTimeout;context.window.clearInterval=context.clearInterval;
source = source.replace(/\}\)\(\);\s*$/, `
const originalResolveCompanions = resolveCharacterCompanions;
const originalResolvePlayer = resolveCharacterCompanionForPlayer;
prepareCompanionHost = async () => {};
window.test = {state, openCenter: async () => {openCenter(); await Promise.resolve(); await Promise.resolve();}, closeCenter, openGame, renderHome, buildHeader, unoMakeDeck, unoNew, unoPlayable, unoApplyPlay, unoSave, unoLoad, unoCompanionTurn,
 renderMinesweeper, createMinesweeper, saveMines, loadMines, persistCurrentGame, cleanupGame,
 renderSokoban, newSokoban, sokoMove, saveSokoban, loadSokoban,
 newGomoku, renderGomoku, saveGomoku, loadGomoku, gomokuPlace,
 renderCake, saveCakeProgress, loadCakeProgress, cakeLoad,
 tetrisNew, tetrisLock, tetrisCheckWin, renderTetris,
 snakeStep,
 newReversi, reversiOptions, reversiMove, newHalma, HALMA_POINTS, halmaTargets, newFlight, flightOptions, flightAdvance,
 newBricks, brickStep, newPool, poolStep, newFishing, fishingTick, fishingTap, newKitty, kittyAction,
 newGo, renderGo, goPass, goMove, goUndo, goFinish,
 ddzDeal, ddzApplyMove, chessNew, chessApplyMove, farmIsUnlocked,
 saveSpider, loadSpider, spiderAudit, chessLoad, xqLoad,
 stubBoardRequest:fn=>{generateBoardCompanionMove=fn;getBoardCompanionSelection=()=>({settings:{connectionProfile:'test'},companion:{name:'Test'},companions:[{name:'Test'}]});},
 newSpiderGame, renderSpider, match3New, match3Load, match3Save, match3NormalizeTile, match3RemoveCells, renderMatch3,
 getCharacterCompanionSettings, saveCharacterCompanionSettings, saveIdentityProfile, getPlayerProfile, getCompanionDisplayName, resolveCharacterCompanions, getCompanionAvatarSource, createIdentityEditor, createBoardCompanionChat, unoPlayerName, ddzPlayerName,
 stubCompanionSelection:()=>{resolveCharacterCompanions=()=>[{name:'Saved role'}];resolveCharacterCompanionForPlayer=()=>null;},
 restoreCompanionSelection:()=>{resolveCharacterCompanions=originalResolveCompanions;resolveCharacterCompanionForPlayer=originalResolvePlayer;},
 renderUno, bindFloatingDrag, setRestorePosition, getStoredLauncherPosition, setLauncherPosition,
 stubOpen:()=>{openCenter=()=>countOpen();},
 stubCompanion:(generate)=>{resolveCharacterCompanionForPlayer=()=>({name:'Test'});getLiveCompanionSettings=()=>({});generateCharacterCompanionAction=generate;}};
})();`);
vm.runInContext(source,context);
const api=context.window.test;
function find(root,cls){return all(root).filter(n=>n.classList?.contains(cls));}
function all(n){return [n,...(n.children||[]).flatMap(all)];}
return {api,context,storage,timers,nodes,Element,find,all,documentEvents,getOpenCount:()=>opens};
};
