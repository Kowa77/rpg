import { AfterViewInit, Component, ElementRef, HostListener, OnDestroy, signal, ViewChild } from '@angular/core';
import { Direction, Game } from './game';
import { renderGame } from './game-renderer';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements AfterViewInit, OnDestroy {
  @ViewChild('canvas') canvas!: ElementRef<HTMLCanvasElement>;
  game = new Game();
  readonly gameState = signal({ game: this.game });
  private readonly keys = new Set<string>();
  private readonly touchDirections = new Set<Direction>();
  private touchAttack = false;
  private animation = 0;
  private lastTime = 0;

  ngAfterViewInit(): void {
    const context = this.canvas.nativeElement.getContext('2d');
    if (!context) throw new Error('No se pudo iniciar el lienzo del juego.');
    const loop = (time: number): void => {
      const dt = this.lastTime ? (time - this.lastTime) / 1000 : 0;
      this.lastTime = time;
      const directions = new Set(this.touchDirections);
      const bindings: Record<string, Direction> = {
        arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
        arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
      };
      for (const key of this.keys) if (bindings[key]) directions.add(bindings[key]);
      this.game.update(dt, directions, this.touchAttack || this.keys.has(' '));
      renderGame(context, this.game, time);
      this.gameState.set({ game: this.game });
      this.animation = requestAnimationFrame(loop);
    };
    this.animation = requestAnimationFrame(loop);
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animation);
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    if (event.target instanceof HTMLButtonElement && (key === ' ' || key === 'enter')) return;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', ' '].includes(key)) {
      event.preventDefault();
      this.keys.add(key);
    }
    if (key === 'q' && !event.repeat) this.game.usePotion();
  }

  @HostListener('window:keyup', ['$event'])
  onKeyUp(event: KeyboardEvent): void {
    this.keys.delete(event.key.toLowerCase());
  }

  @HostListener('window:blur')
  clearControls(): void {
    this.keys.clear();
    this.touchDirections.clear();
    this.touchAttack = false;
    this.lastTime = 0;
  }

  directionDown(direction: Direction, event: PointerEvent): void {
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.touchDirections.add(direction);
  }

  directionUp(direction: Direction): void {
    this.touchDirections.delete(direction);
  }

  attackDown(event: PointerEvent): void {
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.touchAttack = true;
  }

  touchAttackEnd(): void {
    this.touchAttack = false;
  }

  reset(): void {
    this.clearControls();
    this.game = new Game();
  }
}
