// Small, self-contained board illustrations. Only predefined paths and numeric values are interpolated.
function sprite(content, kind, width = 64, height = 64, stretch = false) {
    return (
        '<svg class="sg-piece ' +
        kind +
        '" viewBox="0 0 ' +
        width +
        ' ' +
        height +
        '" aria-hidden="true" focusable="false"' +
        (stretch ? ' preserveAspectRatio="none"' : '') +
        ' fill="none" stroke-linecap="round" stroke-linejoin="round">' +
        content +
        '</svg>'
    );
}
function brush(d, fill = 'none', stroke = 'none', width = 2.5) {
    return '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + width + '"/>';
}
function bead(x, y, r, c, edge = 'none', w = 2) {
    return (
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="' +
        r +
        '" fill="' +
        c +
        '" stroke="' +
        edge +
        '" stroke-width="' +
        w +
        '"/>'
    );
}
function turn(angle, art, x = 32, y = 32) {
    return '<g transform="rotate(' + angle + ' ' + x + ' ' + y + ')">' + art + '</g>';
}
function petalWheel(n, art, x = 32, y = 32) {
    return Array.from({ length: n }, (_, i) => turn((i * 360) / n, art, x, y)).join('');
}
function twinkle(x, y, r, c = '#fff9d9') {
    return (
        '<g transform="translate(' +
        x +
        ' ' +
        y +
        ') scale(' +
        r / 10 +
        ')">' +
        brush('M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10Z', c) +
        '</g>'
    );
}
function candyArt(type) {
    const cream = '#fff9e9';
    const sweet = (d) => brush(d, 'var(--candy-mid)', 'var(--candy-low)', 3);
    const dark = (d) => brush(d, 'var(--candy-low)');
    const shine = (d) => brush(d, 'none', cream, 4);
    const pip = (x, y) => bead(x, y, 2.7, '#64324c');
    let art;
    switch (type) {
        case 'star':
            art =
                sweet(
                    'M27 9Q32 0 37 9L43 21 56 23Q64 24 57 32L48 41 49 54Q49 62 41 57L32 52 21 58Q13 62 14 54L16 41 6 31Q1 24 10 23L21 21Z',
                ) +
                dark('M15 55L31 44 47 54 32 50Z') +
                shine('M14 28L24 26 30 14') +
                pip(25, 34) +
                pip(39, 34) +
                brush('M29 40q3 4 6 0', 'none', '#814465', 2);
            break;
        case 'alps':
            art =
                sweet('M21 24L6 16Q3 29 8 44L20 38M44 23L58 17Q61 30 56 45L43 38Z') +
                bead(32, 31, 20, 'var(--candy-mid)', 'var(--candy-low)', 3) +
                brush('M15 29C16 40 37 44 38 30S17 22 26 31M50 29Q47 17 34 15', 'none', cream, 5) +
                shine('M16 21L19 18');
            break;
        case 'bear':
            art =
                sweet(
                    'M12 21C-1 4 20-2 24 11Q32 8 40 11C47-3 65 7 52 21Q61 44 45 48Q51 62 35 57L32 54 27 58Q14 61 19 48Q4 42 12 21Z',
                ) +
                bead(32, 35, 10, '#ffe7b3') +
                pip(22, 25) +
                pip(42, 25) +
                brush('M29 32h6q-3 7-6 0', '#633541', '#633541') +
                shine('M15 24Q16 19 24 16') +
                bead(12, 11, 2.5, cream);
            break;
        case 'heart':
            art =
                sweet('M32 57C-22 19 18-6 32 16C50-7 84 22 32 57Z') +
                dark('M32 55L19 44Q34 52 54 27Q49 41 32 55') +
                shine('M13 26Q12 16 21 16') +
                bead(14, 33, 2, cream);
            break;
        case 'ring':
            art =
                bead(32, 32, 21, 'none', 'var(--candy-low)', 17) +
                bead(32, 31, 21, 'none', 'var(--candy-mid)', 13) +
                shine('M12 27Q16 14 27 12M46 46L50 40') +
                twinkle(47, 12, 10);
            break;
        case 'jelly':
            art =
                sweet('M7 46L14 17C15 5 49 4 50 17L57 46C60 59 4 59 7 46Z') +
                brush('M14 20Q34 30 50 19L47 14Q31 7 16 15Z', 'var(--candy-hi)') +
                brush('M10 44Q14 50 21 45Q34 52 43 45Q50 49 54 43L55 49Q31 59 9 49Z', 'var(--candy-low)') +
                shine('M17 35l3-10M24 16l7-1');
            break;
    }
    return sprite(art, 'sg-gummy');
}
const starPath =
    'M28 6Q32 0 36 6L44 21L59 24Q63 25 59 31L48 42L50 57Q49 62 44 59L32 52L18 59Q12 62 13 56L15 41L4 30Q1 25 7 24L21 21Z';
