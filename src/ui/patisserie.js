// Layer geometry belongs to the game. Drawing is fitted inside its hit area.
function sponge(index) {
    const [jam, crumb] = [
        ['#df627a', '#ffcf94'],
        ['#8f5b51', '#e9a372'],
        ['#668f6e', '#d0db86'],
        ['#9e74bc', '#f3bfe6'],
    ][index % 4];
    const cake =
        brush('M2 4H158V20H2Z', crumb, '#844250', 1.4) +
        brush('M3 10H157V15H3Z', jam) +
        brush('M3 10H157V12H3Z', '#fffcdb');
    const frosting = brush(
        'M1 6Q2 1 7 1H153Q159 1 159 6V9Q150 6 141 10Q130 4 118 9T96 8Q90 15 83 8T59 9Q50 4 33 10Q25 14 20 9T1 10Z',
        '#fffbea',
        '#b96671',
        1.2,
    );
    const top = Array.from({ length: 12 }, (_, i) =>
        brush(
            'M' + (8 + i * 12.5) + ' 4l3 ' + (i % 2 ? 2 : -2),
            'none',
            ['#f06e85', '#edb046', '#9f85c4', '#7eb49b'][i % 4],
            2.4,
        ),
    ).join('');
    return sprite(cake + frosting + top, 'sg-slice', 160, 22, true);
}
function patisserieSky() {
    function cloud(x, y, k) {
        return (
            '<g transform="translate(' +
            x +
            ' ' +
            y +
            ') scale(' +
            k +
            ')">' +
            brush('M0 37Q0 13 29 18C36-12 83-5 85 21Q112 13 120 39Q60 47 0 37Z', '#fffaf1', '#fff5f5', 3) +
            '</g>'
        );
    }
    const stripes = Array.from(
        { length: 12 },
        (_, i) =>
            '<path d="M' +
            i * 30 +
            ' 0h30v26a15 15 0 0 1-30 0Z" fill="' +
            (i % 2 ? '#fff6dc' : '#ee8b9c') +
            '" stroke="#ae6374" stroke-width="1.3"/>',
    ).join('');
    const sun =
        bead(273, 104, 42, '#ffe6b6', '#ffb28c', 3) +
        bead(262, 108, 2.5, '#965055') +
        bead(282, 108, 2.5, '#965055') +
        brush('M267 113q5 7 10 0', 'none', '#965055', 2) +
        bead(255, 114, 4, '#ffa594') +
        bead(289, 114, 4, '#ffa594');
    const bunting =
        brush('M-4 76 Q160 187 364 62', 'none', '#bb8396', 2) +
        [
            [33, 93],
            [71, 105],
            [111, 115],
            [153, 121],
            [193, 120],
            [235, 113],
            [277, 102],
            [320, 86],
        ]
            .map(([x, y], i) =>
                brush(
                    'M' + x + ' ' + y + 'l22 ' + (3 - i) + '-10 20Z',
                    ['#ffacb4', '#fdf0b1', '#aff6e6'][i % 3],
                    '#b996a3',
                    1.2,
                ),
            )
            .join('');
    const town = Array.from({ length: 9 }, (_, i) => {
        const y = 460 - (i % 4) * 12;
        return (
            '<g transform="translate(' +
            (i * 45 - 18) +
            ' ' +
            y +
            ')">' +
            brush('M0 15H43V130H0Z', ['#ffe0b7', '#edb3c1', '#f5ccd1'][i % 3], '#d68c9c', 2) +
            brush('M-2 18L21 -8 46 18Z', '#cf8095', '#bd657d', 2) +
            brush('M7 28h10v13H7ZM26 28h10v13H26Z', '#fff1b9', '#cf8997', 2) +
            '</g>'
        );
    }).join('');
    return sprite(
        stripes +
            sun +
            cloud(-32, 136, 0.94) +
            cloud(288, 150, 0.83) +
            cloud(81, 77, 0.5) +
            bunting +
            twinkle(64, 210, 11) +
            twinkle(92, 194, 5) +
            twinkle(298, 284, 12) +
            twinkle(314, 305, 6) +
            twinkle(226, 209, 8) +
            brush('M0 393Q60 343 157 429T360 374V560H0Z', '#efb2cb') +
            town +
            brush('M0 520Q135 470 360 517V560H0Z', '#f8bdc5') +
            brush('M0 547H360V560H0Z', '#fbe0a7', '#ae6374', 2),
        'sg-bakery',
        360,
        560,
        true,
    );
}
