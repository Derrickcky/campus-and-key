"""Build a local contiguous US basemap from us-atlas 3.0.1 states-10m.json."""
import json
import sys
from pathlib import Path

data = json.loads(Path(sys.argv[1]).read_text())
sx, sy = data['transform']['scale']
tx, ty = data['transform']['translate']
arcs = []
for arc in data['arcs']:
    x = y = 0
    points = []
    for dx, dy in arc:
        x += dx
        y += dy
        point = (round((x*sx+tx+126)*16, 1), round((51-y*sy-ty)*21, 1))
        if not points or max(abs(a-b) for a,b in zip(points[-1], point)) >= 1:
            points.append(point)
    if points[-1] != point:
        points.append(point)
    arcs.append(points)

paths = []
for state in data['objects']['states']['geometries']:
    if int(state['id']) in (2, 15) or int(state['id']) > 56:
        continue
    polygons = state['arcs'] if state['type']=='MultiPolygon' else [state['arcs']]
    for polygon in polygons:
        for ring in polygon:
            coords = []
            for i in ring:
                coords.extend(arcs[i] if i>=0 else reversed(arcs[~i]))
            if len(coords)>3:
                paths.append('M'+' '.join(f'{x:g},{y:g}' for x,y in coords)+'Z')
target = Path(__file__).resolve().parents[1]/'assets/states.js'
target.write_text('window.STATES = '+json.dumps(''.join(paths))+';\n')
