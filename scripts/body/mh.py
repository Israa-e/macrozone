"""Reads the MakeHuman base mesh (CC0) and its morph targets from the MPFB add-on's data folder (pure Python, no deps)."""
import gzip, math, os, re

DATA = os.path.expanduser(os.environ.get('MPFB_DATA', '~/.local/share/macrozone-mpfb/addon/data'))


def load_base():
    """-> (all verts [[x,y,z]] in cm, body triangles over ALL vertex indices). Units are converted from decimetres."""
    verts, faces, group = [], [], None
    with open(os.path.join(DATA, '3dobjs/base.obj')) as fh:
        for line in fh:
            if line.startswith('v '):
                verts.append([float(t) * 10 for t in line.split()[1:4]])
            elif line.startswith('g '):
                group = line.split()[1]
            elif line.startswith('f ') and group == 'body':
                idx = [int(t.split('/')[0]) - 1 for t in line.split()[1:]]
                for i in range(1, len(idx) - 1):  # quads/ngons -> triangle fan
                    faces.append([idx[0], idx[i], idx[i + 1]])
    return verts, faces


def load_target(rel):
    """-> {vertex_index: (dx, dy, dz)} in cm (all vertices, helpers included)."""
    path = os.path.join(DATA, 'targets', rel + '.target.gz')
    out = {}
    with gzip.open(path, 'rt') as fh:
        for line in fh:
            if not line.strip() or line[0] == '#':
                continue
            p = line.split()
            i = int(p[0])
            out[i] = (float(p[1]) * 10, float(p[2]) * 10, float(p[3]) * 10)
    return out


def add(base, target, w=1.0):
    for i, (dx, dy, dz) in target.items():
        v = base[i]
        v[0] += dx * w
        v[1] += dy * w
        v[2] += dz * w


def macro_body(gender):
    """Neutral young adult of the given gender (0 female .. 1 male): average muscle and weight, equal ethnic mix."""
    sex = 'male' if gender >= 0.5 else 'female'
    parts = [(f'macrodetails/universal-{sex}-young-averagemuscle-averageweight', 1.0)]
    for eth in ('african', 'asian', 'caucasian'):
        parts.append((f'macrodetails/{eth}-{sex}-young', 1 / 3))
    return parts


def bbox(verts):
    xs = [v[0] for v in verts]; ys = [v[1] for v in verts]; zs = [v[2] for v in verts]
    return (min(xs), min(ys), min(zs)), (max(xs), max(ys), max(zs))


def vertex_groups():
    import json
    with open(os.path.join(DATA, 'mesh_metadata/basemesh_vertex_groups.json')) as fh:
        return json.load(fh)


def skin_weights():
    """{bone: {vertex: weight}} of the default MakeHuman rig."""
    import json
    with open(os.path.join(DATA, 'rigs/standard/weights.default.json')) as fh:
        w = json.load(fh)['weights']
    return {bone: {int(i): float(x) for i, x in pairs} for bone, pairs in w.items()}
