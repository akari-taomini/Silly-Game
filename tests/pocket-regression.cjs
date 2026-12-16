// Pure rule tests use the same extension bundle that SillyTavern loads.
const assert = require('node:assert/strict');
const runtime = require('./helpers/runtime.cjs');
const { api } = runtime();
let total = 0;
function check(name, fn) {
    fn();
    total++;
    console.log('PASS ' + name);
}
check('A full reversi game has legal flips, passes or a double pass', () => {
    const g = api.newReversi();
    assert.deepEqual(Array.from(api.reversiOptions(g.board,1), (m) => m.at), [19,26,37,44]);
    while (!g.over) {
        const moves = api.reversiOptions(g.board,g.side);
        const move = moves[0];
        assert.ok(move && move.flips.length);
        assert.ok(move.flips.every((i) => g.board[i] === -g.side));
        api.reversiMove(g,move);
        assert.equal(g.board.filter(Boolean).length, 4 + g.moves);
        assert.ok(g.moves <= 60);
    }
    for (const side of [1,-1]) assert.equal(api.reversiOptions(g.board,side).length,0);
});
check('Halma uses a symmetric star and supports chained jumps over either color', () => {
    const g = api.newHalma();
    assert.equal(g.board.length,73);
    const center = api.HALMA_POINTS.findIndex(({q,r}) => q === 0 && r === 0);
    const at = (q) => api.HALMA_POINTS.findIndex((p) => p.q === q && !p.r);
    g.board.fill(0);
    g.board[at(-2)] = g.board[at(-1)] = 1;
    g.board[at(1)] = -1;
    const moves = api.halmaTargets(g.board,at(-2));
    assert.ok(moves.includes(center) && moves.includes(at(2)));
    assert.ok(!moves.includes(at(-2)) && !moves.includes(at(3)));
    g.board[at(-1)] = 0;
    assert.ok(!api.halmaTargets(g.board,at(-2)).includes(at(2)));
});
check('Flight launch, turns, wind, collision, overshoot and exact arrival', () => {
    const g = api.newFlight();
    g.die = 3;
    assert.equal(api.flightOptions(g).length,0);
    api.flightAdvance(g,null);
    assert.equal(g.side,1);
    g.die = 6;
    api.flightAdvance(g,api.flightOptions(g)[0]);
    assert.equal(g.side,1);
    assert.equal(g.planes[2],0);
    Object.assign(g,{ side: 0, planes: [2,28,21,-1], die: 3 });
    api.flightAdvance(g,api.flightOptions(g)[0]);
    assert.equal(g.planes[0],7);
    assert.equal(g.planes[2],-1);
    Object.assign(g,{ side: 0, planes: [27,28,-1,-1], die: 2 });
    api.flightAdvance(g,api.flightOptions(g)[0]);
    assert.equal(g.planes[0],27);
    assert.equal(g.over,false);
    Object.assign(g,{ side: 0, die: 1 });
    api.flightAdvance(g,api.flightOptions(g)[0]);
    assert.equal(g.over,true);
});
check('Bricks reflect, break only one block, and end on the third miss', () => {
    const g = api.newBricks();
    Object.assign(g,{ x: 26, y: 45, vx: 0, vy: -200 });
    api.brickStep(g,1/120);
    assert.equal(g.blocks.filter(Boolean).length,41);
    assert.ok(g.vy > 0);
    for (let i = 1; i <= 3; i++) {
        g.y = 347; g.vy = 200;
        assert.equal(api.brickStep(g,1/120),false);
        assert.equal(g.lives,3-i);
        assert.equal(g.over,i === 3);
    }
});
check('Pool collision transfers momentum, tables settle, scratch respots safely', () => {
    const g = api.newPool(), cue = g.balls[0];
    cue.vy = -500;
    for (let i = 0; i < 42; i++) api.poolStep(g,1/120);
    assert.ok(g.balls.slice(1).some((b) => b.vy || b.out));
    let steps = 0;
    while (api.poolStep(g,1/120)) assert.ok(++steps < 1500);
    Object.assign(cue,{ x: 25, y: 25, out: false });
    Object.assign(g.balls[1],{ x: 140, y: 299, out: false });
    assert.equal(api.poolStep(g,1/120),false);
    assert.equal(g.shots,1);
    assert.ok(g.foul && !cue.out && cue.x !== 140);
});
check('Fishing times out and three misses never add a fish', () => {
    const g = api.newFishing();
    api.fishingTap(g);
    api.fishingTick(g,4);
    assert.equal(g.phase,'bite');
    assert.equal(api.fishingTick(g,2.2),false);
    assert.equal(g.phase,'idle');
    api.fishingTap(g);
    api.fishingTick(g,4);
    api.fishingTap(g);
    for (let i = 0; i < 3; i++) api.fishingTap(g);
    assert.equal(g.phase,'idle');
    assert.equal(g.landed.filter(Boolean).length,0);
});
check('Kitty rests, eats and plays within stat bounds', () => {
    const g = api.newKitty();
    for (let i = 0; i < 8; i++) api.kittyAction(g,'play');
    assert.equal(g.bond,3);
    api.kittyAction(g,'nap');
    api.kittyAction(g,'feed');
    assert.equal(g.energy,100);
    assert.ok(g.food > 15);
    for (const key of ['food','mood','energy']) assert.ok(g[key] >= 0 && g[key] <= 100);
});
console.log(total + ' pocket game checks passed.');
