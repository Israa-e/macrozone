"""Writes scripts/body/arm-vertices.json: the body-mesh vertices that belong to the arms (upper arm, forearm, wrist, hand,
fingers), by the strongest bone of each vertex in the default MakeHuman rig. The guide pictures use it to measure the
trunk without the arms. Run: python3 -I scripts/body/arm-vertices.py"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mh

ARM = re.compile(r'^(shoulder01|upperarm\d+|lowerarm\d+|wrist|metacarpal\d+|finger\d+-\d+)\.[LR]$')
best = {}
for bone, ws in mh.skin_weights().items():
    for v, x in ws.items():
        if v not in best or x > best[v][1]:
            best[v] = (bone, x)
# the app's mesh only keeps the vertices used by body triangles, renumbered in order (see build.py)
_, faces = mh.load_base()
body = sorted({i for f in faces for i in f})
remap = {o: n for n, o in enumerate(body)}
arm = sorted(remap[v] for v, (bone, _) in best.items() if ARM.match(bone) and v in remap)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'arm-vertices.json'), 'w') as fh:
    json.dump(arm, fh)
print(len(arm), 'arm vertices')
