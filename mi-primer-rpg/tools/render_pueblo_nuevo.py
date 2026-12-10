from pathlib import Path
import xml.etree.ElementTree as ET
from PIL import Image

root = Path(__file__).resolve().parents[1]
assets = root / 'public/assets/town-world'
tmx_path = assets / 'tiled/pueblo_nuevo.tmx'
output_path = assets / 'preview/pueblo_nuevo_2x.png'

root_tmx = ET.parse(tmx_path).getroot()
map_width = int(root_tmx.get('width'))
map_height = int(root_tmx.get('height'))
tile_width = int(root_tmx.get('tilewidth'))
tile_height = int(root_tmx.get('tileheight'))

town_tileset = Image.open(assets / 'tilesets/town_tileset.png').convert('RGBA')
town_columns = town_tileset.width // tile_width

objects = {}
objects_tsx = ET.parse(assets / 'tiled/objects.tsx').getroot()
for tile in objects_tsx.findall('tile'):
    image = tile.find('image')
    if image is None:
        continue
    source = image.get('source', '')
    local_id = int(tile.get('id'))
    image_path = (assets / 'tiled' / source).resolve()
    objects[local_id] = Image.open(image_path).convert('RGBA')

canvas = Image.new(
    'RGBA',
    (map_width * tile_width, map_height * tile_height),
    (74, 123, 79, 255),
)

for layer in root_tmx.findall('layer'):
    data = layer.find('data')
    if data is None or data.text is None:
        continue
    values = [
        int(value)
        for value in data.text.replace('\n', ',').split(',')
        if value.strip()
    ]
    for index, gid in enumerate(values):
        gid &= 0x1FFFFFFF
        if gid == 0:
            continue
        col = index % map_width
        row = index // map_width
        x = col * tile_width
        y = row * tile_height

        if gid < 241:
            tile_id = gid - 1
            source_col = tile_id % town_columns
            source_row = tile_id // town_columns
            tile = town_tileset.crop(
                (
                    source_col * tile_width,
                    source_row * tile_height,
                    (source_col + 1) * tile_width,
                    (source_row + 1) * tile_height,
                )
            )
            canvas.alpha_composite(tile, (x, y))
            continue

        object_image = objects.get(gid - 241)
        if object_image is not None:
            canvas.alpha_composite(object_image, (x, y))

canvas_2x = canvas.resize(
    (canvas.width * 2, canvas.height * 2),
    Image.Resampling.NEAREST,
)
canvas_2x.save(output_path)
print(output_path, canvas_2x.size)
