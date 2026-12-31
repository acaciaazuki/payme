/* ================= 風景、節氣與節日圖案 =================
 * 全部是靜態向量圖：只有換日或換風格時重畫一次，不做動畫，幾乎不耗資源。
 * 畫布 400×120；重要的東西畫在 y=22 以下（小視窗會裁掉最上面一點）。
 */
const RED = '#a8605a', ROSE = '#c98d8a', GOLD = '#cdaa66', SAGE = '#8a9c7f', BLUE = '#6f8a9e', CREAM = '#f3ead9', PLUM = '#8a6b7f', ORANGE = '#c78560', DARK = '#3a3338';

const disc = (x, y, r, cls = 'sun') => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
const move = (kind, inner, i = 0) => `<g class="m ${kind}" style="animation-delay:-${((i * 14) % 70) / 10}s">${inner}</g>`;
const shape = (d, cls) => `<path class="${cls}" d="${d}"/>`;
const fill = (d, color) => `<path fill="${color}" d="${d}"/>`;
const line = (d, color, width = 1.2) => `<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" d="${d}"/>`;
const dots = (list, color, kind) => list.map(([x, y, r], i) => { const dot = `<circle cx="${x}" cy="${y}" r="${r}" ${color ? `fill="${color}"` : 'class="bit"'}/>`; return kind ? move(kind, dot, i) : dot; }).join('');
/* 在多個位置放同一個形狀：[x, y, 大小, 角度, 顏色] */
const put = (list, draw, kind) => list.map(([x, y, s = 1, r = 0, c], i) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${kind ? move(kind, draw(c), i) : draw(c)}</g>`).join('');

/* ---------- 地形（最前面那一層一定是金額區的底色） ---------- */
const FRONT = shape('M0 110c100-10 222 8 400-7v17H0z', 'front');
const HILLS = shape('M0 90C60 64 122 66 182 82S300 68 400 66v54H0z', 'far') + shape('M0 98c70-14 132 12 212 3s130-14 188-7v26H0z', 'mid') + FRONT;
const RIDGE = shape('M0 86c50-28 98-32 152-8s116-14 180-8c28 3 46 10 68 4v46H0z', 'far') + shape('M0 101c60-22 128-8 196 2s128-24 204-10v27H0z', 'mid') + FRONT;
const PEAKS = shape('M0 98l66-45q8-5 16 0l60 38 72-52q10-7 20 1l84 57 42-25q7-4 14 0l26 17v31H0z', 'far') + shape('M0 103c46-17 92-19 140-7s122-13 180-8c32 3 58 12 80 8v24H0z', 'mid') + FRONT;
const WATER = '<rect class="far" y="76" width="400" height="44"/>' + move('wave', shape('M0 98q50-7 100 0t100 0t100 0t100 0t100 0v22H0z', 'mid')) + shape('M0 110q50-6 100 0t100 0t100 0t100 0v10H0z', 'front');
const CITY = shape('M0 120V72h26V56h22v24h18V44h26v24h20v-8h18v24h26V38h14v-9h4v9h14v36h26V54h26v28h22V48h30v22h18v-8h26v24h22V58h26v18h16v44z', 'far')
  + shape('M0 120V96h34V82h24v18h38V80h28v16h46v-8h26v14h34V80h22v18h48V86h30v14h38v-9h32v29z', 'mid');
const WINDOWS = `<g class="bit">${[[33, 62], [40, 70], [73, 52], [81, 52], [73, 62], [162, 46], [178, 58], [162, 66], [222, 62], [230, 70], [270, 56], [280, 56], [270, 66], [365, 66], [373, 74], [105, 86], [114, 86], [236, 88], [306, 92], [314, 92], [42, 90]].map(([x, y], i) => { const win = `<path d="M${x} ${y}h3v4h-3z"/>`; return i % 3 ? win : move('twinkle', win, i); }).join('')}</g>`;
const STREET = shape('M0 111h400v9H0z', 'front');
const REFLECT = shape('M268 81h58v2h-58zM282 88h32v2h-32zM262 95h44v2h-44z', 'sun');

/* ---------- 小元件（原點在中心） ---------- */
const petalD = 'M0 0C-5-3-7-9-2.5-12L0-10l2.5-2C7-9 5-3 0 0z';
const petal = (c) => (c ? fill(petalD, c) : shape(petalD, 'bit'));
const blossom = (c) => [0, 72, 144, 216, 288].map((a) => `<g transform="rotate(${a})">${petal(c)}</g>`).join('') + `<circle r="2.4" fill="#b9848a"/>`;
const plum = (c = '#c9848f') => [0, 72, 144, 216, 288].map((a) => `<circle transform="rotate(${a})" cy="-5" r="4.2" fill="${c}"/>`).join('') + `<circle r="2" fill="${CREAM}"/>`;
const ginkgo = (c = GOLD) => fill('M0 5C-3 2-9 1-14-4-11-11-6-13-1.5-12L0-5l1.500-7C6-13 11-11 14-4 9 1 3 2 0 5z', c) + fill('M-.8 4C-.6 9 0 12 2 16l1.300-.700C1.500 11 .9 8 .8 4z', c);
const dry = (c) => fill('M0-9c6 5 6 13 0 18-6-5-6-13 0-18z', c) + line('M0-4v17', c, 0.9);
const drop = (c = '#ffffff') => fill('M0-7C3-2 4.500 0 4.500 2.500a4.500 4.500 0 0 1-9 0C-4.500 0-3-2 0-7z', c);
const frost = (c = '#ffffff') => line('M0-7V7M-6-3.500L6 3.500M-6 3.500L6-3.500M-2-6L0-4l2-2M-2 6L0 4l2 2', c, 1.1);
const sparkle = (c = CREAM) => fill('M0-8Q1.300-1.300 8 0 1.300 1.300 0 8-1.300 1.300-8 0-1.300-1.300 0-8z', c);
const heart = (c = ROSE) => fill('M0 8C-8 3-11-1-11-5a5.500 5.500 0 0 1 11-1 5.500 5.500 0 0 1 11 1c0 4-3 8-11 13z', c);
const clover = (c = '#5f7a5c') => [0, 120, 240].map((a) => `<g transform="rotate(${a}) translate(0 -7) scale(.75)">${heart(c)}</g>`).join('') + line('M0 2q1 10 7 14', c, 1.8);
const egg = (c) => `<ellipse rx="10" ry="13" fill="${c}"/>` + line('M-9.500 2q4.800 4 9.500 0t9.500 0', CREAM, 1.6);
const pumpkin = (c = ORANGE) => `<ellipse cx="-8" rx="10" ry="12" fill="${c}" opacity=".85"/><ellipse cx="8" rx="10" ry="12" fill="${c}" opacity=".85"/><ellipse rx="10" ry="13" fill="${c}"/>` + line('M0-13q0-6 5-8', '#6d7355', 3);
const bat = (c = '#241f2b') => fill('M0-2l2-3 1 3q5-5 13-3-4 3-3 8-4-3-7 1-3-3-6 3-3-6-6-3-3-4-7-1 1-5-3-8 8-2 13 3l1-3z', c);
const lantern = (c = RED) => line('M0-34v18', GOLD, 1) + fill('M-7-17h14v4h-14zM-7 12h14v4h-14z', GOLD) + `<ellipse rx="15" ry="13" fill="${c}"/>` + line('M0-13v26M-8-11q-7 11 0 22M8-11q7 11 0 22', '#e6c98f', 0.8) + line('M0 16v7M-3 16l-1 7M3 16l1 7', GOLD, 1);
const skyLantern = (c = '#e6b880') => fill('M-10-9Q0-17 10-9L7 11H-7z', c) + fill('M-7 11H7L5 14H-5z', ORANGE);
const bauble = ([c, drop_]) => line(`M0 ${-drop_}V-12`, CREAM, 0.7) + fill('M-3.500-13h7v4h-7z', GOLD) + `<circle r="11" fill="${c}"/>` + line('M-10 1q10 6 20 0', CREAM, 1);
const firework = (c = GOLD) => Array.from({ length: 12 }, (_, i) => `<g transform="rotate(${i * 30})">${line('M0-8v-13', c, 1.4)}<circle cy="-25" r="1.3" fill="${c}"/></g>`).join('') + `<circle r="2" fill="${c}"/>`;
const zongzi = () => line('M0-30v18', CREAM, 0.8) + fill('M0-13Q2-13 12 8 13 11 9 11H-9q-4 0-3-3Q-2-13 0-13z', '#7f9470') + line('M-8 2l15 7M7 0L-8 9', GOLD, 1);
const lotusFloat = (c = ROSE) => fill('M0-16q4 6 0 11-4-5 0-11z', '#f2cf84') + line('M0-5v5', CREAM, 1.6) + fill('M0 6Q-8 4-6-6 0-2 0 6zM0 6Q8 4 6-6 0-2 0 6zM0 7Q-13 8-15-1-5-1 0 7zM0 7Q13 8 15-1 5-1 0 7z', c);
const diya = () => move('twinkle', fill('M0-17q5 7 0 11-5-4 0-11z', '#f2cf84')) + fill('M-13-5h26q-3 11-13 11T-13-5z', ORANGE) + line('M-13-5h26', CREAM, 1);
const marigold = (c = '#d39a55') => Array.from({ length: 10 }, (_, i) => `<circle transform="rotate(${i * 36})" cy="-8" r="4" fill="${c}"/>`).join('') + `<circle r="6.500" fill="#b9773f"/><circle r="2.500" fill="${c}"/>`;
const flower = (c = ROSE) => line('M0 6q-2 14 2 30', '#7f9470', 1.6) + fill('M1 24q9-9 13-8-3 9-13 10z', '#7f9470') + Array.from({ length: 8 }, (_, i) => `<circle transform="rotate(${i * 45})" cy="-6" r="4.500" fill="${c}"/>`).join('') + `<circle r="5" fill="${c}"/>` + line('M-5-1q5-5 10 0M-3 3q3-3 6 0', CREAM, 0.8);
const carp = (c) => fill('M-30-9Q-4-15 22-7L32-12 29 0 32 12 22 7Q-4 15-30 9z', c) + `<ellipse cx="-30" rx="3" ry="9" fill="${CREAM}"/><circle cx="-19" cy="-2" r="4" fill="${CREAM}"/><circle cx="-19" cy="-2" r="1.800" fill="${DARK}"/>` + line('M-7-7q5 7 0 14M2-8q5 8 0 16M11-7q5 7 0 14', CREAM, 0.9);
const kite = (c) => fill('M0-16L11-3 0 14-11-3z', c) + line('M0-16v30M-11-3h22', CREAM, 0.8) + line('M0 14q-8 8 0 15t-2 16', CREAM, 0.9);
const slip = (c) => line('M0-40v24', CREAM, 0.7) + fill('M-6-16h12v34H-6z', c) + line('M0-9v20', CREAM, 1);
const sprout = (c = '#e4ecd2') => line('M0 10V-3', c, 1.8) + fill('M0-2Q-12 1-12-10 0-11 0-2zM0-3Q1-15 13-14 13-3 0-3z', c);
const grain = (c = '#e3c988') => line('M0 24Q-2 6 2-10', c, 1.4) + [-10, -3, 4, 11].map((y) => `<ellipse cx="-3" cy="${y}" rx="2.200" ry="4.500" transform="rotate(-28 -3 ${y})" fill="${c}"/><ellipse cx="4" cy="${y}" rx="2.200" ry="4.500" transform="rotate(28 4 ${y})" fill="${c}"/>`).join('') + `<ellipse cx="2" cy="-16" rx="2.200" ry="5" fill="${c}"/>`;
const lotus = () => `<ellipse cy="9" rx="22" ry="6" fill="${SAGE}"/>` + fill('M0 7Q-7-2 0-14 7-2 0 7zM0 8Q-13 6-14-7-3-4 0 8zM0 8Q13 6 14-7 3-4 0 8z', '#e8c3c3');
const cloud = (c = '#ffffff') => fill('M-28 8a9 9 0 0 1 4-17 14 14 0 0 1 25-4 11 11 0 0 1 18 7 8 8 0 0 1 3 14z', c);
const birds = (c = CREAM) => line('M0 0q6-6 11 0q5-6 11 0M34-12q4-4 7 0q3-4 7 0', c, 1.4);
const bowl = () => fill('M-30 0h60q-5 24-30 24T-30 0z', '#e9e2d4') + line('M-30 0h60M-24 9h48', BLUE, 1.6) + `<circle cx="-14" cy="-3" r="8" fill="#fbf6ec"/><circle cx="3" cy="-6" r="8" fill="#e3b3b3"/><circle cx="17" cy="-2" r="7.500" fill="#fbf6ec"/>` + line('M-10-18q-6-7 0-13M10-18q6-7 0-13', CREAM, 1.2);
const boat = () => fill('M-78-2Q-70 14-48 14H48Q70 14 80-10 70 0 52 1H-52Q-68 0-84-12-84-6-78-2z', RED) + line('M-48 7H48', GOLD, 1.4) + [-32, -14, 4, 22, 38].map((x) => `<circle cx="${x}" cy="-8" r="4" fill="${DARK}"/>` + line(`M${x} -4v6M${x} -1L${x - 9} 20`, DARK, 1.8)).join('') + `<circle cx="-84" cy="-13" r="4" fill="${GOLD}"/>`;
const rabbit = (c) => `<ellipse cy="8" rx="11" ry="9" fill="${c}"/><circle cx="8" cy="-3" r="6.500" fill="${c}"/><ellipse cx="4" cy="-15" rx="2.600" ry="9" transform="rotate(-20 4 -15)" fill="${c}"/><ellipse cx="11" cy="-15" rx="2.600" ry="9" transform="rotate(8 11 -15)" fill="${c}"/><circle cx="-11" cy="10" r="3.500" fill="${c}"/>`;
const rain = () => [[30, 30], [66, 52], [98, 24], [132, 44], [166, 26], [196, 56], [228, 34], [262, 50], [346, 28], [374, 52], [48, 70], [150, 70]].map(([x, y], i) => move('rain', line(`M${x} ${y}l-5 13`, '#ffffff', 1.3), i)).join('');
const snowfall = () => dots([[22, 28, 1.8], [58, 46, 1.2], [94, 24, 2.2], [128, 58, 1.4], [160, 32, 1.8], [188, 68, 1.1], [204, 22, 1.3], [252, 52, 2], [268, 28, 1.2], [292, 66, 1.5], [356, 56, 1.9], [380, 26, 1.3], [36, 66, 1.4], [118, 36, 1]], '#ffffff', 'fall');
const stars = () => dots([[30, 28, 1], [108, 34, 0.8], [140, 22, 1.2], [232, 30, 0.9], [276, 24, 0.7], [372, 36, 1], [64, 44, 0.7], [204, 42, 1]], CREAM, 'twinkle');
const sun = (x, y, r) => move('glow', disc(x, y, r));
const crescent = (x, y) => move('glow', disc(x, y, 15) + disc(x + 7, y - 5, 13.5, 'sky'));

/* ---------- 四季（和夜） ---------- */
const SEASON_ART = {
  spring: () => sun(312, 50, 24) + HILLS
    + line('M-6 20C28 24 54 38 86 35s30-10 50-7', '#8a7370', 2.2) + line('M52 33c6 14 16 18 28 22', '#8a7370', 1.3)
    + put([[86, 35, 1.15, 8], [42, 30, 0.85, 30], [81, 56, 0.75, -14], [137, 28, 0.62, 20]], () => blossom(), 'sway')
    + put([[164, 52, 0.8, 115], [196, 34, 0.65, -40], [226, 72, 0.75, 70], [252, 42, 0.55, 150], [132, 70, 0.6, -110]], () => petal(), 'drift'),
  summer: () => sun(296, 76, 40) + '<rect class="far" y="76" width="400" height="44"/>' + REFLECT
    + move('bob', shape('M94 40v33H72zM98 50v23h13z', 'bit') + shape('M68 76h48l-7 6H76z', 'front')) + put([[168, 40]], () => birds(), 'fly')
    + move('wave', shape('M0 98q50-7 100 0t100 0t100 0t100 0t100 0v22H0z', 'mid')) + shape('M0 110q50-6 100 0t100 0t100 0t100 0v10H0z', 'front'),
  autumn: () => sun(300, 62, 31) + RIDGE
    + put([[56, 36, 1.15, -28], [106, 60, 0.9, 40], [152, 32, 0.7, 68, RED], [206, 50, 0.95, -52], [30, 70, 0.65, 16, RED], [246, 28, 0.6, 26]], (c) => ginkgo(c || GOLD), 'drift'),
  winter: () => sun(322, 40, 17) + PEAKS + snowfall(),
  night: () => stars() + crescent(326, 36) + CITY + WINDOWS + STREET,
};

/* ---------- 節氣：疊在四季風景上 ---------- */
const sprouts = () => put([[58, 90, 1.2], [96, 97, 0.9, 10], [150, 88, 1, -8], [352, 82, 0.8]], () => sprout(), 'sway');
const rays = () => Array.from({ length: 9 }, (_, i) => `<g transform="translate(296 76) rotate(${(i - 4) * 22.5})">${move('twinkle', line('M0-48v-11', '#f4dc9c', 2.4), i)}</g>`).join('');
const grains = () => put([[44, 80, 1, -10], [66, 76, 1.15, 4], [88, 84, 0.9, 14]], () => grain(), 'sway');
const dew = () => put([[60, 40, 1], [112, 62, 0.75], [158, 34, 0.6], [206, 58, 0.9], [250, 38, 0.55]], () => drop(), 'twinkle');
const frosts = () => put([[54, 40, 1.3], [112, 62, 0.8], [168, 36, 1], [222, 62, 0.65], [262, 34, 0.75]], () => frost(), 'twinkle');
const plums = () => line('M-6 40C24 44 46 30 74 36s34-4 48-12', '#5d4a4c', 2) + line('M50 34q8 18 26 22', '#5d4a4c', 1.2) + put([[74, 36, 1], [34, 42, 0.8], [76, 56, 0.75], [120, 25, 0.7]], () => plum(), 'sway');
const TERM_ART = {
  立春: sprouts, 雨水: rain, 驚蟄: () => move('twinkle', line('M168 24l-12 24h11l-10 24', '#fdf3c4', 2)) + sprouts(), 春分: () => '',
  清明: rain, 穀雨: () => rain() + grains(),
  立夏: () => put([[176, 92, 1], [226, 100, 0.75]], lotus), 小滿: grains, 芒種: grains, 夏至: rays, 小暑: () => put([[176, 92, 1.1]], lotus), 大暑: rays,
  立秋: () => put([[60, 34, 0.9, -30], [128, 56, 0.7, 45], [190, 32, 0.6, 70]], () => ginkgo(), 'drift'), 處暑: () => `<g opacity=".7">${put([[92, 48, 0.9], [196, 34, 0.6]], () => cloud(), 'fly')}</g>`, 白露: dew, 秋分: () => '',
  寒露: dew, 霜降: frosts,
  立冬: frosts, 小雪: () => put([[80, 40, 0.7], [180, 56, 0.55]], () => frost(), 'fall'), 大雪: () => snowfall() + put([[80, 44, 1], [180, 58, 0.8]], () => frost(), 'fall'),
  冬至: () => put([[134, 90, 1]], bowl), 小寒: plums, 大寒: plums,
};

/* ---------- 節日：colors 依序是 天空、遠景、中景、太陽月亮、亮點、金額區底色 ---------- */
const fireworks = (colors) => stars() + put([[88, 50, 1, 0, colors[0]], [210, 40, 0.8, 15, colors[1]], [318, 54, 1.15, 0, colors[2]]], firework, 'burst') + CITY + WINDOWS + STREET;
const FESTIVALS = {
  newyear: { name: '元旦', colors: ['#343a50', '#474f69', '#2d3245', '#efe6c9', '#e0c58b', '#262a3b'], draw: () => fireworks([GOLD, '#e8c3c3', '#a9c4cf']) },
  shogatsu: { name: '日本正月', colors: ['#e8d3c6', '#8d9bb0', '#6d7c90', '#c4766a', '#f8f3ec', '#3f4d61'], draw: () => sun(132, 68, 30)
    + shape('M118 112L214 40q10-7 20 0l96 72z', 'far') + shape('M189 59l25-19q10-7 20 0l25 19-12-4-9 9-13-10-12 10-11-9z', 'bit')
    + put([[52, 44]], () => birds(DARK)) + shape('M0 108c100-12 200 6 400-4v16H0z', 'front') },
  cnyEve: { name: '除夕', colors: ['#9e5d57', '#8a4e4a', '#763f3e', '#e6c98f', '#f2e3c6', '#5c3433'], draw: () => FESTIVALS.cny.draw() },
  cny: { name: '春節', colors: ['#a5625a', '#8f514c', '#7a423f', '#e6c98f', '#f2e3c6', '#5f3534'], draw: () => HILLS
    + put([[70, 52, 1, 0, '#d9a06f'], [128, 68, 1.25, 0, '#7c3a3a'], [284, 56, 1.1, 0, '#d9a06f'], [342, 72, 0.9, 0, '#7c3a3a']], lantern, 'sway')
    + put([[206, 56, 1], [178, 34, 0.5], [236, 80, 0.6]], () => sparkle('#f2d999'), 'twinkle') },
  lantern: { name: '元宵節', colors: ['#3b405a', '#4f5575', '#383d56', '#f0d9a6', '#e6b880', '#2a2e43'], draw: () => stars() + sun(330, 42, 17) + HILLS
    + put([[60, 70, 1.2, -6], [112, 40, 0.9, 5], [168, 62, 1.4, 4], [230, 36, 0.8, -8], [274, 68, 1, 7]], () => skyLantern(), 'bob') },
  valentine: { name: '情人節', colors: ['#e3cbc9', '#cfa9ab', '#aa8087', '#f5e8e2', '#b96f74', '#76505a'], draw: () => sun(316, 48, 22) + HILLS
    + line('M82 58q-6 26 6 52M128 44q10 30-4 66', CREAM, 0.9) + put([[82, 52, 1.5, -10], [128, 37, 1.9, 8, RED], [176, 60, 0.7, 14], [210, 36, 0.55, -16, RED], [248, 66, 0.9, 10]], (c) => heart(c || '#b96f74'), 'bob') },
  hina: { name: '日本女兒節', colors: ['#edd8d6', '#ccd1b7', '#a5ae8f', '#f7efe0', '#e8b7bd', '#5f6b4f'], draw: () => sun(312, 48, 22) + HILLS
    + line('M-6 24C40 40 70 24 108 40s40 2 58-8', '#8a7370', 2) + put([[108, 40, 1], [52, 33, 0.8, 30], [166, 32, 0.65, 10], [134, 58, 0.55], [78, 60, 0.6, 20]], () => blossom('#d98e9b'), 'sway') },
  patrick: { name: '聖派翠克節', colors: ['#d5ddcc', '#a9b99c', '#7f957a', '#ecdfae', '#5f7a5c', '#425944'], draw: () => sun(310, 52, 24) + HILLS
    + put([[62, 66, 1.5, -12], [112, 44, 1, 20], [166, 70, 1.15, 8], [216, 40, 0.8, -24], [256, 72, 0.7, 14]], () => clover(), 'sway') },
  easter: { name: '復活節', colors: ['#dbe0e2', '#c3cdb4', '#98a887', '#f5ebd2', '#ffffff', '#596649'], draw: () => sun(318, 46, 22) + HILLS
    + put([[70, 88, 1.1, -12, ROSE], [106, 92, 0.95, 8, BLUE], [142, 84, 1.3, -3, GOLD], [182, 94, 0.9, 16, PLUM], [346, 88, 0.85, -10, ROSE]], egg, 'sway')
    + put([[60, 40, 0.9], [222, 52, 0.7]], () => blossom('#ffffff'), 'sway') },
  children: { name: '兒童節', colors: ['#cddcdf', '#bcc9ae', '#93a483', '#f3dfa9', '#ffffff', '#55684e'], draw: () => sun(330, 46, 20) + HILLS
    + put([[84, 48, 1.1, -14, RED], [164, 40, 0.85, 12, GOLD], [242, 56, 1, -8, BLUE]], kite, 'bob') + put([[298, 34, 0.6]], () => cloud(), 'fly') },
  songkran: { name: '泰國潑水節', colors: ['#c2d9da', '#84abb0', '#5d8891', '#f0d59a', '#ffffff', '#38606b'], draw: () => sun(70, 48, 20)
    + fill('M262 98v-12l12-8v-14l8-8 3-22 3 22 8 8v14l12 8v12zM326 98v-8l8-6V74l5-6 2-15 2 15 5 6v10l8 6v8z', GOLD) + WATER
    + line('M118 98Q150 26 196 82M132 98Q170 44 206 90M106 98Q116 48 150 52', '#ffffff', 1.4) + put([[150, 34, 0.9, 30], [186, 46, 0.7, -20], [126, 46, 0.6, -40], [214, 70, 0.8, -30], [98, 62, 0.65, -50], [236, 46, 0.5, 20]], () => drop(), 'twinkle') },
  kodomo: { name: '兒童節（日韓）', colors: ['#d0dee1', '#b3c3ae', '#8a9d86', '#f3dfa9', '#ffffff', '#4d6255'], draw: () => sun(328, 44, 18) + HILLS
    + line('M70 20v96', DARK, 1.8) + `<circle cx="70" cy="20" r="3.500" fill="${GOLD}"/>` + put([[108, 34, 1, 0, '#3f4652'], [112, 60, 0.95, 3, RED], [110, 85, 0.8, -2, BLUE]], carp, 'flutter')
    + put([[228, 46, 0.7], [280, 66, 0.55]], () => cloud(), 'fly') },
  mother: { name: '母親節', colors: ['#ecdad6', '#d5bcb8', '#b79a9a', '#f6ecdc', '#ffffff', '#765659'], draw: () => sun(318, 50, 26) + HILLS
    + put([[62, 70, 1.1, -12], [92, 54, 1.35, 0, RED], [124, 72, 1.05, 14], [154, 84, 0.8, 22, RED]], (c) => flower(c || ROSE), 'sway') },
  dragon: { name: '端午節', colors: ['#d2dacd', '#90a99d', '#5f8378', '#f1dfae', '#f3ead9', '#3a574f'], draw: () => sun(322, 48, 20)
    + '<rect class="far" y="80" width="400" height="40"/>' + put([[36, 52, 1], [66, 66, 0.85]], zongzi, 'sway') + put([[196, 88, 1]], boat, 'bob')
    + move('wave', shape('M0 102q50-7 100 0t100 0t100 0t100 0t100 0v18H0z', 'mid')) + shape('M0 111q50-5 100 0t100 0t100 0t100 0v9H0z', 'front') },
  usa: { name: '美國國慶', colors: ['#2f3a55', '#46526f', '#29324a', '#efe6c9', '#e0c58b', '#232b42'], draw: () => fireworks(['#c9706a', '#f3ead9', '#86a9c4']) },
  france: { name: '法國國慶', colors: ['#3a4466', '#515c80', '#2e3652', '#efe6c9', '#e0c58b', '#272e47'], draw: () => stars()
    + put([[82, 46, 0.9, 0, '#8fb0cc'], [128, 66, 0.65, 15, '#f3ead9'], [304, 48, 1, 0, '#c9706a']], firework, 'burst')
    + line('M184 110q18-30 20-76M232 110q-18-30-20-76M192 90q16-16 32 0M197 72h22M201 52h14M208 34V22', CREAM, 1.8) + HILLS },
  tanabataJp: { name: '日本七夕', colors: ['#3f4a68', '#55617f', '#3b455f', '#f0d9a6', '#f3ead9', '#2d354c'], draw: () => stars() + crescent(342, 40) + HILLS
    + line('M-4 28Q200 52 404 22', CREAM, 0.8) + put([[60, 74, 0.9, 4, ROSE], [112, 80, 1, -5, GOLD], [168, 84, 0.85, 3, SAGE], [232, 80, 0.95, -4, BLUE], [286, 74, 0.85, 5, PLUM]], slip, 'sway') + put([[194, 42, 1], [92, 46, 0.5]], () => sparkle(), 'twinkle') },
  qixi: { name: '七夕', colors: ['#3a3f5e', '#505678', '#383d5a', '#f3dfa9', '#f3ead9', '#2a2e47'], draw: () => stars()
    + `<path fill="none" stroke="#f3ead9" stroke-width="16" stroke-linecap="round" opacity=".12" d="M-10 96Q180 20 410 34"/>`
    + dots([[50, 74, 1.2], [78, 66, 0.8], [112, 56, 1.4], [142, 50, 0.9], [180, 46, 1], [222, 40, 1.3], [262, 38, 0.8], [306, 32, 1.1], [344, 38, 0.9]], CREAM)
    + HILLS + line('M96 90Q200 40 304 82', '#e6c98f', 1.6) + put([[96, 82, 1.2], [304, 74, 1.2]], () => sparkle('#f7e3ad'), 'twinkle') + put([[200, 44, 0.9]], () => heart(ROSE), 'bob') },
  ghost: { name: '中元節', colors: ['#3d4458', '#343c52', '#2b3247', '#e9e0c6', '#e6b880', '#222838'], draw: () => stars() + sun(328, 42, 16) + WATER
    + put([[70, 82, 0.9], [134, 94, 1.15], [208, 80, 0.7], [262, 98, 1]], () => lotusFloat('#cbb6bd'), 'bob') },
  father: { name: '父親節', colors: ['#d7ddd9', '#9caeb0', '#728a90', '#e6c294', '#ffffff', '#3f545c'], draw: () => sun(196, 56, 24) + PEAKS + put([[60, 42]], () => birds(DARK), 'fly') },
  moon: { name: '中秋節（韓國秋夕）', colors: ['#3c4262', '#555b7c', '#3a3f5b', '#f4e6b8', '#f3ead9', '#2b2f48'], draw: () => stars() + sun(280, 56, 36)
    + put([[276, 58, 1.2]], () => rabbit('#d9c48c')) + put([[232, 84, 1], [346, 40, 0.65]], () => cloud('#7a809f'), 'fly') + HILLS
    + put([[70, 52, 0.5], [106, 36, 0.35], [130, 64, 0.4]], () => blossom('#e3c583'), 'drift') },
  hangul: { name: '韓國韓文日', colors: ['#e5ded1', '#c6bcae', '#a39a90', '#c4766a', '#ffffff', '#4a4d5b'], draw: () => sun(322, 50, 22) + RIDGE
    + [['ㅎ', 56, 66, 40, '#4a4d5b'], ['ㅏ', 104, 52, 34, RED], ['ㄴ', 140, 74, 30, SAGE], ['ㄱ', 182, 56, 38, BLUE], ['ㅡ', 220, 72, 34, PLUM], ['ㄹ', 258, 54, 30, ORANGE]]
      .map(([t, x, y, size, c], i) => move('bob', `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" fill="${c}" font-family="'Malgun Gothic','Apple SD Gothic Neo',sans-serif">${t}</text>`, i)).join('') },
  double10: { name: '國慶日', colors: ['#384360', '#4c5878', '#303950', '#efe6c9', '#e0c58b', '#283048'], draw: () => fireworks(['#d98a80', GOLD, '#f3ead9']) },
  halloween: { name: '萬聖節', colors: ['#5d5069', '#4a3f56', '#3f364a', '#dc9c6c', '#f2cf84', '#342c3d'], draw: () => sun(292, 54, 30) + HILLS
    + put([[268, 46, 0.9, -10], [318, 62, 0.65, 14], [196, 36, 0.75, 6], [136, 58, 0.5, -16]], () => bat(), 'bob')
    + put([[62, 94, 1.1], [98, 98, 0.8, 6], [356, 94, 0.9, -5]], () => pumpkin()) },
  muertos: { name: '墨西哥亡靈節', colors: ['#4c3b52', '#5f4a63', '#46364c', '#f2cf84', '#f3ead9', '#392b40'], draw: () => stars() + HILLS
    + line('M-4 24Q100 46 200 30T404 26', CREAM, 0.8) + [[26, 30, ROSE], [66, 36, GOLD], [106, 37, SAGE], [146, 33, BLUE], [186, 29, ORANGE], [226, 30, ROSE], [266, 34, GOLD], [306, 34, SAGE], [346, 30, BLUE]]
      .map(([x, y, c]) => fill(`M${x} ${y}h26v20l-4.300-4-4.400 4-4.300-4-4.300 4-4.400-4-4.300 4zM${x + 13} ${y + 4}l5 5-5 5-5-5z`, c).replace('<path', '<path fill-rule="evenodd"')).join('')
    + put([[62, 88, 1.1], [92, 98, 0.8], [318, 90, 0.9], [346, 84, 1.15]], () => marigold(), 'glow') },
  thanksgiving: { name: '感恩節', colors: ['#e3d0b3', '#c19f7c', '#99765d', '#c07c60', '#f3ead9', '#66493b'], draw: () => sun(304, 58, 30) + RIDGE
    + put([[40, 82, 1.1, -14], [58, 80, 1.25, 2], [78, 86, 1, 16]], () => grain('#b8903f')) + put([[124, 94, 1.35], [164, 99, 0.9, 4, '#b9806b'], [94, 102, 0.75, -6, GOLD]], (c) => pumpkin(c || ORANGE))
    + put([[190, 40, 0.9, -30, RED], [232, 62, 0.7, 48, GOLD], [130, 46, 0.65, 70, ORANGE]], (c) => dry(c), 'drift') },
  xmasEve: { name: '平安夜', colors: ['#44595c', '#dfe4e3', '#a3b3b0', '#f0e2b6', '#ffffff', '#2f4447'], draw: () => FESTIVALS.xmas.draw() },
  xmas: { name: '聖誕節', colors: ['#4b5f61', '#e1e5e4', '#a6b5b2', '#f0e2b6', '#ffffff', '#31474a'], draw: () => snowfall() + HILLS
    + put([[58, 58, 1, 0, [RED, 62]], [98, 42, 0.75, 0, [GOLD, 62]], [134, 68, 1.2, 0, ['#c9a3a1', 62]], [296, 50, 0.9, 0, ['#9db09a', 62]], [338, 66, 1.1, 0, [RED, 62]]], bauble, 'sway')
    + put([[216, 46, 1.9]], () => sparkle('#f4e3ab'), 'twinkle') + put([[246, 66, 0.6], [190, 70, 0.45]], () => sparkle(), 'twinkle') },
  countdown: { name: '跨年夜', colors: ['#2f3148', '#434663', '#2a2c41', '#efe6c9', '#e0c58b', '#232437'], draw: () => fireworks(['#c3b0d0', GOLD, '#e8b9a6']) },
  loy: { name: '泰國水燈節', colors: ['#303c58', '#2f4a62', '#253a50', '#f4e6b8', '#f2cf84', '#1f2f42'], draw: () => stars() + sun(320, 44, 19) + WATER
    + put([[92, 42, 0.8, -6], [150, 56, 0.55, 8], [222, 34, 0.65, -4]], () => skyLantern(), 'bob') + put([[64, 88, 1], [156, 96, 1.2], [250, 86, 0.85]], () => lotusFloat(), 'bob') },
  diwali: { name: '印度排燈節', colors: ['#4a3552', '#5f4462', '#44324a', '#f2cf84', '#f3ead9', '#35263d'], draw: () => stars() + HILLS
    + put([[120, 48, 0.9, 0, '#e3a070'], [268, 42, 0.75, 15, '#e8b9a6']], firework, 'burst')
    + put([[50, 90, 0.9], [106, 95, 1.1], [168, 92, 1], [232, 96, 1.15], [294, 91, 0.95], [350, 94, 1]], diya) },
};

