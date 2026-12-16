function newKitty() {
    return { name: '华莱士', bond: 0, food: 64, energy: 75, mood: 62, action: 'home',
        message: '听见开门声，她从窗台上跳了下来。', naps: 0, spot: 0 };
}
function kittyAction(g, action) {
    const refuse = (text) => { g.message = text; };
    if (action === 'play' && g.energy < 20) return refuse('她把爪子收进肚皮底下，想打个盹。');
    if (action === 'play' && g.food < 15) return refuse('她把空碗推到了你脚边。');
    if (action === 'feed' && g.food > 90) return refuse('已经吃饱啦。她在碗边比划了两下，想把金枪鱼埋起来。');
    if (action === 'nap' && g.action === 'nap') return refuse('嘘，她正做梦呢。');
    if (action === 'pet' && g.action === 'pet') return refuse('她把下巴搁在你手上，又往前蹭了蹭。');
    g.action = action;
    if (action === 'feed') {
        g.food += 38;
        g.mood += 6;
        g.message = '金枪鱼！一小块鱼肉粘在了她的鼻尖上。';
    } else if (action === 'play') {
        g.energy -= 20;
        g.food -= 15;
        g.mood += 23;
        g.message = '她抱住毛线球，后脚蹬得飞快。';
    } else if (action === 'pet') {
        g.mood += 12;
        g.message = '咕噜，咕噜。她眯着眼，把脑袋塞进你掌心。';
    } else {
        g.energy = 100;
        g.food -= 8;
        g.mood -= 8;
        g.naps++;
        g.message = '小肚皮一起一伏。等她醒了，又能满屋跑。';
    }
    for (const key of ['food','energy','mood']) g[key] = pocketClamp(g[key], 0, 100);
    g.bond++;
    if (g.bond === 5) g.message = '解锁了晚霞窗景。点「换窗景」看看吧。';
    if (g.bond === 10) g.message = '解锁了星夜窗景。今晚陪她看月亮吧。';
    if (g.bond === 12) recordGameWin('kitty');
}
// Shared portrait for the lobby and the animated head. Keep a white blaze
// between the two separate caramel patches on the whisker pads.
function kittyPortrait(action = 'home', icon = false) {
    const asleep = action === 'nap';
    const relaxed = action === 'pet' || action === 'feed';
    const eye = asleep ? '<path d="M14 0Q23 6 36 -3" fill="none" stroke-width="4"/>'
        : relaxed ? '<path d="M14 2Q24 -10 36 0" fill="none" stroke-width="4"/>'
        : `<path d="M13 1C14 -11 28 -15 36 -6C40 6 24 14 13 1Z" fill="#b5bc70" stroke-width="3"/>
           <path d="M12 0Q18 -12 30 -10L40 -12L35 -6Q21 -14 12 2" fill="#392e2a" stroke-width="1.5"/>
           <ellipse cx="24" cy="-1" rx="6.5" ry="9" fill="#30282a" stroke="none"/>
           <circle cx="21" cy="-5" r="2.9" fill="#fff" stroke="none"/>`;
    const side = `<path d="M32 -39L53 -60Q55 -43 48 -26Z" fill="#eeaa96" stroke-width="2"/>
        <path d="M8 -14Q9 -35 18 -43L26 -42Q15 -29 8 -14M23 -20Q26 -31 33 -36L31 -29Z" fill="#4c372b" stroke="none"/>
        <path d="M39 -8L54 -16M42 0L55 -4M42 7L53 6" fill="none" stroke-width="3.4"/>
        <path d="M13 1Q12 9 10 12" fill="none" stroke-width="2.4"/>
        ${eye}`;
    const head = 'M-56 -15C-60 -31 -67 -78 -54 -71Q-38 -64 -22 -44Q-1 -51 22 -44Q40 -63 54 -71C66 -77 61 -31 56 -16C76 26 32 43 0 43C-32 43 -76 27 -56 -15Z';
    return `<g stroke="#392d2a" stroke-width="${icon ? 5 : 3.5}" stroke-linejoin="round" stroke-linecap="round">
        <path d="${head}" fill="#dca75f"/>
        <g stroke="none">
            <path d="M-29 -24L-34 -31L-32 -33Q-11 -47 6 -46L15 -43L4 -26L-5 -15L-28 -22Z" fill="#a47148"/>
            <path d="M-59 2Q-43 11 -31 8Q-8 8 -3 -25L0 -19L3 -21Q6 10 30 9Q44 12 59 1C61 29 27 44 0 43C-30 43 -62 29 -59 2Z" fill="#fffdf5"/>
            <path d="M-24 -44Q-15 -35 -16 -22Q-25 -34 -34 -34ZM-14 -45L-6 -47L-7 -26L-11 -32ZM1 -47L9 -46L2 -28L0 -36Z" fill="#443530"/>
            <path d="M-31 10Q-18 13 -10 1L-6 12Q0 16 0 27Q-8 35 -24 28Q-36 22 -31 10Z" fill="#d89147"/>
            <path d="M8 3Q16 12 30 12Q34 25 17 30Q8 33 0 27L1 17L6 13Z" fill="#e4a45a"/>
            <path d="M-26 21Q-17 21 -3 18L0 26Q-15 36 -26 21M1 26L4 19Q13 22 25 21Q14 35 1 26Z" fill="#f2c489"/>
        </g>
        <g transform="scale(-1 1)">${side}</g>${side}
        <path d="${head}" fill="none"/>
        <path d="M-8 13Q-8 10 0 10Q9 10 8 13L1 20H-1Z" fill="#f18e85" stroke-width="1.8"/>
        <path d="M0 20V23Q-6 29 -12 25M0 23Q6 29 12 25" fill="none" stroke-width="2.2"/>
        ${icon ? '' : `<path d="M-19 16l-1 0m6 3h-1m-9 1h-1M18 16h1m-6 3h1m9 1h1" stroke="#98552e" stroke-width="2"/>
        <path d="M-22 17Q-44 11 -70 16M-25 21Q-47 19 -66 27M22 17Q44 11 70 16M25 21Q47 19 66 27" fill="none" stroke="#876b55" stroke-width="1.45"/>`}
    </g>`;
}

