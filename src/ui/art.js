function svgTiny(id) {
    const path = {
        lock: 'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
        plus: 'M12 4v16M4 12h16',
        check: 'M4 12l5 5L20 6',
        reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
        clock: 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M12 7v5l3 2',
        flag: 'M5 21V4Q9 1 13 4T21 4V14Q17 17 13 14T5 14',
        bomb: 'M10 7a7 7 0 1 0 0 14 7 7 0 0 0 0-14M14 8l3-3M6 13l2-2M19 2v1m2 3h1M9 4v1',
        play: 'M7 4L20 12L7 20Z',
        right: 'M9 5l7 7-7 7',
        back: 'M15 5l-7 7 7 7',
        close: 'M6 6l12 12M6 18L18 6',
        settings: 'M3 7h5m4 0h9M3 17h9m4 0h5M8 7a2 2 0 1 1 4 0 2 2 0 0 1-4 0m4 10a2 2 0 1 1 4 0 2 2 0 0 1-4 0',
        pad: 'M8 6h8q4 0 5 5l1 6q-1 5-6-1H8q-5 6-6 1l1-6q1-5 5-5zm0 4v4m-2-2h4m5 1h.1m2-2h.1',
    }[id];
    return (
        '<svg class="sg-glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="' +
        path +
        '" fill="' +
        (id === 'play' ? 'currentColor' : 'none') +
        '" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>'
    );
}
// Shared 64-unit artwork. Only static paths and catalogue labels enter SVG markup.
function artIcon(id) {
    const plum = '#433659',
        paper = '#fff9ed',
        pink = '#ff8ba7',
        gold = '#ffca64',
        mint = '#86e0bf',
        blue = '#88c8ff',
        lilac = '#b7a0ff';
    const path = (d, fill = 'none') => '<path fill="' + fill + '" d="' + d + '"/>';
    const box = (x, y, w, h, c, r = 5) =>
        '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + c + '"/>';
    const dot = (x, y, r, c = plum) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>';
    const label = (txt, y, size = 19) =>
        '<text x="32" y="' +
        y +
        '" fill="' +
        plum +
        '" text-anchor="middle" font-family="system-ui,sans-serif" stroke="none" font-weight="900" font-size="' +
        size +
        '">' +
        txt +
        '</text>';
    const star =
        path('M32 6l9 16 17 4-13 13 2 18-15-8-16 8 3-18L6 26l18-4Z', gold) +
        path('M26 29l4-1 3-6') +
        dot(28, 36, 1.2) +
        dot(38, 36, 1.2);
    const face =
        path('M10 30L9 10Q18 10 24 17Q32 14 40 17Q48 9 55 10L54 30Q65 54 32 55T10 30Z', paper) +
        path('M15 21v-4l4 3m26 0 4-3v4', pink) +
        dot(22, 33, 2) +
        dot(42, 33, 2) +
        path('M27 40q2 5 5 0 3 5 5 0M14 38h4m28 0h4');
    const coin = dot(32, 32, 24, gold) + dot(32, 32, 18, '#ffe2a1');
    const cards = path('M10 18l27-8 12 39-27 8Z', lilac) + path('M24 9l31 6-8 40-31-6Z', paper);
    const board = box(7, 7, 50, 50, gold, 9) + path('M18 12v40m14-40v40m14-40v40M12 18h40M12 32h40M12 46h40');
    let art;
    switch (id) {
        case 'mines':
            art =
                box(7, 27, 49, 29, mint, 8) +
                path('M24 27v29m15-29v29M7 41h49M20 37V6') +
                path('M20 8Q29 4 38 9T55 9L52 24Q43 28 36 24T20 23Z', pink) +
                path('M27 13h6');
            break;
        case '2048':
            art =
                box(6, 10, 52, 48, '#e89448', 11) +
                box(6, 6, 52, 46, gold, 11) +
                path('M14 16q1-4 7-4') +
                label('2048', 36, 17);
            break;
        case 'sokoban':
            art =
                box(8, 9, 48, 47, '#e19958', 5) +
                box(15, 16, 34, 33, '#fbc379', 2) +
                path('M13 44L44 13 51 20 20 51Z', paper) +
                path('M13 20L20 13 51 44 44 51Z', gold);
            break;
        case 'sudoku':
            art =
                box(6, 7, 52, 50, paper) +
                path('M23 7v50M41 7v50M6 24h52M6 40h52') +
                box(23, 24, 18, 16, blue, 1) +
                label('5', 37, 14) +
                path('M11 13l4-2v8m31-8h7l-4 9m-37 24q8-2 4 3l-4 5h6m29-7q9-4 3 3 6 3-3 4');
            break;
        case 'spider':
            art =
                cards +
                path('M33 28l-8-7m16 8 8-5m-18 9-8-3m18 5 8-2m-18 6-7 3m15-2 6 5') +
                dot(36, 34, 7, plum) +
                dot(35, 33, 1, paper);
            break;
        case 'gomoku':
            art =
                board +
                dot(18, 18, 7) +
                dot(32, 18, 7, paper) +
                dot(32, 32, 7) +
                dot(18, 46, 7, paper) +
                dot(46, 46, 7);
            break;
        case 'puzzle15':
            art =
                box(7, 7, 50, 50, plum, 9) +
                box(8, 8, 24, 24, blue) +
                box(32, 8, 24, 24, pink) +
                box(8, 32, 24, 24, paper) +
                path('M17 17l4-3v12m19-10q5-5 8 1 1 3-8 9h9M15 39q13-3 6 5 7 6-6 5M39 44h10m-4-4 4 4-4 4');
            break;
        case 'tetris':
            art = [
                [0, 2, mint],
                [1, 2, mint],
                [1, 1, mint],
                [2, 1, mint],
                [2, 2, gold],
                [3, 2, gold],
                [3, 1, gold],
                [3, 0, gold],
                [0, -1, lilac],
                [1, -1, lilac],
                [2, -1, lilac],
                [1, 0, lilac],
            ]
                .map(([x, y, c]) => box(x * 13 + 6, 19 + y * 13, 13, 13, c, 3))
                .join('');
            break;
        case 'go':
            art =
                path('M7 25h50Q55 53 32 54T7 25Z', mint) +
                dot(21, 23, 11, paper) +
                dot(34, 17, 11) +
                dot(45, 26, 11, paper) +
                path('M7 28q25 9 50 0M14 39q6 6 12 6') +
                dot(45, 48, 10) +
                path('M40 46q1-4 5-4');
            break;
        case 'waterSort':
            art =
                path('M6 8h20v6h-2v35a8 8 0 0 1-16 0V14H6ZM37 8h20v6h-2v35a8 8 0 0 1-16 0V14h-2Z', paper) +
                path('M8 35h16v14a8 8 0 0 1-16 0Z', blue) +
                box(8, 23, 16, 12, pink, 0) +
                path('M39 35h16v14a8 8 0 0 1-16 0Z', mint) +
                box(39, 23, 16, 12, gold, 0);
            break;
        case 'farm':
            art =
                path('M32 27Q8 31 9 8Q30 6 32 27Q38 3 57 11Q55 31 32 27V38', mint) +
                path('M6 44Q16 23 33 36Q51 25 58 44L52 55H12Z', '#e6a06c') +
                path('M16 45h5m17 1h3M20 17l12 10 13-9');
            break;
        case 'cake':
            art =
                box(7, 28, 50, 28, pink) +
                box(7, 39, 50, 9, paper, 2) +
                path('M7 27Q32 12 57 27v7q-6 8-11 0-6 11-13 0-6 8-13 0-10 9-13 0Z', paper) +
                dot(32, 18, 9, '#ff647b') +
                path('M32 13Q33 5 43 6');
            break;
        case 'starPop':
            art = star;
            break;
        case 'linkMatch':
            art =
                path('M21 27V12h26v22m-3-4 3 4 3-4M16 37v15h17') +
                box(5, 17, 23, 23, blue) +
                box(35, 32, 23, 23, pink) +
                path('M13 28h7m-3-3v7m26 11h7m-3-3v7');
            break;
        case 'shikaku':
            art =
                box(7, 8, 50, 48, paper) +
                box(7, 8, 30, 24, mint, 3) +
                box(37, 8, 20, 48, gold, 3) +
                path('M22 32v24M16 16l6-1-4 9h5M44 25v5h7m-2-4v9M27 41q6-3 4 2l-4 5h6');
            break;
        case 'chess':
            art =
                path('M14 49q0-13 13-20l-11 4-6-8L26 9l-2-6q28 4 29 46Z', paper) +
                path('M36 16q9 12 5 23M18 25h1') +
                dot(27, 18, 1.4) +
                box(10, 47, 46, 10, lilac);
            break;
        case 'xiangqi':
            art = coin + label('帥', 42, 26);
            break;
        case 'uno':
            art = cards + path('M26 39Q23 21 40 21Q53 26 43 39T26 39Z', pink) + path('M31 35l10-7m-6-1 6 1-1 6');
            break;
        case 'doudizhu':
            art = cards + path('M35 44l-9-15 14-8 8 14Z', pink);
            break;
        case 'bricks':
            art = [pink, gold, mint].map((c, i) => [6,24,42].map((x) => box(x,8+i*11,16,9,c,2)).join('')).join('') +
                dot(39,46,5,paper) + box(11,53,31,6,lilac,3);
            break;
        case 'fishing':
            art = path('M5 31Q22 5 44 25L57 14L55 46L44 37Q22 57 5 31Z', blue) +
                dot(16,28,2) + path('M25 32l10-5v11Z', paper) + path('M10 53q6-5 12 0t12 0t12 0');
            break;
        case 'pool':
            art = dot(21,38,16,mint) + dot(42,37,16,pink) + dot(32,20,16,plum) +
                dot(32,20,11,paper) + label('8',26,16);
            break;
        case 'flight':
            art = path('M8 34L28 25L15 9L22 6L42 19Q58 10 58 20L45 30L45 54L38 58L32 37L18 42L13 51L8 49L9 40L4 35Z', blue) +
                path('M23 54l4-5m-20 7 3-2') + dot(39,25,3,paper);
            break;
        case 'reversi':
            art = box(6,6,52,52,mint,8) + path('M6 32H58M32 6V58') +
                dot(19,19,9,paper) + dot(45,45,9,paper) + dot(19,45,9) + dot(45,19,9);
            break;
        case 'halma':
            art = path('M32 5L58 49H6ZM6 17H58L32 60Z', gold) +
                dot(32,11,7,pink) + dot(32,53,7,blue) + dot(32,32,6,paper);
            break;
        case 'kitty':
            art = face + path('M26 17l2 6m5-7v9m6-7-2 5M10 30l5 2m39-2-5 2') + dot(16,40,2,pink) + dot(48,40,2,pink);
            break;
        case 'snake':
            art =
                path('M7 48Q7 39 15 39H32Q36 39 36 35V25H49V39Q49 53 33 53H15Q7 53 7 48Z', mint) +
                box(24, 7, 33, 24, mint, 12) + dot(34, 17, 2) + dot(47, 17, 2) +
                path('M37 23Q41 27 45 23M13 14L16 20M16 17Q16 8 23 9Q24 16 16 17', gold) +
                dot(14, 25, 8, pink);
            break;
        case 'pairs':
            art = path('M5 16L34 8L44 46L15 54Z', lilac) + box(24, 13, 34, 43, paper) +
                path('M41 31Q37 22 48 20Q49 28 41 28', mint) +
                path('M41 31C26 24 30 51 41 46C52 51 56 24 41 31Z', pink);
            break;
        case 'match3':
            art =
                path('M20 25L5 20l4 19 11-3M43 25l14-7-2 22-12-4Z', mint) +
                dot(32, 30, 17, pink) +
                path('M20 34Q33 33 35 16M30 46Q43 37 43 22');
            break;
        default:
            art = face;
    }
    return (
        '<svg viewBox="0 0 64 64" class="sg-art" aria-hidden="true" fill="none" stroke="' +
        plum +
        '" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="32" cy="56" rx="22" ry="4" fill="#56466f" opacity=".15" stroke="none"/>' +
        art +
        '</svg>'
    );
}

