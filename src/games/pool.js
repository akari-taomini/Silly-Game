const POOL_HOLES = [[17,17],[263,17],[17,199],[263,199],[17,381],[263,381]];
const POOL_PALETTE = ['#fffcee','#ffcf46','#6d9cf7','#ff6b76','#af93ef','#f7974c','#65e3a2'];
function newPool() {
    const balls = [[140,299],[140,134],[130,116],[150,116],[120,98],[140,98],[160,98]]
        .map(([x,y]) => ({ x, y, vx: 0, vy: 0, out: false }));
    return { balls, angle: -Math.PI/2, power: 72, shots: 0, moving: false, over: false, foul: false };
}
function poolStep(g, dt) {
    for (const b of g.balls) {
        if (b.out) continue;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (POOL_HOLES.some(([x,y]) => Math.hypot(b.x-x, b.y-y) <= 15)) {
            b.out = true;
            b.vx = b.vy = 0;
            continue;
        }
        for (const [axis, v, limit] of [['x','vx',255],['y','vy',373]]) {
            if (b[axis] < 25 || b[axis] > limit) {
                if ((b[axis] < 25) === (b[v] < 0)) b[v] *= -0.89;
                b[axis] = pocketClamp(b[axis], 25, limit);
            }
        }
        const speed = Math.hypot(b.vx,b.vy);
        const k = speed ? Math.max(0, 1 - (78 / speed + 0.22) * dt) : 0;
        b.vx *= k;
        b.vy *= k;
    }
    for (let i = 0; i < g.balls.length; i++) for (let j = i + 1; j < g.balls.length; j++) {
        const a = g.balls[i], b = g.balls[j];
        if (a.out || b.out) continue;
        const d = Math.hypot(b.x-a.x,b.y-a.y);
        if (d >= 18) continue;
        const nx = d ? (b.x-a.x)/d : 1, ny = d ? (b.y-a.y)/d : 0;
        const push = (18-d)/2;
        a.x -= nx*push; a.y -= ny*push;
        b.x += nx*push; b.y += ny*push;
        const approach = (a.vx-b.vx)*nx + (a.vy-b.vy)*ny;
        if (approach <= 0) continue;
        const impulse = 0.98 * approach;
        a.vx -= impulse*nx; a.vy -= impulse*ny;
        b.vx += impulse*nx; b.vy += impulse*ny;
    }
    if (g.balls.some((b) => b.vx || b.vy)) return true;
    g.moving = false;
    const cue = g.balls[0];
    if (cue.out) {
        g.foul = true;
        g.shots++;
        for (let x = 140; x <= 260; x += 20) {
            const spots = [x,280-x].filter((n) => n >= 25 && n <= 255);
            const spot = spots.find((n) => !g.balls.some((b) => !b.out && Math.hypot(b.x-n,b.y-299) < 18));
            if (spot !== undefined) {
                Object.assign(cue, { x: spot, y: 299, out: false });
                break;
            }
        }
    }
    g.over = g.balls.slice(1).every((b) => b.out);
    return false;
}
function renderPool(body) {
    const ui = pocketGame(body, 'pool', newPool,
        (s) => Array.isArray(s.balls) && s.balls.length === 7 && [s.angle,s.power].every(Number.isFinite) &&
            s.balls.every((b) => b && [b.x,b.y,b.vx,b.vy].every(Number.isFinite)),
        '点击球桌瞄准，拖动可微调。调好力度再出杆，白球落袋加记一杆。打进六颗彩球即可过关。');
    const { g, score, note } = ui;
    const { canvas, ctx, circle, point } = pocketCanvas(ui, 280, 398, '六球台球，点击或拖动瞄准');
    const clock = pocketClock(ui, (dt) => poolStep(g, dt), draw);
    const power = el('input', { type: 'range', min: 15, max: 100, value: g.power, 'aria-label': '击球力度' });
    const strength = el('span', { text: '力度 ' + g.power });
    ui.actions.append(el('label', { class: 'sg-pool-power' }, [strength, power]));
    power.addEventListener('input', () => {
        g.power = Number(power.value);
        strength.textContent = '力度 ' + g.power;
        ui.save();
    });
    function aim(e) {
        if (g.over || g.moving) return;
        const b = g.balls[0], [x,y] = point(e);
        if (Math.hypot(y-b.y,x-b.x) < 2) return;
        g.angle = Math.atan2(y-b.y,x-b.x);
        draw();
    }
    canvas.addEventListener('pointerdown', (e) => {
        if (!e.isPrimary || e.button !== 0) return;
        canvas.setPointerCapture(e.pointerId);
        aim(e);
    });
    canvas.addEventListener('pointermove', (e) => { if (canvas.hasPointerCapture(e.pointerId)) aim(e); });
    canvas.addEventListener('pointerup', () => ui.save());
    const shoot = ui.button('出杆', () => {
        if (clock.active()) return clock.pause();
        if (!g.moving) {
            const cue = g.balls[0];
            cue.vx = Math.cos(g.angle) * g.power * 6;
            cue.vy = Math.sin(g.angle) * g.power * 6;
            g.moving = true;
            g.foul = false;
            g.shots++;
        }
        clock.start();
    }, true);
    function draw() {
        const count = g.balls.slice(1).filter((b) => b.out).length;
        const label = '进袋 ' + count + ' / 6　　杆数 ' + g.shots;
        if (score.textContent !== label) score.textContent = label;
        const msg = g.over ? '清台成功！' : g.moving ? clock.active() ? '滚动中…' : '已暂停' :
            g.foul ? '白球落袋，已复位并加记一杆' : '点球桌，虚线指向出杆方向';
        if (note.textContent !== msg) {
            note.textContent = msg;
            if (g.over) recordGameWin('pool');
            shoot.textContent = g.moving ? clock.active() ? '暂停' : '继续' : '出杆';
            power.disabled = g.moving || g.over;
            shoot.disabled = g.over;
        }
        ctx.fillStyle = '#814837';
        ctx.fillRect(0,0,280,398);
        ctx.fillStyle = '#13554f';
        ctx.fillRect(10,10,260,378);
        ctx.fillStyle = '#228975';
        ctx.fillRect(16,16,248,366);
        for (const [x,y] of POOL_HOLES) {
            circle(x,y,15,'#dda66d');
            circle(x,y,12,'#14222b');
        }
        for (let y = 60; y <= 340; y += 46) {
            circle(5,y,2,'#ffdea2');
            circle(275,y,2,'#ffdea2');
        }
        if (!g.moving && !g.over) {
            const cue = g.balls[0];
            for (let d = 14; d < 480; d += 6) {
                const x = cue.x + Math.cos(g.angle)*d, y = cue.y + Math.sin(g.angle)*d;
                if (x < 23 || y < 23 || x > 257 || y > 375) break;
                if (g.balls.some((b,i) => i && !b.out && Math.hypot(b.x-x,b.y-y) <= 18)) {
                    circle(x,y,9,'#ffffff66');
                    break;
                }
                circle(x,y,1.35,'#e6ffdc');
            }
        }
        g.balls.forEach((b,i) => {
            if (b.out) return;
            circle(b.x+1,b.y+2,9,'#133f3c99');
            circle(b.x,b.y,9,POOL_PALETTE[i]);
            circle(b.x-3,b.y-4,2,'#ffffffaa');
            if (i) {
                circle(b.x,b.y,5.2,'#fffdf6');
                ctx.fillStyle = '#122347';
                ctx.font = 'bold 8px sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(String(i), b.x, b.y+3);
            }
        });
    }
    ui.restart(() => {
        power.value = g.power;
        strength.textContent = '力度 ' + g.power;
        draw();
    }, clock.pause);
    draw();
}
