"""Pack Claudia's rigged GLB for the hotel. Requires numpy, DracoPy and Pillow.

Source: scan-woman-2.glb from zhentong98/interstellar-show at effedc8.
Original: Claudia Rigged 002 by Renderpeople, CC BY 4.0.
"""
import base64
import io
import json
import struct
import sys
from pathlib import Path

import DracoPy
import numpy as np
from PIL import Image


source = Path(sys.argv[1]).read_bytes()
size = struct.unpack_from('<I', source, 12)[0]
model = json.loads(source[20:20 + size])


def view(index):
    buf = model['bufferViews'][index]
    start = 28 + size + buf.get('byteOffset', 0)
    return source[start:start + buf['byteLength']]


def unit(vector):
    return vector / np.linalg.norm(vector)


def aim(before, after):
    """Shortest rotation between the two bone directions."""
    a, b = unit(before), unit(after)
    x, y, z = np.cross(a, b)
    skew = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) + skew + skew @ skew / (1 + a @ b)


primitive = model['meshes'][0]['primitives'][0]
compression = primitive['extensions']['KHR_draco_mesh_compression']
mesh = DracoPy.decode(view(compression['bufferView']))
attrs = {k: mesh.get_attribute_by_unique_id(v)['data'] for k, v in compression['attributes'].items()}
skin = model['skins'][0]
bones = [model['nodes'][i]['name'].split(':')[-1] for i in skin['joints']]
accessor = model['accessors'][skin['inverseBindMatrices']]
inverse = np.frombuffer(view(accessor['bufferView']), '<f4').reshape(-1, 4, 4).transpose(0, 2, 1)
origins = dict(zip(bones, np.linalg.inv(inverse)[:, :3, 3]))
transforms = np.repeat(np.eye(4)[None], len(bones), axis=0)

for side, sign in [('Left', 1), ('Right', -1)]:
    shoulder, elbow, wrist, finger = [origins[side + b] for b in ('Arm', 'ForeArm', 'Hand', 'HandIndex1')]
    # Solve the two bone lengths in the plane between shoulder, hand and elbow pole.
    target = np.array([sign * .205, 1.174, .312])
    direction = unit(target - shoulder)
    distance = np.linalg.norm(target - shoulder)
    upper = np.linalg.norm(elbow - shoulder)
    lower = np.linalg.norm(wrist - elbow)
    along = (upper**2 - lower**2 + distance**2) / (2 * distance)
    pole = np.array([sign * .5, -1, -.2])
    bent = shoulder + along * direction + np.sqrt(upper**2 - along**2) * unit(pole - direction * (direction @ pole))
    upper_rotation = aim(elbow - shoulder, bent - shoulder)
    lower_rotation = aim(upper_rotation @ (wrist - elbow), target - bent) @ upper_rotation
    hand_rotation = aim(lower_rotation @ (finger - wrist), np.array([-sign*.28, -.16, 1])) @ lower_rotation
    for i, name in enumerate(bones):
        if name == side + 'Arm':
            old, new, rot = shoulder, shoulder, upper_rotation
        elif name == side + 'ForeArm':
            old, new, rot = elbow, bent, lower_rotation
        elif name.startswith(side + 'Hand'):
            old, new, rot = wrist, target, hand_rotation
        else:
            continue
        transforms[i, :3, :3] = rot
        transforms[i, :3, 3] = new - rot @ old

weights = attrs['WEIGHTS_0'].astype(float)
weights /= weights.sum(axis=1, keepdims=True)
blend = np.einsum('vi,vijk->vjk', weights, transforms[attrs['JOINTS_0'].astype(int)])
pos = np.einsum('vij,vj->vi', blend[:, :3, :3], attrs['POSITION']) + blend[:, :3, 3]
norm = np.einsum('vij,vj->vi', blend[:, :3, :3], attrs['NORMAL'])
norm /= np.linalg.norm(norm, axis=1, keepdims=True).clip(min=1e-8)
# Each vertex occupies 20 bytes (position, signed normal, pad, unsigned UV).
verts = np.zeros(len(pos), dtype=[('p', '<f4', 3), ('n', 'i1', 3), ('pad', 'u1'), ('uv', '<u2', 2)])
verts['p'] = pos * 1.08
verts['n'] = np.rint(norm * 127)
verts['uv'] = np.rint(np.clip(attrs['TEXCOORD_0'], 0, 1) * 65535)
material = model['materials'][primitive['material']]['pbrMetallicRoughness']
image_index = model['textures'][material['baseColorTexture']['index']]['extensions']['EXT_texture_webp']['source']
image = Image.open(io.BytesIO(view(model['images'][image_index]['bufferView'])))
image.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
texture = io.BytesIO()
image.save(texture, 'WEBP', quality=92, method=6)
def encode(data):
    return base64.b64encode(data).decode('ascii')


asset = dict(vertices=encode(verts.tobytes()), indices=encode(mesh.faces.astype('<u2').tobytes()),
             texture='data:image/webp;base64,' + encode(texture.getvalue()))
out = Path(__file__).resolve().parents[1] / 'models/claudia.js'
out.write_text('// Claudia Rigged 002 by Renderpeople, CC BY 4.0. See README.md for source and adaptations.\n'
               + 'const claudiaModel = ' + json.dumps(asset, separators=(',', ':')) + ';\n')
