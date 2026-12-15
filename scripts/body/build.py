#!/usr/bin/env python3
"""
Builds the realistic body models the app morphs at runtime (src/body/makehuman/{female,male}.ts).

Source: the MakeHuman base mesh and morph targets (CC0), read from the MPFB add-on's data folder
(set MPFB_DATA, default ~/.local/share/macrozone-mpfb/addon/data). Pure Python, no dependencies:  python3 scripts/body/build.py

For each sex: neutral young adult  ->  arms lowered to a relaxed A-pose  ->  one morph per measurement (decrease and increase),
and a calibration table (tape-measure circumference of the mesh at weights -1, 0, +1) so the app can turn a measured
circumference into a morph weight.
"""
import base64, json, math, os, struct, sys
import mh, measure

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/body/makehuman')
ARM_ANGLE = 17  # degrees away from vertical after posing (relaxed A-pose, like a size-chart avatar)

# measurement key -> (morph target files; each has -decr and -incr variants, applied together)
# Limbs use the "scale" morphs (thicker / thinner along the whole limb): the "measure" morphs only reshape one spot
# and look like a bulge as soon as the weight leaves -1..+1.
TARGETS = {
    'neck': ['neck/measure-neck-circ'],
    'chest': ['torso/measure-bust-circ'],
    'shoulders': ['torso/measure-shoulder-dist'],
    'waist': ['torso/measure-waist-circ'],
    'hips': ['torso/measure-hips-circ'],
    'armL': ['arms/l-upperarm-scale-horiz', 'arms/l-upperarm-scale-depth'],
    'armR': ['arms/r-upperarm-scale-horiz', 'arms/r-upperarm-scale-depth'],
    'thighL': ['legs/l-upperleg-scale-horiz', 'legs/l-upperleg-scale-depth'],
    'thighR': ['legs/r-upperleg-scale-horiz', 'legs/r-upperleg-scale-depth'],
    'calfL': ['legs/l-lowerleg-scale-horiz', 'legs/l-lowerleg-scale-depth'],
    'calfR': ['legs/r-lowerleg-scale-horiz', 'legs/r-lowerleg-scale-depth'],
    'inseam': ['legs/measure-upperleg-height', 'legs/measure-lowerleg-height'],
}
WEIGHTS = (-2, -1, 0, 1, 2)  # calibration points
ARM_BONES = ['upperarm01', 'upperarm02', 'lowerarm01', 'lowerarm02', 'wrist'] + [f'metacarpal{i}' for i in range(1, 5)] + [f'finger{a}-{b}' for a in range(1, 6) for b in range(1, 4)]


def centre(verts, group):
    ranges = mh.vertex_groups()[group][0]
    idx = range(ranges[0], ranges[1] + 1)
    n = len(idx)
    return [sum(verts[i][k] for i in idx) / n for k in range(3)]


def rot(v, c, beta):
    x, y = v[0] - c[0], v[1] - c[1]
    cs, sn = math.cos(beta), math.sin(beta)
    return [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs, v[2]]


def smooth_regions(verts, tris_all, iters=14):
    """Taubin smoothing (no shrinking) of the chest front and the groin, with a soft falloff at the region edge."""
    ys = [v[1] for v in verts[:13380]]
    floor, top = min(ys), max(ys)
    H = top - floor
    nbr = {}
    for a, b, c in tris_all:
        for p, q in ((a, b), (b, c), (c, a)):
            nbr.setdefault(p, set()).add(q)
            nbr.setdefault(q, set()).add(p)
    mask = {}
    for i, v in enumerate(verts):
        if i >= 13380:
            continue
        fy = (v[1] - floor) / H
        w = 0.0
        if v[2] > 0.5 and abs(v[0]) < 16 and 0.70 < fy < 0.76:        # chest front
            w = max(w, min(1, (fy - 0.70) / 0.015, (0.76 - fy) / 0.015, (16 - abs(v[0])) / 4))
        if v[2] > 0.0 and abs(v[0]) < 9 and 0.43 < fy < 0.50:         # groin front
            w = max(w, min(1, (fy - 0.43) / 0.015, (0.50 - fy) / 0.015, (9 - abs(v[0])) / 3))
        if w > 0:
            mask[i] = w
    for it in range(iters):
        lam = 0.5 if it % 2 == 0 else -0.53
        new = {}
        for i, w in mask.items():
            ns = [verts[j] for j in nbr[i]]
            avg = [sum(n[k] for n in ns) / len(ns) for k in range(3)]
            new[i] = [verts[i][k] + lam * w * (avg[k] - verts[i][k]) for k in range(3)]
        for i, p in new.items():
            verts[i] = p


