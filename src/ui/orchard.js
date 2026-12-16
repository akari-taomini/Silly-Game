// Each crop has one illustration, shared between the seed shelf and mature plants.
function seedArt(id, stage = 'ripe') {
    const leaf = '#79bb71',
        grass = '#3f985e',
        ink = '#673e40',
        bark = '#835147',
        lemon = '#ffd572',
        rose = '#fa7382';
    const fruit = (d, c) => brush(d, c, ink, 2.4);
    const herb = (d, c = leaf) => brush(d, c, '#33694d', 2.4);
    const line = (d, c = bark, w = 2.6) => brush(d, 'none', c, w);
    const glint = line('M18 31Q19 25 25 24', '#fff8dc', 3.7);
    const stem = line('M32 24Q30 12 40 6', bark, 4) + herb('M30 17Q13 20 12 6Q24 4 30 17Z');
    const dots = (arr, c, r) => arr.map(([x, y]) => bead(x, y, r, c)).join('');
    const berry = (x, y, c, r = 10) => bead(x, y, r, c, ink, 2.3) + bead(x - 3, y - 4, 2.3, '#fff3d8');
    const leafTop = herb('M27 25Q3 7 23 10Q24 14 29 16C23-1 44-1 36 16Q52 2 51 14L37 26Z');
    const blossom = (n, c, edge) =>
        petalWheel(n, brush('M32 35C5 18 26-1 32 8C39-2 57 15 32 35Z', c, edge, 2)) +
        bead(32, 32, 9, lemon, bark) +
        bead(29, 29, 2, '#fff4c4');
    let art = '';
    switch (id) {
        case 'carrot':
            art = turn(
                34,
                leafTop +
                    fruit('M15 30C15 17 50 15 48 30Q44 50 32 60Q21 55 15 30Z', '#ff9a55') +
                    line('M17 32H26M38 41H44M24 46H29', '#c26039') +
                    glint,
            );
            break;
        case 'potato':
            art =
                fruit('M9 30C10 6 50 0 55 28S48 58 26 55Q1 54 9 30Z', '#efbf79') +
                line('M16 28Q17 20 23 19', '#fff6c8', 4) +
                dots(
                    [
                        [31, 24],
                        [20, 40],
                        [39, 39],
                        [46, 29],
                        [30, 50],
                    ],
                    '#995836',
                    2.3,
                );
            break;
        case 'radish':
            art =
                leafTop +
                fruit('M31 58L36 51C14 50 5 21 31 21C59 18 56 46 39 52Z', '#ff7886') +
                brush('M18 39Q32 44 48 38Q44 48 35 50Q24 48 18 39', '#fff5ea') +
                glint;
            break;
        case 'tomato':
            art =
                berry(32, 36, '#f86455', 22) +
                herb('M32 17L14 11 22 20 17 28 31 23 43 28 41 20 52 14 36 16 40 5H35Z') +
                glint;
            break;
        case 'strawberry':
            art =
                fruit('M11 30Q11 9 33 19Q56 11 54 32Q48 52 32 59Q13 49 11 30Z', '#f86070') +
                herb('M31 17Q12 3 14 16L24 21 17 27 32 24 46 28 40 21 52 13Q43 9 35 16L32 5 27 8Z') +
                dots(
                    [
                        [19, 32],
                        [32, 32],
                        [44, 32],
                        [26, 41],
                        [38, 41],
                        [32, 50],
                    ],
                    '#ffdf90',
                    2,
                );
            break;
        case 'corn':
            art = turn(
                22,
                fruit('M17 36Q17 4 32 5Q48 6 47 40L33 56Z', lemon) +
                    line('M25 11V38M33 9V45M41 15V34M21 19H44M18 28H45M19 36H43', '#ce863e', 2) +
                    herb('M32 58Q8 51 8 24Q30 36 32 48Q40 30 55 27Q53 55 32 58Z'),
            );
            break;
        case 'pumpkin':
            art =
                herb('M28 24L23 8 33 5 38 25Z') +
                fruit('M11 47C-2 30 18 8 31 19C54 10 66 40 50 51Q32 62 11 47Z', '#ff963d') +
                fruit('M32 17C11 17 13 55 32 56C51 55 52 16 32 17Z', '#ffbb56') +
                line('M32 23Q27 34 32 49', '#e78743');
            break;
        case 'watermelon':
            art =
                fruit('M4 23H60A28 28 0 0 1 4 23Z', grass) +
                brush('M8 24H56A24 24 0 0 1 8 24Z', '#ffe4ad') +
                brush('M11 24H53A21 21 0 0 1 11 24Z', '#ff7581') +
                dots(
                    [
                        [21, 29],
                        [32, 37],
                        [42, 29],
                    ],
                    ink,
                    2.5,
                );
            break;
        case 'blueberry':
            art =
                stem +
                berry(19, 32, '#8078ce', 13) +
                berry(43, 29, '#697ec9', 13) +
                berry(34, 45, '#7268b6', 14) +
                twinkle(37, 48, 6, '#42345b');
            break;
        case 'grape':
            art =
                stem +
                [
                    [33, 51],
                    [23, 38],
                    [42, 38],
                    [15, 25],
                    [49, 25],
                    [32, 26],
                ]
                    .map(([x, y]) => berry(x, y, '#9b7ac8', 9))
                    .join('');
            break;
        case 'tea':
            art =
                herb('M32 57Q3 49 6 20Q25 20 32 40Q35 16 58 9Q62 45 32 57Z') +
                line('M16 31L32 49 50 22M32 47V58', '#376249');
            break;
        case 'lavender':
            art = [-20, 0, 22]
                .map((a) =>
                    turn(
                        a,
                        line('M32 58V14', grass) +
                            [10, 19, 28, 37].map((y, i) => bead(i % 2 ? 29 : 35, y, 5, '#b791e8', '#764d95')).join(''),
                        32,
                        56,
                    ),
                )
                .join('');
            break;
        case 'cherry':
            art =
                stem +
                line('M16 39L34 12 47 36', '#32664c', 3) +
                berry(17, 44, '#e64864', 12) +
                berry(46, 40, '#ff5977', 13);
            break;
        case 'sunflower':
            art = petalWheel(12, fruit('M32 33Q19 2 32 3Q45 2 32 33Z', lemon)) + berry(32, 32, '#995741', 14);
            break;
        case 'peach':
            art =
                stem +
                fruit('M32 59C-5 43 9 8 32 20C54 7 69 39 32 59Z', '#ffad9a') +
                line('M32 20Q41 25 36 40', '#d76d74') +
                glint;
            break;
        case 'jasmine':
            art = blossom(6, '#fffbe7', '#759e74');
            break;
        case 'apricot':
            art = stem + berry(32, 37, '#ffb655', 22) + line('M34 17Q44 34 34 54', '#db8040') + glint;
            break;
        case 'melon':
            art = stem + berry(32,36,'#c4db7f',22) +
                line('M20 19L48 48M16 30L39 54M42 20L16 45M51 28L27 55', '#fff6c8', 2);
            break;
        case 'reed':
            art = line('M30 58L20 14M35 55L44 19') +
                herb('M32 58L9 28Q27 35 32 58Q40 34 55 29L37 58Z') +
                line('M19 9L23 25M46 12L42 28', bark, 9);
            break;
        case 'plum':
            art = stem + berry(32,36,'#9963ad',22) + line('M30 16Q41 31 31 54','#653977') + glint;
            break;
        case 'cotton':
            art = herb('M32 57L7 41L31 43L56 40Z') + berry(19,33,'#fffaf3',14) +
                berry(44,33,'#fffaf3',14) + berry(32,20,'#fffaf3',14) + berry(32,38,'#fffaf3',13);
            break;
        case 'olive':
            art = stem + turn(20, fruit('M20 29C27 3 59 22 44 46C35 69 9 55 20 29Z','#96b355') + glint);
            break;
        case 'lychee':
            art = stem + berry(20,32,rose,14) + berry(44,30,'#e55a61',14) +
                berry(32,45,'#ff8187',14) + dots([[20,35],[26,32],[42,33],[33,46],[38,50]],'#c34056',2);
            break;
        case 'catnip':
            art = line('M33 58L30 15',grass,4) + herb('M32 53Q5 56 6 33Q30 29 32 53M31 39Q56 43 57 20Q33 19 31 39') +
                line('M31 53L15 41M32 39L49 27',grass,2) + berry(25,17,'#bb91e0',8) + berry(34,11,'#ceaceb',7);
            break;
        case 'pear':
            art = stem + fruit('M22 24C23 12 41 12 42 24C44 34 55 34 53 47C50 63 14 63 11 47C9 34 20 34 22 24Z', '#cbe471') +
                line('M19 43L23 37', '#fffbd2', 4) + dots([[36, 46], [42, 42], [40, 50]], '#88a341', 1.5);
            break;
        case 'lemon':
            art = herb('M42 16Q18 21 16 5Q36 2 42 16Z') +
                fruit('M8 46Q7 16 42 15Q57 6 55 22Q64 52 24 55Q5 64 8 46Z', '#ffdc54') + glint +
                dots([[41, 40], [46, 35], [44, 45]], '#dd9922', 1.7);
            break;
        case 'apple':
            art = stem + fruit('M32 20Q8 9 9 34Q16 64 33 54Q48 65 56 34Q57 9 32 20Z', rose) + glint;
            break;
        case 'lotus':
            art =
                herb('M32 55Q8 62 4 51Q31 40 60 50Q56 60 32 55Z') +
                fruit('M32 48Q12 29 32 5Q52 27 32 48Z', '#ffb0cf') +
                fruit('M32 52Q7 49 7 20Q29 26 32 44Q38 21 57 20Q57 50 32 52Z', '#fa87ad');
            break;
        case 'bamboo':
            art =
                fruit('M9 46Q12 22 36 6Q53 27 53 47Q35 65 9 46Z', '#ebc779') +
                herb('M14 33L35 44 49 30 40 53 27 52ZM21 25L37 10 39 31Z', '#a7c76e');
            break;
        case 'peachblossom':
            art = blossom(5, '#ffa5c4', '#a04e76');
            break;
    }
    const bed = fruit('M6 53Q10 42 32 44Q52 41 59 54Q34 63 6 53Z', '#ba7553') + line('M17 51h4M38 54h5', '#ffdb96');
    if (stage === 'soil') art = bed + bead(31, 44, 6, lemon, bark);
    if (stage === 'sprout') art = bed + herb('M31 47V32Q8 37 7 15Q29 14 32 28Q41 8 56 16Q55 33 34 32L35 47Z');
    if (stage === 'growing') art = bed + '<g transform="translate(8 4) scale(.76)">' + art + '</g>';
    return sprite(art, 'sg-crop');
}