function arcadeArt() {
    return `<svg class="sg-scene" aria-hidden="true" viewBox="0 0 208 150" fill="none">
    <circle cx="125" cy="95" r="78" fill="#ffc2c6" opacity=".28"/>
    <path d="M0 145Q32 104 83 121T208 80v70H0" fill="#6355b3"/>
    <path d="M25 150Q52 113 128 130T208 110v40" fill="#40337a"/>
    <g fill="#fff5bb"><path d="M40 32q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9M177 72q0 12 11 12-11 0-11 12 0-12-11-12 11 0 11-12M79 5q0 7 7 7-7 0-7 7 0-7-7-7 7 0 7-7"/>
    <circle cx="28" cy="89" r="2"/><circle cx="183" cy="25" r="3"/><circle cx="104" cy="22" r="2"/></g>
    <g stroke="#40305a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
    <g transform="rotate(-22 33 70)"><ellipse cx="33" cy="70" rx="11" ry="11" fill="#ffc469"/><path d="M22 67C-1 70 41 80 51 70Q53 68 44 67" stroke="#fff4d3"/></g>
    <path d="M125 139q65 6 60-20c-4-17-22-4-12 1q-2 5-16 4" fill="#ffae91"/>
    <path d="M80 101q-23 19-10 36l78-1q10-16-14-36" fill="#fff1db"/>
    <g transform="rotate(7 108 78)">
    <path d="M59 67Q46 14 60 24L91 42Q110 36 125 42L151 24Q161 21 155 65C184 132 30 133 59 67Z" fill="#fff4de"/>
    <path d="M59 64Q46 14 60 24L90 42Q85 63 59 64M126 42L151 24Q161 21 155 65Q127 66 126 42Z" fill="#ffa788"/>
    <path d="M62 49l-3-17 15 12m66-1 10-10-2 17" stroke="#cb665c" fill="#ffb1a6"/>
    <path d="M99 42l2 9m7-10v14m9-13-2 8" stroke="#ffaf83" stroke-width="5"/>
    <g stroke="none" fill="#ffb5a8"><ellipse cx="75" cy="87" rx="9" ry="5"/><ellipse cx="139" cy="87" rx="9" ry="5"/></g>
    <path d="M78 75q5-10 12-1M126 75q6-9 11 0M103 80h8l-4 3ZM97 85q6 6 10-2 5 7 11 2M62 83l-12-3m12 10-10 3m99-10 10-5m-9 12 10 2"/>
    </g>
    <g transform="rotate(-8 104 121)">
    <path d="M78 105H132Q142 105 145 117L150 137Q150 151 136 143L125 133H87L74 143Q59 150 63 132L67 116Q70 105 78 105Z" fill="#b9b3ff"/>
    <path d="M78 120h13m-6-7v13" stroke-width="5"/><circle cx="124" cy="122" r="4" fill="#ff8f9e"/><circle cx="134" cy="114" r="4" fill="#ffdb80"/>
    <path d="M102 125h7M70 113c-21 9-15 25-5 19s10-20 5-19Zm72-1c17-12 24 13 12 15s-16-11-12-15Z" fill="#fff3da"/></g></g></svg>`;
}

