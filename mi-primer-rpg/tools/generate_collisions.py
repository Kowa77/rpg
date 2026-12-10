import json
import xml.etree.ElementTree as ET

source = 'public/assets/town-world/tiled/sample_town.tmx'
output = 'public/assets/town-world/collisions.json'
scale = 2
root = ET.parse(source).getroot()
rects = []
plants = []

bridge_rects = [
    {'x': 768, 'y': 736, 'w': 192, 'h': 160, 'type': 'bridge'},
    {'x': 768, 'y': 704, 'w': 192, 'h': 32, 'type': 'bridge'},
]


def merged_runs(values, width, row, predicate, kind):
    start = None
    for col in range(width + 1):
        gid = values[row * width + col] if col < width else 0
        active = predicate(gid)
        if active and start is None:
            start = col
        if not active and start is not None:
            rects.append({
                'x': start * 16 * scale,
                'y': row * 16 * scale,
                'w': (col - start) * 16 * scale,
                'h': 16 * scale,
                'type': kind,
            })
            start = None


for layer in root.findall('layer'):
    name = layer.get('name')
    if name not in ('ground', 'buildings'):
        continue
    data = layer.find('data')
    if data is None or data.text is None:
        continue
    values = [int(value) for value in data.text.replace('\n', ',').split(',') if value.strip()]
    width = int(layer.get('width'))
    height = int(layer.get('height'))
    if name == 'ground':
        predicate = lambda gid: 58 <= gid <= 109
        kind = 'water'
    else:
        predicate = lambda gid: 199 <= gid <= 233
        kind = 'building'
    for row in range(height):
        merged_runs(values, width, row, predicate, kind)

bridge_rects = [
    {'x': 768, 'y': 736, 'w': 192, 'h': 160, 'type': 'bridge'},
]

for object_group in root.findall('objectgroup'):
    if object_group.get('name') != 'objects':
        continue
    for obj in object_group.findall('object'):
        name = obj.get('name', '')
        x = int(float(obj.get('x', '0')) * scale)
        y = int(float(obj.get('y', '0')) * scale)
        width = int(float(obj.get('width', '16')) * scale)
        height = int(float(obj.get('height', '16')) * scale)

        if 'bush' in name:
            plants.append({'x': x + width // 2, 'y': y + height // 2, 'hits': 0})
            continue

        solid_names = (
            'tree', 'rock', 'well', 'fountain', 'stall', 'bench', 'windmill',
            'tent', 'barrel', 'crate', 'sack', 'cart', 'hay', 'scarecrow',
            'campfire', 'stump', 'mailbox', 'notice', 'signpost',
        )
        if any(solid_name in name for solid_name in solid_names):
            rects.append({
                'x': x,
                'y': y - height,
                'w': width,
                'h': height,
                'type': 'object',
            })

with open(output, 'w', encoding='utf-8') as file:
    json.dump({'rects': rects + bridge_rects, 'plants': plants}, file, ensure_ascii=False, indent=2)

print(f'{len(rects)} collision rects, {len(plants)} bush positions')