def build(sex):
    verts, faces = mh.load_base()
    for rel, w in mh.macro_body(1 if sex == 'male' else 0):
        mh.add(verts, mh.load_target(rel), w)
    body = sorted({i for f in faces for i in f})
    remap = {o: n for n, o in enumerate(body)}
    tris = [[remap[i] for i in f] for f in faces]
    sw = mh.skin_weights()

    # ---- soften fine anatomical detail (nipples, groin): volume-preserving smoothing on those regions only
    smooth_regions(verts, tris_all=faces)

    # ---- pose: lower both arms (linear blend skinning with the rig's own skin weights)
    arm_w = {}
    pivot = {}
    beta = {}
    for side, sgn in (('L', 1), ('R', -1)):
        wts = {}
        for b in ARM_BONES:
            for i, w in sw.get(f'{b}.{side}', {}).items():
                wts[i] = wts.get(i, 0) + w
        arm_w[side] = {i: min(1.0, w) for i, w in wts.items()}
        sh = centre(verts, f'joint-{side.lower()}-shoulder')
        hd = centre(verts, f'joint-{side.lower()}-hand')
        cur = math.atan2(abs(hd[0] - sh[0]), -(hd[1] - sh[1]))
        pivot[side] = sh
        beta[side] = -sgn * (cur - math.radians(ARM_ANGLE))
    posed = [list(v) for v in verts]
    for side in ('L', 'R'):
        for i, s in arm_w[side].items():
            posed[i] = rot(verts[i], pivot[side], beta[side] * s)

    def pose_delta(i, d):
        for side in ('L', 'R'):
            s = arm_w[side].get(i)
            if s:
                b = beta[side] * s
                cs, sn = math.cos(b), math.sin(b)
                return (d[0] * cs - d[1] * sn, d[0] * sn + d[1] * cs, d[2])
        return d

    # feet on the floor, body centred
    floor = min(posed[i][1] for i in body)
    for arr in (verts, posed):
        for v in arr:
            v[1] -= floor
    for side in pivot:
        pivot[side][1] -= floor
    H = max(posed[i][1] for i in body)

    ub = [verts[i] for i in body]   # unposed body (arms out) for torso measurements
    pb = [posed[i] for i in body]   # posed body for limb measurements

    # ---- landmarks (heights in cm), found on the neutral body like a tape would be placed
    def hullp(vs, y, cx=0.0):
        return measure.girth(vs, tris, y, cx)

    ys = lambda lo, hi, n=40: [H * (lo + (hi - lo) * k / n) for k in range(n + 1)]
    y_hips = max(ys(0.485, 0.53), key=lambda y: hullp(ub, y))
    y_waist = min(ys(0.57, 0.69), key=lambda y: hullp(ub, y))
    y_chest = H * 0.735
    y_neck = H * 0.86
    leg_x = abs(centre(verts, 'joint-l-upper-leg')[0])
    y_thigh = H * 0.39
    y_calf = max(ys(0.15, 0.25), key=lambda y: hullp(pb, y, leg_x))
    sh_l, sh_r = pivot['L'], pivot['R']
    # mid upper arm, halfway between the shoulder and the elbow joints (posed)
    elbow_y = None
    land = {'neck': y_neck, 'chest': y_chest, 'waist': y_waist, 'hips': y_hips, 'thigh': y_thigh, 'calf': y_calf}

    # arm centre line after posing
    el = centre(verts, 'joint-l-elbow')
    el_p = rot(el, pivot['L'], beta['L'])
    arm_mid_y = (pivot['L'][1] + el_p[1]) / 2
    arm_mid_x = (pivot['L'][0] + el_p[0]) / 2
    land['arm'] = arm_mid_y
    tilt = math.radians(ARM_ANGLE)
    arm_fix = 1 - (1 / math.cos(tilt) - 1) / 2

    def crotch_ratio(vs):
        """Floor-to-crotch height divided by body height (inseam / height)."""
        lo = min(v[1] for v in vs)
        hi = max(v[1] for v in vs)
        h = hi - lo
        for k in range(0, 160):
            y = lo + h * (0.30 + 0.30 * k / 160)
            legs = [lp for lp in measure.section_loops(vs, tris, y) if len(lp) > 6 and abs(sum(p[0] for p in lp) / len(lp)) < 14]
            if len(legs) == 1:
                return (y - lo) / h
        return 0.46

    def body_height(vs):
        return max(v[1] for v in vs) - min(v[1] for v in vs)

    def measure_key(key, vs_u, vs_p, jvs):
        """Circumference (cm) for a key, or the shoulder joint distance, on a mesh (vs_u unposed body, vs_p posed body)."""
        if key == 'neck': return hullp(vs_u, y_neck)
        if key == 'chest': return hullp(vs_u, y_chest)
        if key == 'waist': return hullp(vs_u, y_waist)
        if key == 'hips': return hullp(vs_u, y_hips)
        if key == 'shoulders':
            a, b = centre(jvs, 'joint-l-shoulder'), centre(jvs, 'joint-r-shoulder')
            return abs(a[0] - b[0])
        if key == 'inseam':
            return crotch_ratio(vs_p)
        side = 1 if key.endswith('L') else -1
        if key.startswith('arm'):
            lp = measure.loop_at(vs_p, tris, arm_mid_y, side * arm_mid_x)
            return measure.perimeter(measure.hull(lp)) * arm_fix
        if key.startswith('thigh'): return hullp(vs_p, y_thigh, side * leg_x)
        if key.startswith('calf'): return hullp(vs_p, y_calf, side * leg_x)
        raise KeyError(key)

    # ---- morphs + calibration
    morphs, calib = {}, {}
    full_u = [list(v) for v in verts]
    full_p = [list(v) for v in posed]
    base0 = {k: measure_key(k, ub, pb, posed) for k in TARGETS}
    heights_by_w = None
    for key, rels in TARGETS.items():
        entry = {}
        for name in ('decr', 'incr'):
            keep = {}
            for rel in rels:
                for i, d in mh.load_target(f'{rel}-{name}').items():
                    if i not in remap and key != 'shoulders':
                        continue
                    o = keep.get(i, (0.0, 0.0, 0.0))
                    keep[i] = (o[0] + d[0], o[1] + d[1], o[2] + d[2])
            entry[name] = keep
        circs, heights = {}, {}
        for w in WEIGHTS:
            vu = [list(v) for v in full_u]
            vp = [list(v) for v in full_p]
            if w:
                tg = entry['incr' if w > 0 else 'decr']
                for i, d in tg.items():
                    for k in range(3):
                        vu[i][k] += abs(w) * d[k]
                    pd = pose_delta(i, d)
                    for k in range(3):
                        vp[i][k] += abs(w) * pd[k]
            bu, bp = [vu[i] for i in body], [vp[i] for i in body]
            circs[w] = measure_key(key, bu, bp, vp)
            heights[w] = body_height(bp)
        digits = 4 if key == 'inseam' else 2
        calib[key] = [round(circs[w] * (1 if key == 'inseam' else 1), digits) for w in WEIGHTS]
        if key == 'inseam':
            heights_by_w = [round(heights[w], 2) for w in WEIGHTS]
        morphs[key] = {n: {remap[i]: pose_delta(i, d) for i, d in tg.items() if i in remap} for n, tg in entry.items()}
    return {
        'H': H, 'positions': [pb[i] for i in range(len(body))], 'tris': tris, 'morphs': morphs, 'calib': calib,
        'inseamHeights': heights_by_w, 'landmarks': {k: round(v, 2) for k, v in land.items()}, 'base0': {k: round(v, 2) for k, v in base0.items()},
    }


