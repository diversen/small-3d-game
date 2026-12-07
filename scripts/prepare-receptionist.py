"""Pack the Poly Molly Receptionist GLB for the lobby. Run with the source GLB as argument."""
import base64
import json
import struct
import sys
from pathlib import Path

import numpy as np


source = Path(sys.argv[1]).read_bytes()
json_size = struct.unpack_from('<I', source, 12)[0]
model = json.loads(source[20:20 + json_size])
binary_start = 28 + json_size


def accessor(index):
    field = model['accessors'][index]
    view = model['bufferViews'][field['bufferView']]
    dtype = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[field['componentType']]
    width = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[field['type']]
    start = binary_start + view.get('byteOffset', 0) + field.get('byteOffset', 0)
    return np.frombuffer(source, dtype, field['count'] * width, start).reshape(-1, width)


def encode(data):
    return base64.b64encode(data).decode('ascii')


skin = model['skins'][0]
nodes = model['nodes']
swatches = nodes[0]['extras']['polymolly']['palette']
colors = {s['cell'][0]: bytes.fromhex(s['hex'][1:]) for s in swatches['swatches']}
vertices = {}
indices = []
for mesh in model['meshes']:
    for primitive in mesh['primitives']:
        attrs = {k: accessor(v) for k, v in primitive['attributes'].items()}
        for i in accessor(primitive['indices']).ravel():
            normal = np.rint(attrs['NORMAL'][i] * 127).astype('i1')
            cell = int(attrs['TEXCOORD_0'][i, 0] * swatches['width'] / swatches['cell_px'])
            joints = attrs['JOINTS_0'][i]
            weights = attrs['WEIGHTS_0'][i]
            if np.any(weights[2:]):
                raise ValueError('This lobby vertex format supports two joint influences.')
            vertex = struct.pack('<3f3b3s3B3x', *attrs['POSITION'][i], *normal, colors[cell],
                                 joints[0], joints[1], round(weights[0] * 255))
            indices.append(vertices.setdefault(vertex, len(vertices)))


def transform(translation, quaternion):
    x, y, z, w = quaternion / np.linalg.norm(quaternion)
    m = np.eye(4)
    m[:3, :3] = [
        [1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)],
        [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)],
        [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]]
    m[:3, 3] = translation
    return m


joints = skin['joints']
parents = {child: i for i, node in enumerate(nodes) for child in node.get('children', [])}
inverse_bind = accessor(skin['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1)


def pack_clip(name, fps):
    clip = next(a for a in model['animations'] if a['name'] == name)
    tracks = []
    for channel in clip['channels']:
        sampler = clip['samplers'][channel['sampler']]
        target = channel['target']
        tracks.append((target['node'], target['path'], accessor(sampler['input']).ravel(),
                       accessor(sampler['output'])))
    duration = max(times[-1] for _, _, times, _ in tracks)
    frames = []
    for t in np.linspace(0, duration, round(float(duration) * fps) + 1):
        translations = {i: nodes[i]['translation'] for i in joints}
        rotations = {i: np.array(nodes[i].get('rotation', [0, 0, 0, 1])) for i in joints}
        for i, path, times, values in tracks:
            # The export is sampled at 30 Hz. Our lower sampling rates use original keys.
            value = values[np.argmin(abs(times - t))]
            (rotations if path == 'rotation' else translations)[i] = value
        world = {}
        for i in joints:
            local = transform(translations[i], rotations[i])
            world[i] = world[parents[i]] @ local if parents[i] in world else local
        matrices = np.stack([world[i] for i in joints]) @ inverse_bind
        frames.append(matrices[:, :3, :])
    # Three rows per affine matrix, fixed point precision comfortably below a millimetre.
    scaled = np.rint(np.array(frames) * 8192)
    if np.max(abs(scaled)) >= 32768:
        raise ValueError('Joint transform exceeds packed range.')
    return {'fps': fps, 'frames': encode(scaled.astype('<i2').tobytes())}


asset = {'vertices': encode(b''.join(vertices)), 'indices': encode(np.array(indices, '<u2').tobytes()),
         'idle': pack_clip('idle', 5), 'wave': pack_clip('wave', 15)}
out = Path(__file__).resolve().parents[1] / 'models' / 'receptionist.js'
out.write_text('// Poly Molly Receptionist, packed for Hotel Aurora by prepare-receptionist.py.\n'
               + 'const receptionistModel = ' + json.dumps(asset, separators=(',', ':')) + ';\n')
