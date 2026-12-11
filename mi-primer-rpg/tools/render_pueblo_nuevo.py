from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
tmx = root / 'public/assets/town-world/tiled/pueblo_nuevo.tmx'
output = root / 'public/assets/town-world/preview/pueblo_nuevo_2x.png'

<<<<<<< HEAD
tmx = ET.parse(tmx_path).getroot()
map_width = int(tmx.get('width'))
map_height = int(tmx.get('height'))
tile_width = int(tmx.get('tilewidth'))
tile_height = int(tmx.get('tileheight'))
=======
tiled_candidates = [
    Path('C:/Program Files/Tiled/tiled.exe'),
    Path('C:/Program Files (x86)/Tiled/tiled.exe'),
]
>>>>>>> parent of 11c13bc (Quita las marcas de colliders de la foto del mapa)

tiled = next((path for path in tiled_candidates if path.exists()), None)
if tiled is None:
    print('Tiled no se encuentra en las rutas habituales.', file=sys.stderr)
    raise SystemExit(1)

<<<<<<< HEAD
objects = {}
objects_tsx = ET.parse(assets / 'tiled/objects.tsx').getroot()
for tile in objects_tsx.findall('tile'):
    image_node = tile.find('image')
    if image_node is None:
        continue
    source = image_node.get('source', '')
    image_path = (assets / 'tiled' / source).resolve()
    objects[int(tile.get('id'))] = Image.open(image_path).convert('RGBA')

canvas = Image.new(
    'RGBA',
    (map_width * tile_width, map_height * tile_height),
    (74, 123, 79, 255),
)

for layer in tmx.findall('layer'):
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
        else:
            object_image = objects.get(gid - 241)
            if object_image is not None:
                canvas.alpha_composite(object_image, (x, y))

canvas_2x = canvas.resize(
    (canvas.width * 2, canvas.height * 2),
    Image.Resampling.NEAREST,
)
canvas_2x.save(output_path)
print(output_path, canvas_2x.size)
=======
if output.exists():
    print(f'{output} ya contiene el último mapa exportado.')
else:
    result = subprocess.run(
        [str(tiled), '--export-map', str(tmx), str(output)],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        print(
            'Cierra la ventana de Tiled y ejecuta de nuevo este exportador.',
            file=sys.stderr,
        )
        raise SystemExit(result.returncode)
>>>>>>> parent of 11c13bc (Quita las marcas de colliders de la foto del mapa)