def pack(model):
    n = len(model['positions'])
    pos = b''.join(struct.pack('<3f', *p) for p in model['positions'])
    idx = b''.join(struct.pack('<3H', *t) for t in model['tris'])
    idx += b'\0' * (-len(idx) % 4)
    blob = pos + idx
    meta_t = []
    for key in TARGETS:
        for name in ('decr', 'incr'):
            tg = model['morphs'][key][name]
            ids = sorted(tg)
            a = struct.pack(f'<{len(ids)}H', *ids)
            a += b'\0' * (-len(a) % 4)
            q = struct.pack(f'<{len(ids) * 3}h', *[max(-32767, min(32767, round(tg[i][k] * 100))) for i in ids for k in range(3)])
            q += b'\0' * (-len(q) % 4)
            blob += a + q
            meta_t.append({'key': key, 'dir': name, 'n': len(ids)})
    meta = {'vertices': n, 'triangles': len(model['tris']), 'heightCm': round(model['H'], 2), 'targets': meta_t,
            'calib': model['calib'], 'inseamHeights': model['inseamHeights'], 'weights': list(WEIGHTS), 'landmarks': model['landmarks']}
    return meta, base64.b64encode(blob).decode()


def main():
    os.makedirs(OUT, exist_ok=True)
    for sex in ('female', 'male'):
        m = build(sex)
        meta, b64 = pack(m)
        print(sex, 'H', meta['heightCm'], 'landmarks', meta['landmarks'])
        for k, c in meta['calib'].items():
            print(f'  {k:10s} circ at w=-1,0,+1: {c}')
        with open(os.path.join(OUT, f'{sex}.ts'), 'w') as fh:
            fh.write('// GENERATED by scripts/body/build.py from the MakeHuman base mesh and targets (CC0). Do not edit by hand.\n')
            fh.write(f'export const {sex.upper()}_META = {json.dumps(meta)} as const;\n')
            fh.write(f'export const {sex.upper()}_DATA = "{b64}";\n')
        print('  wrote', sex, f'{len(b64) / 1024:.0f} KB base64')


if __name__ == '__main__':
    main()
