'use strict';

function createReceptionist(gl, program, attrs) {
  const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
  function buffer(target, data) {
    const handle = gl.createBuffer();
    gl.bindBuffer(target, handle);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return handle;
  }
  const vertices = buffer(gl.ARRAY_BUFFER, bytes(claudiaModel.vertices));
  const indices = bytes(claudiaModel.indices);
  const elements = buffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  const uv = gl.getAttribLocation(program, 'texcoord');
  const texture = gl.createTexture();
  const image = new Image();
  let ready = false;
  image.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    ready = true;
  };
  image.src = claudiaModel.texture;

  return {
    x:-3.27, z:8.23, radius:.22, h:1.77,
    draw() {
      if (!ready) return;
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
      gl.vertexAttribPointer(attrs[0], 3, gl.FLOAT, false, 20, 0);
      gl.vertexAttribPointer(attrs[1], 3, gl.BYTE, true, 20, 12);
      gl.disableVertexAttribArray(attrs[2]);
      gl.vertexAttrib3f(attrs[2], 1, 1, 1);
      gl.disableVertexAttribArray(attrs[3]);
      gl.vertexAttrib1f(attrs[3], 0);
      gl.enableVertexAttribArray(uv);
      gl.vertexAttribPointer(uv, 2, gl.UNSIGNED_SHORT, true, 20, 16);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
      gl.drawElements(gl.TRIANGLES, indices.byteLength / 2, gl.UNSIGNED_SHORT, 0);
      gl.disableVertexAttribArray(uv);
      gl.enableVertexAttribArray(attrs[2]);
      gl.enableVertexAttribArray(attrs[3]);
    }
  };
}