function popArt(index) {
    const faces = [
        'M20 33l5 3-5 3M44 33l-5 3 5 3',
        'M19 36q3-7 6 0m14 0q3-7 6 0',
        'M20 35v2M42 35v2',
        'M20 36h5m14 0h5',
        'M19 35v2M39 35q4-5 6 0',
    ];
    return sprite(
        brush(starPath, '#fffbed', '#ffffffbb', 2) +
            brush('M5 28L20 39 16 54 32 47 47 55 44 39 59 28 48 42 49 58 32 51 15 59 17 40Z', '#d4ada370') +
            brush(faces[index] || faces[0], 'none', '#493454', 4.5) +
            brush('M29 40q3 4 6 0', 'none', '#633856', 3),
        'sg-pop',
    );
}
function digArt(kind) {
    const ink = '#413153',
        pink = '#fb627d',
        white = '#fff5e5';
    if (kind === 'flag')
        return sprite(
            brush('M12 55L18 49H39L46 55Z', '#8854ad', ink) +
                brush('M22 53V9', 'none', ink, 5) +
                brush('M22 10Q35 5 43 12L56 15 50 24 54 35Q43 34 37 30T22 30Z', pink, ink, 3) +
                brush('M28 15q6-2 12 2', 'none', white, 3) +
                bead(22, 8, 4, '#ffda70', ink),
            'sg-dig',
        );
    return sprite(
        petalWheel(8, brush('M32 6V17', 'none', ink, 6)) +
            bead(32, 32, 19, '#473a66', '#302642', 3) +
            brush('M16 34Q34 53 48 29Q48 45 33 48Q19 47 16 34Z', '#291f43') +
            brush('M21 28Q23 22 29 21', 'none', white, 4) +
            bead(38, 37, 4, pink) +
            twinkle(50, 9, 8, white),
        'sg-dig',
    );
}
function crateScene(kind) {
    const ink = '#51405c',
        out = (d, c) => brush(d, c, ink, 3);
    let art;
    if (kind === 'player') {
        art =
            out('M9 30Q5 14 11 6L25 15Q32 13 39 15L54 6Q60 14 55 30Q64 49 46 53L32 56 18 53Q1 47 9 30Z', '#fff4df') +
            brush('M11 27L12 10 22 16Q18 25 11 27M28 16h9L32 24ZM40 16l13-6 1 19Q43 25 40 16', '#faad68') +
            bead(21, 33, 3, ink) +
            bead(43, 33, 3, ink) +
            brush('M27 39q2 5 5 0 3 5 5 0', 'none', ink) +
            brush('M11 38h5m32 0h5', 'none', '#ed9597', 4) +
            out('M16 51Q31 58 48 51L44 60H20Z', '#f47470') +
            bead(32, 56, 4, '#ffd66e', ink);
    } else if (kind === 'wall') {
        art =
            brush('M1 8L7 2H54L63 8V56L56 62H8L1 54Z', '#73699c') +
            brush('M2 8L10 2H57L62 9V44L56 52H7L2 47Z', '#afa4da') +
            brush('M7 8H54M4 27H61M22 3V27M46 27V51', 'none', '#665890', 3) +
            brush('M26 9H52M9 33H34', 'none', '#d4cdff', 4);
    } else if (kind === 'target') {
        art = bead(32, 32, 20, '#ffcac1', '#e38b81', 3) + brush('M24 24L40 40M40 24L24 40', 'none', '#bb514b', 6);
    } else {
        art =
            out('M6 5H58V59H6Z', '#f0ab55') +
            out('M14 13H50V51H14Z', '#bf783b') +
            brush('M14 26H50M14 39H50', 'none', '#925931') +
            out('M8 48L47 9 56 17 17 56Z', '#ffd892') +
            out('M8 16L16 8 56 48 48 56Z', '#f8c478');
        if (kind === 'done') art += bead(32, 32, 22, '#3ca579', ink) + brush('M19 32L28 41 45 23', 'none', '#fff', 6);
    }
    return sprite(art, 'sg-warehouse');
}
function waterGlass(layer) {
    return sprite(
        brush('M1 0H63V48Q57 53 1 49Z', 'var(--water-color)') +
            brush('M0 0H64V7Q36 12 0 6Z', '#ffffff32') +
            brush('M7 0L7 51H14V0Z', '#ffffff43') +
            brush('M53 0H64V52H53Z', '#38264422') +
            bead(24 + layer * 5, 18 + layer * 4, 4, '#ffffff33', '#ffffffb0', 1.5) +
            bead(43, 13, 2, '#ffffffcb') +
            brush('M0 46Q32 51 64 46', 'none', '#4820392e', 4),
        'sg-liquid',
        64,
        50,
        true,
    );
}