/* ---------- 今天是什麼節日 ---------- */
/*
 * 農曆節日的國曆日期，依序是春節、元宵、端午、七夕、中元、中秋。
 * 瀏覽器內建的農曆偶爾差一天（例如 2027 年春節），所以 2026–2035 年直接列出，其他年份才用內建的。
 */
const LUNAR_DATES = { 2026: '0217 0303 0619 0819 0827 0925', 2027: '0206 0220 0609 0808 0816 0915', 2028: '0126 0209 0528 0826 0903 1003', 2029: '0213 0227 0616 0816 0824 0922', 2030: '0203 0217 0605 0805 0813 0912', 2031: '0123 0206 0624 0824 0901 1001', 2032: '0211 0225 0612 0812 0820 0919', 2033: '0131 0214 0601 0801 0809 0908', 2034: '0219 0305 0620 0820 0828 0927', 2035: '0208 0222 0610 0810 0818 0916' };
const LUNAR_KEYS = ['cny', 'lantern', 'dragon', 'qixi', 'ghost', 'moon'];
const LUNAR = { 115: 'lantern', 505: 'dragon', 707: 'qixi', 715: 'ghost', 815: 'moon' };
const lunarFormat = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric' });
function lunarOf(date) {
  const parts = lunarFormat.formatToParts(date);
  const month = parts.find((p) => p.type === 'month').value;
  return { month: parseInt(month, 10), day: Number(parts.find((p) => p.type === 'day').value), leap: /\D/.test(month) };
}
function lunarFestival(date) {
  const year = date.getFullYear(), row = LUNAR_DATES[year];
  if (row) {
    const list = row.split(' ').map((v) => new Date(year, Number(v.slice(0, 2)) - 1, Number(v.slice(2))));
    const fromNewYear = Math.round((date - list[0]) / 86400000);
    if (fromNewYear === -1) return 'cnyEve';
    if (fromNewYear >= 0 && fromNewYear < 5) return 'cny';
    return LUNAR_KEYS[list.findIndex((d, i) => i && d.getTime() === date.getTime())] || '';
  }
  const tomorrow = lunarOf(new Date(year, date.getMonth(), date.getDate() + 1));
  if (tomorrow.month === 1 && tomorrow.day === 1 && !tomorrow.leap) return 'cnyEve';
  const lunar = lunarOf(date);
  if (lunar.leap) return '';
  if (lunar.month === 1 && lunar.day <= 5) return 'cny';
  return LUNAR[lunar.month * 100 + lunar.day] || '';
}

