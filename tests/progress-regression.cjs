// Exit/reload, reward boundaries and touch-event regressions with isolated runtimes.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const createRuntime=require('./helpers/runtime.cjs');
const results=[];
async function test(name,run){await run();results.push(name);console.log('PASS '+name);}
const games=[
    ['mines','flags',1],['2048','score',123],['sokoban','moves',123],['sudoku','mistakes',3],
    ['spider','moves',123],['gomoku','moves',123],['puzzle15','moves',123],['tetris','score',123],
    ['go','captured',[2,1]],['waterSort','moves',123],['farm','coins',123],['cake','score',123],
    ['starPop','score',123],['linkMatch','score',123],['shikaku','seconds',123],
    ['chess','difficulty','easy'],['xiangqi','difficulty','easy'],['uno','message','存档检查'],
    ['doudizhu','message','存档检查'],['match3','score',123],
    ['snake','speed',2],['pairs','moves',12],
    ['bricks','moves',8],
    ['fishing','casts',9],
    ['pool','shots',6],
    ['flight','rolls',7],
    ['reversi','moves',5],
    ['halma','moves',9],
    ['kitty','bond',17],
];
async function open(id){const r=createRuntime();await r.api.openCenter();await r.api.openGame(id);return r;}
const plain=value=>JSON.parse(JSON.stringify(value));
(async()=>{
await test('Snake may enter the vacating tail, but cannot cross its body or wrap a row',async()=>{
    const r=await open('snake'),{snakeStep}=r.api;
    const g=r.api.state.snake;
    g.body=[17,18,34,33];g.fruit=7;
    snakeStep(g,1);
    assert.deepEqual(plain(g.body),[33,17,18,34]);
    assert.equal(g.over,false);
    g.body=[17,18,34,33,32];
    snakeStep(g,1);
    assert.equal(g.over,true);
    g.over=false;g.body=[15,14,13,12];
    snakeStep(g,0);
    assert.equal(g.over,true);
    assert.equal(g.body[0],15);
    r.api.closeCenter();
});
await test('Snake awards pear at ten apples and terminates on the final free cell',async()=>{
    const r=await open('snake'),{snakeStep,farmIsUnlocked}=r.api;
    const g=r.api.state.snake;
    g.body=Array.from({length:12},(_,i)=>11-i);g.fruit=12;
    snakeStep(g,0);
    assert.equal(farmIsUnlocked('pear'),false);
    assert(!g.body.includes(g.fruit));
    g.fruit=13;
    snakeStep(g,0);
    assert.equal(farmIsUnlocked('pear'),true);
    assert.equal(g.over,false);
    g.body=Array.from({length:255},(_,i)=>{
        const n=254-i, row=Math.floor(n/16);
        return 16*row+(row%2?15-n%16:n%16);
    });
    g.fruit=240;
    snakeStep(g,2);
    assert.equal(g.body.length,256);
    assert.equal(g.fruit,null);
    assert.equal(g.over,true);
    r.api.closeCenter();
});
for(const [id,field,value] of games)await test(`${id}: closing then loading in a fresh runtime restores progress`,async()=>{
    const r=await open(id),key=id==='2048'?'game2048':id;
    r.api.state[key][field]=value;
    r.api.closeCenter();
    const restored=createRuntime();for(const [k,v] of r.storage)restored.storage.set(k,v);
    await restored.api.openCenter();await restored.api.openGame(id);
    assert.deepEqual(plain(restored.api.state[key][field]),value);
    restored.api.closeCenter();
});
for(const id of ['sokoban','gomoku','spider','cake'])await test(`${id}: home, switching and background persistence write the current game`,async()=>{
    for(const exit of ['home','switch','background']){
        const r=await open(id),field=id==='cake'?'score':'moves';r.api.state[id][field]=456;
        if(exit==='home')r.api.renderHome();
        if(exit==='switch')await r.api.openGame('2048');
        if(exit==='background')r.api.persistCurrentGame();
        const loader={sokoban:'loadSokoban',gomoku:'loadGomoku',spider:'loadSpider',cake:'loadCakeProgress'}[id];
        assert.equal(r.api[loader]()?.[field],456,exit);
        r.api.closeCenter();
    }
});
await test('Long press updates cells in place and suppresses contextmenu and release click',async()=>{
    const r=await open('mines'),{api,timers,find,Element,documentEvents}=r;
    const body=r.nodes.get('st-mini-game-center');const board=find(body,'mine-board')[0];
    const cells=[...board.children],target=cells[0];
    const event={target,pointerType:'touch',pointerId:1,isPrimary:true,clientX:30,clientY:30};
    board.dispatch('pointerdown',event);[...timers.values()].at(-1)();
    board.dispatch('contextmenu',event);
    for(const fn of documentEvents.get('pointerup'))fn({...event,preventDefault(){},stopPropagation(){}});
    board.dispatch('click',event);
    assert.equal(api.state.mines.flags,1);assert(api.state.mines.cells[0].flag);assert(!api.state.mines.cells[0].open);
    assert(cells.every((cell,i)=>cell===board.children[i]));
    // The next real tap clears suppression even if the browser omitted a click.
    board.dispatch('pointerdown',{...event,pointerId:2});
    for(const fn of documentEvents.get('pointerup'))fn({...event,pointerId:2});
    api.state.mines.mode='flag';board.dispatch('click',event);
    assert.equal(api.state.mines.flags,0);api.closeCenter();
});
await test('Movement, cancellation, leaving, reset and exit cancel a pending long press',async()=>{
    for(const action of ['pointermove','pointercancel','pointerleave','reset','exit']){
        const r=await open('mines'),board=r.find(r.nodes.get('st-mini-game-center'),'mine-board')[0];
        const event={target:board.children[0],pointerType:'touch',pointerId:1,isPrimary:true,clientX:10,clientY:10};
        board.dispatch('pointerdown',event);const callback=[...r.timers.values()].at(-1);
        if(action==='exit')r.api.closeCenter();
        else if(action==='reset')r.all(r.nodes.get('st-mini-game-center')).find(e=>e.innerHTML.includes('重新开始')).click();
        else if(action==='pointercancel')for(const fn of r.documentEvents.get(action))fn(event);
        else board.dispatch(action,{...event,clientX:50,clientY:50});
        callback();assert.equal(r.api.state.mines.flags,0,action);
        r.api.closeCenter();
    }
});
await test('Tetris only unlocks at 10 cleared lines, continues and does not award twice',()=>{
    const {api,context}=createRuntime();const notes=[];context.window.toastr={info:text=>notes.push(text)};
    const g=api.tetrisNew();api.state.tetris=g;g.lines=8;
    function line(){g.board=Array.from({length:20},()=>Array(10).fill(0));g.board[19]=Array(10).fill('I');g.board[19][0]=0;g.current={type:'I',x:0,y:16,rot:1};api.tetrisLock(g);}
    line();assert.equal(g.lines,9);assert(!api.farmIsUnlocked('grape'));
    line();assert.equal(g.lines,10);assert(api.farmIsUnlocked('grape'));assert(g.won);assert(!g.over);
    line();assert.equal(notes.filter(s=>s.includes('葡萄')).length,1);
});
await test('Existing 10-line Tetris progress unlocks grapes when reopened',async()=>{
    const r=createRuntime(),g=r.api.tetrisNew();g.lines=10;r.storage.set('silly-game:tetris:v1',JSON.stringify(g));
    await r.api.openCenter();await r.api.openGame('tetris');assert(r.api.farmIsUnlocked('grape'));r.api.closeCenter();
});
await test('Go requires two consecutive passes and black winning; undo clears the terminal result',()=>{
    const {api,storage}=createRuntime(),g=api.newGo(9,'pvp');g.board[0]=1;
    api.goPass(g);assert(!api.farmIsUnlocked('tea'));assert(!g.over);
    api.goPass(g);assert(api.farmIsUnlocked('tea'));assert.equal(g.winner,1);
    api.goUndo(g);assert(!g.over);assert.equal(g.winner,0);assert.equal(g.passes,1);
    storage.delete('silly-game-wins-v1');const white=api.newGo(9,'pvp');white.board[0]=2;
    api.goPass(white);api.goPass(white);assert.equal(white.winner,2);assert(!api.farmIsUnlocked('tea'));
    const interrupted=api.newGo(9,'pvp');api.goPass(interrupted);assert(api.goMove(interrupted,0,2));api.goPass(interrupted);assert(!interrupted.over);
});
await test('Doudizhu awards only the winning team, including a farmer teammate finishing first',()=>{
    const {api,storage}=createRuntime();
    for(const landlord of [0,1,2])for(const p of [0,1,2]){
        storage.delete('silly-game-wins-v1');const g=api.ddzDeal();g.landlord=landlord;g.phase='play';g.current=p;g.hands[p]=[g.hands[p][0]];
        assert(api.ddzApplyMove(g,p,{indices:[0]}));assert(g.over);
        assert.equal(api.farmIsUnlocked('lotus'),(landlord===0)===(landlord===p));
    }
});
await test('Chess only awards the player checkmate, never the AI checkmate',()=>{
    const {api,storage}=createRuntime();
    for(const turn of [1,2]){
        storage.delete('silly-game-wins-v1');const g=api.chessNew();g.turn=turn;g.board=Array.from({length:8},()=>Array(8).fill(''));
        const black=turn===2;g.board[0][0]=black?'K':'k';g.board[2][2]=black?'k':'K';g.board[2][1]=black?'q':'Q';
        api.chessApplyMove(g,{fromX:1,fromY:2,toX:1,toY:1});assert.equal(g.winner,turn);assert.equal(api.farmIsUnlocked('apricot'),turn===1);
    }
});
await test('Spider restores all 104 cards and undo history; malformed saves are rejected',async()=>{
    const r=await open('spider');r.find(r.nodes.get('st-mini-game-center'),'spider-stock')[0].click();
    const g=r.api.loadSpider();assert.equal(r.api.spiderAudit(g).total,104);assert.equal(g.stock.length,40);assert.equal(g.history.length,1);
    for(const [key,load]of [['silly-game:sokoban:v1','loadSokoban'],['silly-game:gomoku:v1','loadGomoku'],['silly-game:spider:v1','loadSpider'],['silly-game:cake:progress:v1','loadCakeProgress']]){
        r.storage.set(key,'{bad');assert.equal(r.api[load](),null);
        r.storage.set(key,'{}');assert.equal(r.api[load](),null);
    }
    r.api.closeCenter();
});
await test('Cake saves layer geometry without DOM/animation handles and keeps old high scores',async()=>{
    const r=await open('cake');r.api.closeCenter();const g=JSON.parse(r.storage.get('silly-game:cake:progress:v1'));
    assert(g.layers.length);assert(g.current);assert(!JSON.stringify(g).includes('node'));assert(!('raf' in g));
    r.storage.set('silly-game:cake:v1',JSON.stringify({best:88,bestScore:900}));assert.equal(r.api.cakeLoad().best,88);
});
await test('Saved AI thinking flags do not lock resumed chess or xiangqi',()=>{
    const {api,storage}=createRuntime();const chess=api.chessNew();chess.aiThinking=true;storage.set('silly-game:chess:v1',JSON.stringify(chess));
    assert.equal(api.chessLoad().aiThinking,false);
    storage.set('silly-game:xiangqi:v1',JSON.stringify({board:Array.from({length:10},()=>Array(9).fill('')),turn:2,aiThinking:true}));
    assert.equal(api.xqLoad().aiThinking,false);
});
await test('Late companion responses after exit cannot alter any of the four board positions',async()=>{
    for(const id of ['gomoku','chess','xiangqi','go']){
        const r=await open(id);r.api.closeCenter();const g=r.api.state[id];g.mode='role';g.aiThinking=false;
        if(id==='gomoku')g.current=2;else g.turn=2;
        const key={gomoku:'silly-game:gomoku:v1',chess:'silly-game:chess:v1',xiangqi:'silly-game:xiangqi:v1',go:'silly-game:go:v2'}[id];
        r.storage.set(key,JSON.stringify(g));r.api.state[id]=null;let resolve;
        r.api.stubBoardRequest(()=>new Promise(done=>{resolve=done;}));
        await r.api.openCenter();await r.api.openGame(id);
        const callback=[...r.timers.values()].at(-1),promise=callback();assert(resolve,id+' should resume AI turn');
        r.api.closeCenter();const before=JSON.stringify(r.api.state[id]),saved=r.storage.get(key);
        resolve({move:{index:-1,fromX:0,fromY:0,toX:0,toY:1},speech:'late'});await promise;
        assert.equal(JSON.stringify(r.api.state[id]),before,id);assert.equal(r.storage.get(key),saved,id);
    }
});
const dir=path.join(__dirname,'../artifacts');fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'progress-test-results.json'),JSON.stringify({passed:results.length,tests:results,scope:'Isolated Node VM + DOM stubs; no real browser or device visual verification'},null,2));
console.log(`TOTAL ${results.length} PROGRESS CHECKS PASSED`);
})().catch(error=>{console.error(error);process.exitCode=1;});
