// A two-player race around a 28-stop loop. Progress is relative to each runway.
function newFlight() {
    return { planes: [-1,-1,-1,-1], side: 0, die: 0, last: 0, rolls: 0, over: false, log: '蓝队先飞' };
}
function flightPos(i, n) {
    return (n + (i >= 2 ? 14 : 0)) % 28;
}
function flightOptions(g) {
    return g.planes.flatMap((n, i) => {
        if (!g.die || Math.floor(i / 2) !== g.side || n === 28 || (n < 0 && g.die % 2)) return [];
        let to = n < 0 ? 0 : n + g.die;
        if (to > 28) to = 56 - to;
        const boost = [5, 12, 19, 26].includes(flightPos(i, to));
        if (boost) to += 2;
        const hit = g.planes.flatMap((p, j) => p >= 0 && p < 28 && to < 28 &&
            Math.floor(j / 2) !== g.side && flightPos(i, to) === flightPos(j, p) ? [j] : []);
        return [{ i, to, boost, hit }];
    });
}
function flightAdvance(g, move) {
    const name = g.side ? '红' : '蓝';
    g.log = name + '队掷出 ' + g.die + '，未能起飞';
    if (move) {
        const { i, to, boost, hit } = move;
        g.log = name + (i % 2 + 1) + ' 号' + (g.planes[i] < 0 ? '起飞' : '飞了 ' + g.die + ' 格') +
            (boost ? '，顺风再飞 2 格' : '') + (hit.length ? '，撞回对手' : '') + (to === 28 ? '，抵达！' : '');
        g.planes[i] = to;
        hit.forEach((j) => g.planes[j] = -1);
        g.over = g.planes.slice(g.side * 2, g.side * 2 + 2).every((n) => n === 28);
    }
    if (!g.over && g.die !== 6) g.side = 1 - g.side;
    g.last = g.die;
    g.die = 0;
}
function flightArt(g) {
    const colors = ['#367bde', '#db5269'];
    let art = '<rect width="320" height="320" fill="#dff4ff" rx="19"/>';
    for (const [x,y] of [[91,87],[202,213],[127,246]]) {
        art += bead(x,y,13,'white') + bead(x+17,y-6,18,'white') + bead(x+31,y,13,'white');
    }
    function label(x, y, s, size, fill = '#473966') {
        return '<text text-anchor="middle" font-size="' + size + '" font-weight="bold" x="' + x +
            '" y="' + y + '" fill="' + fill + '">' + s + '</text>';
    }
    for (let k = 0; k < 28; k++) {
        const t = k % 7, edge = Math.floor(k / 7);
        const x = 24 + [t,7,7-t,0][edge] * 39, y = 24 + [0,t,7,7-t][edge] * 39;
        const boost = [5,12,19,26].includes(k);
        art += bead(x, y, 17, k % 14 === 0 ? colors[k / 14] : boost ? '#ffda78' : 'white', '#aecee5', 1.5);
        art += label(x, y+5, boost ? '+2' : k % 14 === 0 ? '起' : ['→','↓','←','↑'][edge], 14, k%14 ? '#668ba9' : 'white');
        const here = g.planes.flatMap((p,i) => p >= 0 && p < 28 && flightPos(i,p) === k ? [i] : []);
        here.forEach((i,j) => {
            const px = x + (here.length > 1 ? (j ? 8 : -8) : 0);
            art += bead(px, y, here.length > 1 ? 10 : 15, colors[i >> 1], '#fff', 2);
            art += label(px, y+5, i % 2 + 1, 15, 'white');
        });
    }
    for (let i = 0; i < 4; i++) {
        const x = 108 + i % 2 * 104, y = i < 2 ? 83 : 236, n = g.planes[i];
        art += '<g transform="translate(' + x + ' ' + y + ')">' +
            brush('M0 -22Q4 -23 4 -8L21 3V8L4 4L3 13L10 18V21L0 19L-10 21V18L-3 13L-4 4L-21 8V3L-4 -8Q-4 -23 0 -22',
                colors[i >> 1], '#fff', 2) + '</g>';
        art += label(x, y+35, (i % 2 + 1) + '号 · ' + (n < 0 ? '待飞' : n === 28 ? '到达' : n + '/28'), 12);
    }
    art += '<rect x="133" y="133" width="54" height="54" rx="13" fill="white" stroke="#7895bc" stroke-width="2"/>';
    const die = g.die || g.last;
    if (!die) art += label(160,168,'?',23);
    else for (const i of [[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][die])
        art += bead(146 + i % 3 * 14, 146 + Math.floor(i / 3) * 14, 4.6, '#564787');
    return sprite(art, 'sg-air', 320, 320);
}
function renderFlight(body) {
    const ui = pocketGame(body, 'flight', newFlight,
        (s) => Array.isArray(s.planes) && s.planes.length === 4 &&
            s.planes.every((n) => Number.isInteger(n) && n >= -1 && n <= 28) &&
            [s.die,s.last].every((d) => Number.isInteger(d) && d >= 0 && d <= 6) && [0,1].includes(s.side),
        '双机赛。掷双数起飞，6 点再掷。顺时针飞，黄色格前进 2 格，落到对方所在格可撞回。飞满 28 格抵达，多出的点数倒退。两架先到获胜。');
    const { g, field, note, score } = ui;
    function roll() {
        g.die = 1 + Math.floor(Math.random() * 6);
        g.rolls++;
        const options = flightOptions(g);
        if (!options.length) flightAdvance(g, null);
        draw();
    }
    const dice = ui.button('掷骰子', roll, true);
    const pilots = [0,1].map((i) => ui.button(i + 1 + ' 号', () => {
        const move = flightOptions(g).find((m) => m.i === i);
        if (move && !g.over) { flightAdvance(g, move); draw(); }
    }));
    function draw() {
        field.innerHTML = flightArt(g);
        score.textContent = g.over ? (g.side ? '红队先抵达' : '蓝队胜利！') :
            g.side ? '红队 · 电脑回合' : g.die ? '掷到 ' + g.die + ' 点，选择飞机' : '蓝队 · 轮到你掷骰子';
        note.textContent = g.log;
        const options = flightOptions(g);
        dice.disabled = !!(g.over || g.side || g.die);
        pilots.forEach((b,i) => b.disabled = g.over || !options.some((m) => m.i === i));
        ui.save();
        if (g.over && !g.side) recordGameWin('flight');
        if (!g.over && g.side) ui.later(() => {
            if (!g.die) return roll();
            const value = (m) => m.hit.length * 40 + (m.to === 28 ? 100 : 0) +
                (g.planes[m.i] < 0 ? 9 : m.to - g.planes[m.i]);
            flightAdvance(g, options.sort((a,b) => value(b) - value(a))[0]);
            draw();
        }, 540);
    }
    ui.restart(draw);
    draw();
}