/* 這兩個節日依各國曆法而定，只能逐年填（月*100+日） */
const BY_YEAR = { 2026: { 1108: 'diwali', 1124: 'loy' }, 2027: { 1029: 'diwali', 1114: 'loy' } };
const FIXED = {
  101: 'newyear', 102: 'shogatsu', 103: 'shogatsu', 214: 'valentine', 303: 'hina', 317: 'patrick', 404: 'children',
  413: 'songkran', 414: 'songkran', 415: 'songkran', 505: 'kodomo', 704: 'usa', 707: 'tanabataJp', 714: 'france', 808: 'father',
  1009: 'hangul', 1010: 'double10', 1031: 'halloween', 1101: 'muertos', 1102: 'muertos', 1224: 'xmasEve', 1225: 'xmas', 1231: 'countdown',
};

function easterKey(year) {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return Math.floor(n / 31) * 100 + (n % 31) + 1;
}
function festivalOn(date) {
  const lunar = lunarFestival(date);
  if (lunar) return lunar;
  const month = date.getMonth() + 1, day = date.getDate(), key = month * 100 + day, week = date.getDay();
  if (month === 5 && week === 0 && day >= 8 && day <= 14) return 'mother';
  if (month === 11 && week === 4 && day >= 22 && day <= 28) return 'thanksgiving';
  if (key === easterKey(date.getFullYear())) return 'easter';
  return BY_YEAR[date.getFullYear()]?.[key] || FIXED[key] || '';
}