function kittyRoom(g) {
    const sky = ['#bce8ed','#ffb594','#53548e'][g.spot];
    const dark = g.spot === 2;
    const asleep = g.action === 'nap';
    return `<svg viewBox="0 0 340 292" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect width="340" height="292" fill="${dark ? '#aea0bc' : '#ffe3c6'}"/>
        <path d="M0 191H340V292H0Z" fill="#d99a76"/><path d="M0 223H340M0 261H340M74 192L40 292M270 192L302 292" stroke="#bf815f" stroke-width="2"/>
        <path d="M0 190H340" stroke="#fff2d4" stroke-width="12"/>
        <rect x="33" y="21" width="178" height="128" rx="10" fill="${sky}" stroke="#fff7e9" stroke-width="9"/>
        <circle cx="77" cy="62" r="21" fill="#fff2ac"/>
        ${dark ? '<circle cx="86" cy="54" r="19" fill="#53548e"/><path d="M51 46h8m-4-4v8m108 2h10m-5-5v10m-30 9h6m-3-3v6" stroke="#fff4cc" stroke-width="2"/>' :
            '<path d="M135 56q1-14 16-10q12-24 27 0q17-3 18 10Z" fill="#fff9ea"/>'}
        <path d="M38 113L64 90L92 112V144H38Z" fill="#ec907b"/><path d="M80 144V119Q136 75 206 108V144" fill="#7fb29c"/>
        <path d="M38 87H206M118 25V146M24 150H221" stroke="#fff8e9" stroke-width="7"/>
        <path d="M286 179Q238 167 243 129Q277 128 286 179Q276 119 308 107Q326 143 286 179Q300 142 332 150Q315 183 286 179" fill="#609a7e"/>
        <path d="M266 172h45l-6 35h-33Z" fill="#b96f64"/><rect x="262" y="169" width="53" height="9" rx="3" fill="#f7aa82"/>
        <rect x="250" y="32" width="55" height="58" rx="4" fill="#fff1d8" stroke="#ac735b" stroke-width="5"/>
        <g fill="#cf806d"><ellipse cx="278" cy="68" rx="12" ry="9"/><circle cx="264" cy="57" r="4"/><circle cx="274" cy="49" r="4"/><circle cx="284" cy="49" r="4"/><circle cx="293" cy="57" r="4"/></g>
        <ellipse cx="162" cy="242" rx="135" ry="32" fill="#a86664" opacity=".42"/>
        <ellipse cx="162" cy="234" rx="134" ry="31" fill="#e88c96" stroke="#9b5967" stroke-width="3"/>
        <ellipse cx="162" cy="227" rx="120" ry="23" fill="#ffc9b2"/>
        <g stroke="#42312e" stroke-width="3.5">
            <g class="sg-k-tail">
                <path d="M230 216C299 241 327 179 289 152Q271 141 267 157Q264 166 278 174C300 194 271 212 232 192Z" fill="#443b37"/>
                <path d="M295 166L285 174M301 180L290 184M298 197L287 193M286 212L279 202M266 218L264 207" stroke="#907454" stroke-width="6"/>
                <path d="M291 155Q270 139 267 157Q264 167 281 176Z" fill="#282428" stroke="none"/>
            </g>
            <path d="M87 210Q110 149 167 145C233 137 279 160 264 211Q253 236 170 231L109 222" fill="#fffdf5"/>
            <g stroke="none">
                <path d="M167 157Q172 150 178 152Q187 157 178 163Q170 166 167 157" fill="#b26837"/>
                <path d="M194 146Q219 147 230 153Q227 169 212 172L197 169Q188 163 194 146Z" fill="#4b423b"/>
                <path d="M199 148L204 158L210 147L214 162L221 152" fill="none" stroke="#302c2c" stroke-width="3"/>
                <path d="M243 159C262 167 271 188 260 211L231 222L215 204L223 187Q249 190 243 159Z" fill="#b96633"/>
                <path d="M247 162Q261 171 264 186L253 190Q246 182 247 162Z" fill="#3f3634"/>
                <path d="M104 200Q157 221 186 213Q210 199 221 212L243 220Q206 240 120 224Z" fill="#f0dfcc"/>
            </g>
            <path d="M243 190Q226 174 208 197L188 211Q164 211 165 224Q170 236 219 226L241 217" fill="#fffdf5"/>
            <path d="M206 199Q221 181 235 188L232 202L218 207Z" fill="#cb8145" stroke="none"/>
            <path d="M216 192L222 199M223 189L229 195" stroke="#894523" stroke-width="3"/>
            <path d="M95 194L68 212C43 212 44 232 65 232Q89 234 113 221L119 216" fill="#fffdf5"/>
            <path d="M160 197Q144 214 117 217C89 217 89 239 110 239Q148 237 172 219" fill="#fffdf5"/>
            <path d="M60 224l-2 5m10-5-1 6m38-1-2 6m10-5-1 7m65-14-1 5" stroke="#c1a995" stroke-width="2"/>
            <g transform="translate(114 ${asleep ? 180 : g.action === 'feed' ? 172 : 158}) rotate(${asleep ? -12 : g.action === 'pet' ? 12 : -4})">
                <g class="sg-k-head">${kittyPortrait(g.action)}</g>
            </g>
        </g>
        ${g.action === 'feed' ? '<ellipse cx="99" cy="240" rx="39" ry="10" fill="#c86257"/><path d="M59 237h80l-9 23H68Z" fill="#8dd9df" stroke="#42698b" stroke-width="3"/><path d="M82 242l9 6-9 6zm9 6q14-13 24 0-10 13-24 0" fill="#fff"/>' : ''}
        ${g.action === 'play' ? '<g class="sg-k-yarn"><circle cx="73" cy="235" r="22" fill="#aa90ef" stroke="#684689" stroke-width="3"/><path d="M54 224l33 25m-27-32 32 23m-36 6 29-28m-21 35 25-27m-31 23q-30 26-43 5" fill="none" stroke="#654b96" stroke-width="2"/></g>' : ''}
        ${asleep ? '<text x="184" y="115" fill="#684878" font-size="20" font-weight="bold">z Z</text>' :
            g.action === 'pet' ? '<path d="M193 101Q159 79 181 71Q190 69 194 79Q202 64 213 75Q221 86 193 101" fill="#f56278"/>' : ''}
    </svg>`;
}
function renderKitty(body) {
    const ui = pocketGame(body, 'kitty', newKitty,
        (s) => typeof s.name === 'string' && [s.bond,s.food,s.energy,s.mood,s.naps].every(Number.isFinite) &&
            [0,1,2].includes(s.spot),
        '点小猫也能摸头。亲密度到 5 和 10 解锁窗景，达到 12 解锁农场猫薄荷。离线不掉状态。');
    const { g, field, score, note } = ui;
    const cat = el('button', { type: 'button', class: 'sg-cat-scene', 'aria-label': '摸摸小猫' });
    const stats = el('div', { class: 'sg-k-stats' });
    field.append(cat,stats);
    const care = (action) => { kittyAction(g, action); draw(); };
    cat.addEventListener('click', () => care('pet'));
    for (const [name,action] of [['摸摸','pet'],['金枪鱼','feed'],['玩毛线','play'],['打盹','nap']])
        ui.button(name, () => care(action), action === 'pet');
    const scenery = ui.button('换窗景', () => {
        g.spot = (g.spot+1) % (1 + Math.min(2,Math.floor(g.bond/5)));
        draw();
    });
    ui.button('取名字', () => {
        const text = window.prompt('给小猫取个名字', g.name)?.trim();
        if (!text) return;
        g.name = Array.from(text).slice(0, 10).join('');
        draw();
    });
    function draw() {
        score.textContent = g.name + '　♥ ' + g.bond;
        note.textContent = g.message;
        cat.innerHTML = kittyRoom(g);
        cat.dataset.action = g.action;
        scenery.disabled = g.bond < 5;
        stats.replaceChildren();
        for (const [key,name] of [['food','饱腹'],['energy','体力'],['mood','心情']]) {
            stats.append(el('label', { text: name + ' ' + g[key] },
                [el('progress', { max: 100, value: g[key] })]));
        }
        ui.save();
    }
    draw();
}
