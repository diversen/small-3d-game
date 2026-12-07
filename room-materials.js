'use strict';

function createRoomMaterials(gl) {
  function createTexture(paint, width = 256, height = 256) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    paint(ctx);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    return texture;
  }

  const wallpaper = createTexture(ctx => {
    ctx.fillStyle = '#c9b890';
    ctx.fillRect(0, 0, 256, 256);
    for (const x of [0, 128]) {
      ctx.fillStyle = '#63786d';
      ctx.fillRect(x + 32, 0, 64, 256);
      ctx.fillStyle = '#907344';
      for (const pin of [25, 30, 96, 101]) ctx.fillRect(x + pin, 0, 2, 256);

      // A sprig repeats inside each green stripe, staggered on alternate stripes.
      for (let y = -64 + x / 2; y < 320; y += 128) {
        const stem = x + 64;
        ctx.fillStyle = ctx.strokeStyle = '#b7b28a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(stem, y - 25);
        ctx.lineTo(stem, y + 26);
        ctx.stroke();
        for (const side of [-1, 1]) {
          for (const offset of [-9, 6]) {
            ctx.beginPath();
            ctx.moveTo(stem, y + offset + 10);
            ctx.quadraticCurveTo(stem + side * 13, y + offset + 7, stem + side * 15, y + offset - 8);
            ctx.quadraticCurveTo(stem + side * 3, y + offset - 5, stem, y + offset + 10);
            ctx.fill();
          }
        }
        ctx.beginPath();
        ctx.ellipse(stem, y - 24, 3, 7, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  const carpet = createTexture(ctx => {
    ctx.fillStyle = '#843c47';
    ctx.fillRect(0, 0, 256, 256);
    function diamond(x, y, radius) {
      ctx.beginPath();
      ctx.moveTo(x, y - radius);
      ctx.lineTo(x + radius, y);
      ctx.lineTo(x, y + radius);
      ctx.lineTo(x - radius, y);
      ctx.closePath();
    }
    for (let x = 0; x <= 256; x += 128) {
      for (let y = 0; y <= 256; y += 128) {
        ctx.strokeStyle = '#a86460';
        ctx.lineWidth = 3;
        diamond(x, y, 61);
        ctx.stroke();
        ctx.fillStyle = '#c08c74';
        diamond(x, y, 9);
        ctx.fill();
        ctx.fillStyle = '#572f3b';
        diamond(x, y, 4);
        ctx.fill();
      }
    }
    for (let i = 0; i < 256; i += 4) {
      ctx.fillStyle = 'rgba(255,215,179,.10)';
      ctx.fillRect(0, i, 256, 1);
      ctx.fillStyle = 'rgba(37,12,23,.18)';
      ctx.fillRect(i, 0, 1, 256);
    }
  });
  const sign = createTexture(ctx => {
    ctx.fillStyle = '#193d39';
    ctx.fillRect(0, 0, 1024, 256);
    ctx.strokeStyle = ctx.fillStyle = '#edcf8e';
    ctx.lineWidth = 3;
    ctx.strokeRect(12, 12, 1000, 232);
    ctx.textAlign = 'center';
    ctx.font = '32px Georgia, serif';
    ctx.fillText('H  O  T  E  L', 512, 61);
    ctx.font = '99px Georgia, serif';
    ctx.fillText('A U R O R A', 512, 155);
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('R E C E P T I O N', 512, 215);
    for (const x of [100, 774]) ctx.fillRect(x, 201, 150, 2);
  }, 1024, 256);

  // A screen-printed coastal travel poster for the lounge wall.
  const poster = createTexture(ctx => {
    ctx.fillStyle = '#efe1bf';
    ctx.fillRect(0, 0, 512, 1024);
    ctx.save();
    ctx.beginPath();
    ctx.rect(22, 23, 468, 978);
    ctx.clip();
    ctx.fillStyle = '#86b4a8';
    ctx.fillRect(22, 23, 468, 978);
    ctx.fillStyle = '#f8d59b';
    ctx.beginPath();
    ctx.arc(332, 296, 83, 0, Math.PI * 2);
    ctx.fill();
    function shape(color, points) {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const [x, y] of points) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
    }
    shape('#61918b', [[10,505],[204,362],[267,408],[390,307],[515,419],[515,680],[10,680]]);
    shape('#35686a', [[10,425],[171,451],[232,554],[428,610],[10,688]]);
    shape('#bdcdb4', [[10,622],[180,585],[512,521],[512,719],[10,833]]);
    shape('#63999a', [[10,691],[354,596],[226,653],[512,606],[512,1024],[10,1024]]);
    shape('#214f53', [[10,734],[207,667],[289,690],[512,630],[512,1024],[10,1024]]);
    // White tower and red lantern above the headland.
    shape('#efdcaf', [[127,445],[138,307],[160,307],[175,455]]);
    ctx.fillStyle = '#a14b39';
    ctx.fillRect(131, 281, 37, 27);
    shape('#614735', [[125,281],[149,255],[173,281]]);
    ctx.fillStyle = '#f5e6bf';
    ctx.textAlign = 'center';
    ctx.font = 'bold 70px Georgia, serif';
    ctx.fillText('SKAGEN', 256, 878);
    ctx.font = '32px sans-serif';
    ctx.fillText('D A N M A R K', 256, 939);
    ctx.restore();
  }, 512, 1024);
  return { wallpaper, carpet, sign, poster };
}
