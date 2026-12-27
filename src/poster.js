(() => {
  // Encoded offline for https://tangyihang-jiayou.github.io/pump-ai/ (level Q).
  const qr = [
    '111111101010010111111101001111111',
    '100000100100111001001100001000001',
    '101110100110100111100100101011101',
    '101110100011100110010011001011101',
    '101110101001110000100011001011101',
    '100000101110001110101100001000001',
    '111111101010101010101010101111111',
    '000000000001010110011111000000000',
    '011111110001110001010011000110001',
    '001110010100111110011101001101101',
    '111101100010000110100110010010100',
    '110101001110011100010111010011110',
    '011011111101110100110010110011010',
    '101100010011111101010001101001011',
    '011100110000010110101100011100010',
    '011001001101000010000101011111100',
    '101100110010010100010011110110001',
    '000110000110100000111001011101111',
    '001100110110111011101110100110110',
    '000010011101011111001111001111111',
    '001010110001111010010011100111011',
    '101000010010101001011111001001101',
    '100100101110110011001100010101010',
    '101000000110101101100110100001100',
    '100110100100001000100011111110011',
    '000000001101111100010100100010101',
    '111111101100101011101101101010110',
    '100000101000101011111101100011110',
    '101110101111011111100000111111001',
    '101110101110001001011001110010001',
    '101110101010001010001010101101100',
    '100000101001011010101100011011100',
    '111111100001011101110011101101010'
  ];

  window.makePoster = ({amount, title, line, history, won, wager, images}) => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    const paper = '#fff6df', ink = '#10132e', red = '#ef1842', gold = '#ffdc22';
    const type = 'Heavy, "PingFang SC", "Microsoft YaHei", sans-serif';
    const digits = 'Lilita, ' + type;
    const tau = Math.PI * 2;
    const stamp = wager === 'lost' ? '对赌归零' : wager === 'won' ? '对赌翻倍' :
      won ? '百亿达成' : '未满百亿';
    const pig = (won ? images.gold : (amount < 30 ? images.burst : images.boss)) || images.boss;
    const format = n => String(Math.round(n * 10) / 10);
    const box = (x, y, w, h, color = ink) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    const text = (s, x, y, size, color = ink, max = 975, align = 'center', font = type) => {
      ctx.font = size + 'px ' + font;
      ctx.textAlign = align;
      ctx.fillStyle = color;
      ctx.fillText(s, x, y, max);
    };
    const stroke = (w = 5, color = ink) => {
      ctx.lineWidth = w;
      ctx.strokeStyle = color;
      ctx.stroke();
    };
    const polygon = (x, y, n, r1, r2, color) => {
      ctx.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const a = i * Math.PI / n;
        const r = i % 2 ? r2 : r1;
        ctx.lineTo(x + r*Math.cos(a), y + r*Math.sin(a));
      }
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };
    const image = (img, x, y, w) => {
      const h = w * img.naturalHeight / img.naturalWidth;
      ctx.drawImage(img, x - w/2, y - h/2, w, h);
    };
    ctx.imageSmoothingQuality = 'high';
    ctx.lineJoin = 'round';
    ctx.textBaseline = 'middle';
    box(0, 0, 1080, 1920, paper);
    box(44, 36, 992, 10);
    box(44, 213, 992, 6);
    box(44, 277, 992, 3);
    // Masthead and press seal.
    ctx.save();
    ctx.translate(540, 129);
    ctx.transform(1, 0, -.12, 1, 0, 0);
    ctx.font = '141px ' + type;
    const mast = ctx.measureText('泡沫日报');
    const center = (mast.actualBoundingBoxAscent - mast.actualBoundingBoxDescent) / 2;
    text('泡沫日报', 0, center || 0, 141);
    ctx.restore();
    text('BUBBLE', 141, 104, 53, ink, 183, 'center', digits);
    text('DAILY', 141, 154, 66, ink, 183, 'center', digits);
    ctx.save();
    ctx.translate(936, 129);
    ctx.rotate(-.18);
    polygon(0, 0, 32, 79, 71, red);
    ctx.beginPath();
    ctx.arc(0, 0, 64, 0, tau);
    stroke(3, paper);
    text('号外', 0, 1, 51, paper);
    ctx.restore();
    const date = new Date();
    const day = [date.getFullYear(), date.getMonth()+1, date.getDate()].map(v => String(v).padStart(2, '0')).join('.');
    text('创投特刊', 46, 246, 33, ink, 255, 'left');
    text('AI 融资实录', 540, 246, 34, red, 410, 'center', digits);
    text(day, 1034, 248, 37, ink, 264, 'right', digits);

    // Illustrated cover and the amount locked in at the end of the game.
    ctx.save();
    ctx.beginPath();
    ctx.rect(48, 304, 984, 716);
    ctx.clip();
    ctx.drawImage(images.city, 0, 0, images.city.naturalWidth, images.city.naturalHeight, 45, 300, 990, 728);
    ctx.save();
    ctx.translate(540, 632);
    for(let i=0; i<26; i++) {
      ctx.rotate(tau / 26);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-48, 760);
      ctx.lineTo(48, 760);
      ctx.fillStyle = '#ffffff30';
      ctx.fill();
    }
    ctx.restore();
    for (let y=304; y<530; y+=14) {
      for (let x=48 + y%28/2; x<1032; x+=14) {
        ctx.beginPath();
        ctx.arc(x, y, (530-y)/55, 0, tau);
        ctx.fillStyle = '#0729b368';
        ctx.fill();
      }
    }
    for (const [x,y,r] of [[324,392,18],[824,480,37],[240,655,36],[750,389,23],[872,554,15]]) {
      polygon(x,y,4,r,r * .24, '#fff');
    }
    const picWidth = Math.min(655, 594*pig.naturalWidth/pig.naturalHeight);
    ctx.save();
    ctx.translate(540, 622);
    ctx.rotate(-.09);
    ctx.shadowOffsetY = 12;
    ctx.shadowColor = '#080a4a73';
    image(pig, 0, 0, picWidth);
    ctx.restore();
    ctx.save();
    ctx.translate(221, 412);
    ctx.rotate(-.14);
    box(-146, -41, 296, 95);
    box(-145, -49, 288, 90, won ? gold : red);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.strokeRect(-145, -49, 288, 90);
    text(stamp, 0, -6, 56, won ? ink : '#fff');
    ctx.restore();
    // A single centered, slanted headline, measured to fit different score widths.
    ctx.save();
    ctx.translate(540, 890);
    ctx.rotate(-.045);
    ctx.transform(1, 0, -.09, 1, 0, 0);
    const value = format(amount);
    ctx.font = '236px ' + digits;
    const width = Math.min(566, ctx.measureText(value).width);
    const label = (s, x, y, size, font, max, color) => {
      ctx.font = size + 'px ' + font;
      ctx.textAlign = 'center';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 29;
      ctx.strokeText(s, x, y+13, max);
      ctx.strokeText(s, x, y, max);
      text(s, x, y, size, color, max, 'center', font);
    };
    label('融资', -width/2-82, 2, 95, type, 184, '#fff');
    label('亿', width/2+106, -2, 137, type, 140, '#fff');
    const gradient = ctx.createLinearGradient(0,-76,0,76);
    gradient.addColorStop(0, '#fff996');
    gradient.addColorStop(.58, gold);
    gradient.addColorStop(1, '#ffad09');
    label(value, 24, 0, 236, digits, width, gradient);
    ctx.restore();
    ctx.restore();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8;
    ctx.strokeRect(48, 304, 984, 716);

    ctx.font = '97px ' + type;
    const tw = Math.min(868, ctx.measureText(title).width);
    box(521-tw/2, 1126, tw+38, 26, gold);
    text(title, 540, 1099, 97, ink, 868);
    text(line, 540, 1202, 43, ink, 977);

    // Keep rounds legible and allow space for the optional last wager.
    box(44, 1262, 992, 62);
    const header = [
      ['轮次', 74, 'left'], ['项目', 296, 'left'],
      ['压力', 740, 'right'], ['到账', 1005, 'right']
    ];
    for (const [name,x,align] of header) text(name, x, 1290, 34, paper, 220, align);
    const stride = 316 / Math.max(1, history.length);
    history.forEach(({round, name, pressure, gain, quality}, i) => {
      const y = 1324 + (i+.5)*stride;
      const color = quality === 'pop' || gain < 0 ? red : ink;
      if (i%2) box(44, y-stride/2, 992, stride, '#eee4ce');
      text(round, 74, y-1, 34, ink, 199, 'left', digits);
      text(name, 296, y-2, 35, ink, 280, 'left', digits);
      text(pressure + '%', 740, y, 37, color, 146, 'right', digits);
      text(format(gain) + ' 亿', 1005, y, 37, color, 224, 'right', digits);
    });
    box(44, 1640, 992, 6);
    image(images.logo, 218, 1764, 344);
    text('扫码挑战', 580, 1730, 60, ink, 350);
    text('你能吹到多少亿？', 585, 1808, 39, red, 373);
    const unit = 5, size = (qr.length+8)*unit;
    box(1036-size, 1664, size, size, '#fff');
    qr.forEach((row, j) => {
      for (let i=0; i<row.length; i++) {
        if (row[i] === '1') box(1036-size+(i+4)*unit, 1664+(j+4)*unit, unit, unit);
      }
    });
    box(44, 1883, 992, 4);
    return canvas;
  };
})();
