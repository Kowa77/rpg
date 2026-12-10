import json
import xml.etree.ElementTree as ET
from PIL import Image

root_dir = 'public/assets/town-world'
tmx_path = f'{root_dir}/tiled/pueblo_nuevo.tmx'
output_path = f'{root_dir}/preview/pueblo_nuevo_2x.png'
scale = 2

root = ET.parse(tmx_path).getroot()
map_width = int(root.get('width'))
map_height = int(root.get('height'))
tile_width = int(root.get('tilewidth'))
tile_height = int(root.get('tileheight'))

town_tileset = Image.open(f'{root_dir}/tilesets/town_tileset.png').convert('RGBA')
town_columns = town_tileset.width // tile_width

objects_dir = f'{root_dir}/props'
objects = {}
objects_tsx = ET.parse(f'{root_dir}/tiled/objects.tsx').getroot()
local_id = 0
for tile in objects_tsx.findall('tile'):
    image = tile.find('image')
    if image is not None:
        rel = image.get('source')
        objects[int(tile.get('id'))] = Image.open(f'{root_dir}/tiled/{rel}' if rel.startswith('../') is False else f'{root_dir}/{rel[3:]}').convert('RGBA')
    local_id += 1

canvas = Image.new('RGBA', (map_width * tile_width, map_height * tile_height), (74, 123, 79, 255))


def draw_gid(gid, col, row):
    if gid == 0:
        return
    gid &= 0x1FFFFFFF
    if gid < 241:
        tile_id = gid - 1
        source_col = tile_id % town_columns
        source_row = tile_id // town_columns
        tile = town_tileset.crop((
            source_col * tile_width,
            source_row * tile_height,
            (source_col + 1) * tile_width,
            (source_row + 1) * tile_height,
        ))
        canvas.alpha_composite(tile, (col * tile_width, row * tile_height))
        return

    object_image = objects.get(gid - 241)
    if object_image is not None:
        canvas.alpha_composite(object_image, (col * tile_width, row * tile_height))


for layer in root.findall('layer'):
    data = layer.find('data')
    if data is None or data.text is None:
        continue
    values = [int(value) for value in data.text.replace('\n', ',').split(',') if value.strip()]
    for index, gid in enumerate(values):
        col = index % map_width
        row = index // map_width
        draw_gid(gid, col, row)

canvas_2x = canvas.resize((canvas.width * scale, canvas.height * scale), Image.Resampling.NEAREST)
canvas_2x.save(output_path)
print(output_path, canvas_2x.size)