// Silhouettes stay distinct when twelve columns share a narrow viewport.
function linkArt(type) {
    const shape =
        {
            circle: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18',
            diamond: 'M12 1 21 12 12 23 3 12Z',
            square: 'M4 4h16v16H4Z',
            triangle: 'M12 2 23 21H1Z',
            heart: 'M12 21C-9 8 5-2 12 7 19-2 33 8 12 21Z',
            moon: 'M19 18A10 10 0 1 1 10 2Q5 17 19 18Z',
            bolt: 'M12 2h7l-6 8h7L6 23l4-10H4Z',
            leaf: 'M4 19Q-1 4 21 3Q20 23 7 20L17 8Z',
            flower: 'M12 7C18-5 29 9 17 12 29 18 15 29 12 17 6 29-5 15 7 12-5 6 9-5 12 7Z',
            gem: 'M2 9 7 4H17L22 9 12 21Z M6 9H18L12 16Z',
            ring: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8',
            sun: 'M12 1 15 7 22 9 17 14 18 22 12 18 6 22 7 14 2 9 9 7Z',
        }[type] || '';
    const lines = {
        circle: 'M6 11Q7 6 12 6',
        diamond: 'M12 5L9 12H15L12 19',
        square: 'M7 11V7H12',
        triangle: 'M7 17L12 8',
        heart: 'M5 11Q4 6 9 8',
        moon: 'M5 9Q3 14 8 17',
        bolt: 'M14 4L11 9',
        leaf: 'M7 16L14 9',
        flower: 'M10 12H14M12 10V14',
        gem: 'M7 8L9 5H15L17 8',
        ring: 'M5 12Q5 6 12 5',
        sun: 'M8 11L12 8',
    };
    return sprite(
        '<path d="' +
            shape +
            '" fill-rule="evenodd" fill="#fff9e6" stroke="#613c64" stroke-width="1.2"/>' +
            brush(lines[type] || '', 'none', 'var(--tile-low)', 2.1),
        'sg-link',
        24,
        24,
    );
}
