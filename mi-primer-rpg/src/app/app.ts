import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  signal,
  ViewChild,
  effect,
} from '@angular/core';
import { Direction, Game } from './game';
import { renderGame } from './game-renderer';
import { Direction as WorldDirection, VillageWorld } from './world';
import { renderVillage } from './world-renderer';
import { FirebaseService } from './services/firebase.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements AfterViewInit, OnDestroy {
  @ViewChild('canvas') canvas!: ElementRef<HTMLCanvasElement>;
  game = new Game();
  world = new VillageWorld();
  readonly scene = signal<'village' | 'dungeon'>('village');
  readonly shopOpen = signal(false);
  readonly rewardOpen = signal(false);
  readonly bridgeMessage = signal('');
  readonly worldMessage = signal(this.world.message);
  readonly firebase = new FirebaseService();

  private readonly keys = new Set<string>();
  private readonly dungeonTouchDirections = new Set<Direction>();
  private readonly worldTouchDirections = new Set<WorldDirection>();
  private touchAttack = false;
  private animation = 0;
  private lastTime = 0;
  private dungeonCompleted = false;
  private profileLoaded = false;

  constructor() {
    effect(() => {
      const user = this.firebase.user();
      if (user && !this.profileLoaded) {
        this.profileLoaded = true;
        void this.loadProfile();
      }
    });
  }

  ngAfterViewInit(): void {
    const context = this.canvas.nativeElement.getContext('2d');
    if (!context) throw new Error('No se pudo iniciar el lienzo del juego.');
    this.setCanvasSize();

    const loop = (time: number): void => {
      const dt = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.05) : 0;
      this.lastTime = time;
      if (this.scene() === 'village') {
        this.updateVillage(dt);
        context.clearRect(0, 0, this.canvas.nativeElement.width, this.canvas.nativeElement.height);
        context.save();
        const cameraX = Math.max(
          0,
          Math.min(
            1280 - this.canvas.nativeElement.width,
            this.world.player.x - this.canvas.nativeElement.width / 2,
          ),
        );
        const cameraY = Math.max(
          0,
          Math.min(
            896 - this.canvas.nativeElement.height,
            this.world.player.y - this.canvas.nativeElement.height / 2,
          ),
        );
        context.translate(-cameraX, -cameraY);
        renderVillage(context, this.world, time);
        context.restore();
      } else {
        this.updateDungeon(dt);
        renderGame(context, this.game, time);
      }
      this.worldMessage.set(this.world.message);
      this.animation = requestAnimationFrame(loop);
    };
    this.animation = requestAnimationFrame(loop);
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.animation);
  }

  private setCanvasSize(): void {
    if (this.scene() === 'village') {
      this.canvas.nativeElement.width = 960;
      this.canvas.nativeElement.height = 600;
    } else {
      this.canvas.nativeElement.width = 640;
      this.canvas.nativeElement.height = 480;
    }
  }

  private updateVillage(dt: number): void {
    const directions = new Set<WorldDirection>();
    const bindings: Record<string, WorldDirection> = {
      arrowup: 'up',
      w: 'up',
      arrowdown: 'down',
      s: 'down',
      arrowleft: 'left',
      a: 'left',
      arrowright: 'right',
      d: 'right',
    };
    for (const direction of this.worldTouchDirections) directions.add(direction);
    for (const key of this.keys) if (bindings[key]) directions.add(bindings[key]);
    this.world.update(dt, directions, this.keys.has('e'), this.touchAttack || this.keys.has(' '));
    this.shopOpen.set(this.world.activeShop !== null);
    this.rewardOpen.set(this.world.rewardPending);

    const atBridge =
      this.world.dungeonAccess &&
      this.world.player.x > 920 &&
      this.world.player.x < 1020 &&
      this.world.player.y > 620 &&
      this.world.player.y < 700;
    this.bridgeMessage.set(atBridge ? 'PULSA E PARA ENTRAR' : '');
    if (atBridge && this.keys.has('e')) this.enterDungeon();
  }

  private updateDungeon(dt: number): void {
    const directions = new Set<Direction>();
    const bindings: Record<string, Direction> = {
      arrowup: 'up',
      w: 'up',
      arrowdown: 'down',
      s: 'down',
      arrowleft: 'left',
      a: 'left',
      arrowright: 'right',
      d: 'right',
    };
    for (const key of this.keys) if (bindings[key]) directions.add(bindings[key]);
    for (const direction of this.dungeonTouchDirections) directions.add(direction);
    this.game.update(dt, directions, this.touchAttack || this.keys.has(' '));
    if (this.game.floor > 1 && !this.dungeonCompleted) this.completeDungeon();
  }

  enterDungeon(): void {
    this.clearControls();
    this.game = new Game();
    this.world.hasVisitedDungeon = true;
    this.scene.set('dungeon');
    this.dungeonCompleted = false;
    this.setCanvasSize();
  }

  private completeDungeon(): void {
    this.dungeonCompleted = true;
    this.world.rewardPending = true;
    this.world.message = 'Superaste la primera mazmorra. Elige tu recompensa.';
    this.rewardOpen.set(true);
    this.scene.set('village');
    this.setCanvasSize();
  }

  returnToVillage(): void {
    this.scene.set('village');
    this.setCanvasSize();
  }

  chooseReward(reward: 'sword' | 'shield' | 'axe'): void {
    this.world.chooseDungeonReward(reward);
    this.rewardOpen.set(false);
    void this.saveProfile();
  }

  closeShop(): void {
    this.world.closeShop();
    this.shopOpen.set(false);
  }

  buyItem(item: 'potion' | 'ironSword' | 'woodShield' | 'food'): void {
    this.world.buyItem(item);
    void this.saveProfile();
  }

  async loginFirebase(): Promise<void> {
    await this.firebase.login();
    if (this.firebase.user()) await this.loadProfile();
  }

  async logoutFirebase(): Promise<void> {
    await this.firebase.logout();
  }

  async saveProfile(): Promise<void> {
    await this.firebase.save({
      gold: this.world.gold,
      potionCount: this.world.inventory.potion,
      sword: this.world.inventory.sword,
      shield: this.world.inventory.shield,
      axe: this.world.inventory.axe,
      bridgeSecretOpen: this.world.bridgeSecretOpen,
      dungeonFloor: this.game.floor,
    });
  }

  async loadProfile(): Promise<void> {
    const data = await this.firebase.load();
    if (!data) return;
    this.world.gold = data.gold;
    this.world.inventory.potion = data.potionCount;
    this.world.inventory.sword = data.sword;
    this.world.inventory.shield = data.shield;
    this.world.inventory.axe = data.axe;
    this.world.bridgeSecretOpen = data.bridgeSecretOpen;
  }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    if (event.target instanceof HTMLButtonElement && (key === ' ' || key === 'enter')) return;
    if (
      ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'e', ' '].includes(
        key,
      )
    ) {
      event.preventDefault();
      this.keys.add(key);
    }
  }

  @HostListener('window:keyup', ['$event'])
  onKeyUp(event: KeyboardEvent): void {
    this.keys.delete(event.key.toLowerCase());
  }

  @HostListener('window:blur')
  clearControls(): void {
    this.keys.clear();
    this.dungeonTouchDirections.clear();
    this.worldTouchDirections.clear();
    this.touchAttack = false;
    this.lastTime = 0;
  }

  worldDirectionDown(direction: WorldDirection, event: PointerEvent): void {
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.worldTouchDirections.add(direction);
  }

  worldDirectionUp(direction: WorldDirection): void {
    this.worldTouchDirections.delete(direction);
  }

  dungeonDirectionDown(direction: Direction, event: PointerEvent): void {
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.dungeonTouchDirections.add(direction);
  }

  dungeonDirectionUp(direction: Direction): void {
    this.dungeonTouchDirections.delete(direction);
  }

  attackDown(event: PointerEvent): void {
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.touchAttack = true;
  }

  touchAttackEnd(): void {
    this.touchAttack = false;
  }

  resetDungeon(): void {
    this.game = new Game();
  }
}
