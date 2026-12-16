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
function kittyRoom(g) {
    const sky = ['#bce8ed','#ffb594','#53548e'][g.spot];
    const dark = g.spot === 2;
    const asleep = g.action === 'nap';
    const eyes = asleep || g.action === 'pet' || g.action === 'feed'
        ? '<path d="M-34 -1q9 8 18 0M16 -1q9 8 18 0" fill="none"/>'
        : [-24,24].map((x) => `<g transform="translate(${x} 0)"><ellipse rx="10" ry="12" fill="#c3cb6c"/><ellipse rx="6" ry="10" fill="#392e32"/><circle cx="-2" cy="-5" r="3" fill="white" stroke="none"/></g>`).join('');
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
        <g stroke="#472f30" stroke-width="3.5">
        <g class="sg-k-tail"><path d="M211 218C302 241 317 175 279 158Q263 152 262 166Q262 173 276 179C292 201 254 211 215 197Z" fill="#896550"/>
        <path d="M275 158L269 175M287 166L279 179M295 185L281 188M290 205L277 197M273 218L266 205M251 223L247 208" stroke-width="7"/></g>
        <path d="M97 210Q107 155 172 154C235 137 272 196 246 220Q208 244 133 226Z" fill="#957059"/>
        <path d="M175 155l8 27 6-27m9 3 7 29 7-26m7 5 8 23 4-15" fill="#493331" stroke-width="2"/>
        <path d="M107 202Q149 177 178 208Q194 215 214 211Q236 210 230 226Q205 240 143 229L110 224Z" fill="#fff8e9" stroke="none"/>
        <path d="M227 193Q202 187 201 212Q178 213 182 227Q196 237 224 226" fill="#fff8e9"/>
        <path d="M108 212q-27 5-24 17q5 12 40 3l12-12m9-2q-24 7-20 16q9 8 42-1l9-11" fill="#fffaf0"/>
        <g transform="translate(131 ${asleep ? 183 : g.action === 'feed' ? 174 : 157}) rotate(${asleep ? -12 : g.action === 'pet' ? 12 : -5})">
        <g class="sg-k-head">
        <path d="M-55 -18Q-66 -85 -49 -68L-20 -44Q0 -50 23 -44L51 -67Q68 -83 55 -15C83 54 -80 62 -55 -18Z" fill="#94705c"/>
        <path d="M-50 -26L-55 -58L-31 -39M33 -39L55 -58L49 -25" fill="#f4a89b" stroke-width="2"/>
        <path d="M-56 8Q-19 12 -7 -13Q0 -28 7 -10Q16 12 56 9C45 46 -47 50 -56 8Z" fill="#fff8eb" stroke="none"/>
        <path d="M-20 -42L-13 -23L-9 -44L0 -26L8 -45L13 -24L20 -42M-54 -15L-40 -10M-55 -3L-43 0M54 -15L40 -10M55 -3L43 0" stroke-width="5" fill="none"/>
        ${eyes}
        <path d="M-5 11h10l-5 5Z" fill="#f29890" stroke-width="2"/><path d="M-10 19q6 6 10-3q5 9 11 3M-36 13l-29-4m29 10-29 4M36 13l29-4m-29 10 29 4" fill="none" stroke-width="2"/>
        </g></g></g>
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
