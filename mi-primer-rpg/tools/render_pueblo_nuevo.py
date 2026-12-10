from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
tmx = root / 'public/assets/town-world/tiled/pueblo_nuevo.tmx'
output = root / 'public/assets/town-world/preview/pueblo_nuevo_2x.png'

tiled_candidates = [
    Path('C:/Program Files/Tiled/tiled.exe'),
    Path('C:/Program Files (x86)/Tiled/tiled.exe'),
]

tiled = next((path for path in tiled_candidates if path.exists()), None)
if tiled is None:
    print('Tiled no se encuentra en las rutas habituales.', file=sys.stderr)
    raise SystemExit(1)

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