/* ---------- 節氣：用太陽黃經推算（以台灣時間分日），任何年份都適用 ---------- */
const TERMS = ['春分', '清明', '穀雨', '立夏', '小滿', '芒種', '夏至', '小暑', '大暑', '立秋', '處暑', '白露', '秋分', '寒露', '霜降', '立冬', '小雪', '大雪', '冬至', '小寒', '大寒', '立春', '雨水', '驚蟄'];
function termIndex(ms) {
  const n = ms / 86400000 + 2440587.5 - 2451545;
  const g = (357.528 + 0.9856003 * n) * Math.PI / 180;
  const longitude = 280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g);
  return Math.floor((((longitude % 360) + 360) % 360) / 15);
}
/* 這一天交什麼節氣；沒有就回傳空字串 */
function termOn(date) {
  const start = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - 8 * 3600000;
  const after = termIndex(start + 86400000);
  return termIndex(start) === after ? '' : TERMS[after];
}
function solarTerm(today) {
  const step = (n) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
  let back = 0, ahead = 1;
  while (back < 20 && !termOn(step(-back))) back += 1;
  while (ahead < 20 && !termOn(step(ahead))) ahead += 1;
  return { name: termOn(step(-back)), isToday: back === 0, next: termOn(step(ahead)), nextDate: step(ahead) };
}
