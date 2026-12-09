# Las profundidades

Un RPG de acción 2D en el que exploras una mazmorra, luchas contra sus guardianes y desciendes a pisos cada vez más peligrosos.

## Jugar

```bash
npm install
npm start
```

Abre `http://localhost:4200/`. Muévete con **WASD** o las **flechas**, ataca con **espacio** y usa una poción con **Q**. En pantallas táctiles también aparecen controles en pantalla. Los cofres se abren al acercarte y las pociones pueden comprarse con oro. Derrota a todos los guardianes para abrir la escalera y desciende caminando sobre ella. Al subir de nivel recuperas la vida.

El mapa y los personajes se dibujan en el navegador; no se necesitan recursos externos. La partida dura hasta que cierres o recargues la página.

## Verificación

```bash
npm test -- --watch=false
npm run build
```