// The numerals are paths so host fonts cannot change their width or baseline.
const numeralPaths = [
    'M10 3C0 3 0 29 10 29S20 3 10 3Z',
    'M4 9L11 3V29M5 29H17',
    'M3 10C3 1 17 0 17 10Q17 15 3 28H18',
    'M3 6Q16-2 17 9Q17 15 9 15Q18 15 18 22Q17 33 3 27',
    'M14 29V3L2 21H18',
    'M16 4H5L4 15Q17 10 17 21Q16 33 3 27',
    'M15 3Q3 6 3 21C3 32 17 32 17 21C17 13 9 11 4 17',
    'M2 4H18Q8 15 7 29',
    'M10 15C-1 13 2 3 10 3S21 13 10 15C-1 17 0 29 10 29S21 17 10 15Z',
    'M5 29Q17 25 17 11C17 0 3 0 3 11C3 19 11 21 16 15',
];
function numeral(value, kind = '') {
    const chars = String(value).split('');
    if (!chars.every((c) => /^[0-9]$/.test(c))) return '';
    const width = 24 * chars.length;
    const lines = chars
        .map(
            (c, i) =>
                '<g transform="translate(' +
                (i * 24 + 2) +
                ' 0)">' +
                brush(numeralPaths[c], 'none', 'currentColor', kind === 'sg-ink' ? 3.45 : 4.6) +
                '</g>',
        )
        .join('');
    return sprite(lines, 'sg-number ' + kind, width, 32);
}
function numberTile(value, sliding) {
    const edge = sliding ? '#905776' : '#8f5746';
    const deco = sliding
        ? brush('M7 12Q7 7 12 7H52Q57 7 57 12V52Q57 57 52 57H12Q7 57 7 52Z', 'none', edge + '47', 1.3) +
          bead(11, 11, 1.7, edge + '85') +
          bead(53, 53, 1.7, edge + '85')
        : brush('M3 14Q3 4 13 4H51Q60 4 61 14Q32 30 3 14Z', '#ffffff55') +
          twinkle(52, 12, 6, '#fffdf4') +
          brush('M14 50Q32 59 50 50L40 55H24Z', edge + '40');
    return sprite(deco, 'sg-inlay') + numeral(value, 'sg-tile-number');
}
function goStone(color) {
    const black = color === 1;
    return sprite(
        bead(32, 34, 30, black ? '#100e26' : '#9e9486') +
            bead(32, 30, 28, black ? '#29283e' : '#eee6cf') +
            bead(30, 26, 24, black ? '#38394e' : '#fffaf0') +
            brush('M13 24Q18 10 32 10', 'none', black ? '#828399' : '#fff', 5) +
            bead(38, 12, 2, black ? '#9899a9' : '#fff'),
        'sg-stone',
    );
}
function woodDisc() {
    return sprite(
        bead(32, 34, 29, '#946037', '#5c3823') +
            bead(32, 30, 28, '#ffe4ab', '#955f30') +
            bead(32, 30, 23, '#ffe5af', 'currentColor', 1.6) +
            brush('M10 22Q20 1 43 8', 'none', '#fff6d6', 3) +
            brush('M16 48Q35 61 50 46', 'none', '#ca935e', 2),
        'sg-wood',
    );
}
function carving(piece) {
    const light = piece === piece.toUpperCase(),
        front = light ? '#fff8e4' : '#39344d',
        edge = light ? '#44384d' : '#201c35',
        detail = light ? '#a57053' : '#ddd2f5';
    const cut = (d) => brush(d, front, edge, 2.8),
        line = (d) => brush(d, 'none', detail, 2.6);
    let top = '';
    switch (piece.toLowerCase()) {
        case 'k':
            top =
                cut('M22 44L13 25C8 11 25 13 32 22C39 13 56 11 51 25L42 44Z') +
                brush('M32 3V19M25 9H39', 'none', edge, 5) +
                line('M32 25V37M23 35H41');
            break;
        case 'q':
            top =
                cut('M21 44L8 16 24 26 32 8 40 26 56 16 43 44Z') +
                [8, 32, 56].map((x, i) => bead(x, i === 1 ? 8 : 16, 4, '#f6c253', edge)).join('') +
                line('M22 35H42');
            break;
        case 'b':
            top =
                cut('M20 45C36 35 5 32 32 8C59 32 28 35 44 45Z') +
                bead(32, 8, 4, front, edge) +
                line('M41 18L31 29M25 36H39');
            break;
        case 'p':
            top = cut('M20 46Q28 38 27 30A11 11 0 1 1 37 30Q36 38 44 46Z') + line('M26 20Q27 16 31 15M26 32H38');
            break;
        case 'r':
            top = cut('M17 46L20 25 14 21V8H22V14H28V8H36V14H42V8H50V21L44 25 47 46Z') + line('M22 25H42M32 32V38');
            break;
        case 'n':
            top =
                cut('M14 47Q14 37 28 29L16 34 9 26 23 10 22 4Q52 7 49 47Z') +
                bead(25, 20, 2.3, detail) +
                line('M35 16Q44 25 41 38M13 26L15 25');
            break;
    }
    return sprite(top + cut('M17 44H47L53 53V58H11V53Z') + line('M17 53H46'), 'sg-carving');
}
function deckBack() {
    const fan = petalWheel(8, brush('M32 32Q18 19 32 9Q46 19 32 32Z', '#7867ad', '#ffe3ae', 1.4));
    return sprite(
        brush('M5 5H59V87H5Z', '#4a407e', '#f9d396', 2) +
            brush('M10 9H54V83H10Z', 'none', '#ab9bd9', 1.4) +
            '<g transform="translate(0 14)">' +
            fan +
            bead(32, 32, 9, '#ec958c', '#ffeac4') +
            twinkle(32, 32, 8) +
            '</g>' +
            twinkle(16, 16, 5) +
            twinkle(48, 76, 5) +
            twinkle(48, 16, 5) +
            twinkle(16, 76, 5),
        'sg-back',
        64,
        92,
        true,
    );
}
function pipArt(suit) {
    const red = suit === '♥' || suit === '♦';
    const shape = {
        '♠': 'M32 4Q65 28 56 42Q46 54 35 40L41 57H23L29 40Q18 54 8 42Q-1 28 32 4Z',
        '♥': 'M32 57C-24 19 17-9 32 15C47-9 88 19 32 57Z',
        '♣': 'M25 27C0-6 64-6 39 27C72 9 64 72 35 40L41 58H23L29 40C0 72-8 9 25 27Z',
        '♦': 'M32 3L55 32 32 61 9 32Z',
    }[suit];
    return sprite(
        shape
            ? brush(shape, red ? '#cf4261' : '#3c3052') + twinkle(25, 24, 6, '#fff8e8aa')
            : brush(starPath, '#f3b446', '#934d56'),
        'sg-suit',
    );
}
function orbitArt() {
    return sprite(
        brush('M3 34Q30 3 61 10V73Q43 91 3 84Z', '#ffffff22') +
            brush('M5 48Q28 15 59 25M5 67Q37 76 59 45', 'none', '#fff8dcaa', 2) +
            bead(32, 46, 21, '#fffaf1') +
            twinkle(48, 18, 7) +
            twinkle(15, 73, 6) +
            bead(14, 27, 2, '#fff') +
            bead(51, 67, 2, '#fff'),
        'sg-orbit',
        64,
        92,
        true,
    );
}
// Intersections are exactly half a cell from the edge, aligned with the touch targets.
function intersectionGrid(size) {
    const end = size * 20 - 10;
    let d = '';
    for (let n = 10; n <= end; n += 20) d += 'M10 ' + n + 'H' + end + 'M' + n + ' 10V' + end;
    return sprite(
        brush(d, 'none', 'var(--board-line)', 0.82) +
            brush('M10 10H' + end + 'V' + end + 'H10Z', 'none', 'var(--board-line)', 1.7),
        'sg-lines',
        size * 20,
        size * 20,
        true,
    );
}
