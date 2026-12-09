import Phaser from 'phaser';

export class VillageScene extends Phaser.Scene {
  private player!: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: Record<'W' | 'A' | 'S' | 'D' | 'E' | 'SPACE', Phaser.Input.Keyboard.Key>;
  private coins = 25;
  private plantHits = new Map<Phaser.GameObjects.Container, number>();
  private plants: Phaser.GameObjects.Container[] = [];

  constructor() {
    super('VillageScene');
  }

  preload(): void {
    this.load.setBaseURL('');
  }

  create(): void {
    this.createTextures();
    this.createWorld();
    this.createPlayer();
    this.createNpc(1010, 420, 'Mercader');
    this.createNpc(310, 440, 'Guardia');
    this.createPlants();
    this.createInput();
    this.cameras.main.setBounds(0, 0, 1280, 800);
    this.cameras.main.startFollow(this.player, true, 0.09, 0.09);
    this.cameras.main.setZoom(1);
  }

  override update(_time: number, _delta: number): void {
    const speed = 170;
    const body = this.player.body;
    body.setVelocity(0);

    if (this.cursors.left.isDown || this.keys.A.isDown) body.setVelocityX(-speed);
    else if (this.cursors.right.isDown || this.keys.D.isDown) body.setVelocityX(speed);
    if (this.cursors.up.isDown || this.keys.W.isDown) body.setVelocityY(-speed);
    else if (this.cursors.down.isDown || this.keys.S.isDown) body.setVelocityY(speed);

    if (body.velocity.x !== 0 && body.velocity.y !== 0) body.velocity.normalize().scale(speed);
    if (body.velocity.x < 0) this.player.setFlipX(true);
    if (body.velocity.x > 0) this.player.setFlipX(false);

    if (Phaser.Input.Keyboard.JustDown(this.keys.SPACE)) this.swing();
    if (Phaser.Input.Keyboard.JustDown(this.keys.E)) this.interact();
  }

  private createTextures(): void {
    const graphics = this.make.graphics({ x: 0, y: 0 });

    graphics.fillStyle(0x547766);
    graphics.fillRect(0, 0, 48, 48);
    graphics.fillStyle(0x668b75);
    for (let i = 0; i < 18; i++) {
      graphics.fillCircle((i * 23) % 48, (i * 37) % 48, 2);
    }
    graphics.generateTexture('grass', 48, 48);
    graphics.clear();

    graphics.fillStyle(0x77aeb2);
    graphics.fillRect(0, 0, 64, 64);
    graphics.fillStyle(0xb0d0c5, 0.55);
    graphics.fillRect(8, 14, 36, 3);
    graphics.fillRect(24, 40, 28, 3);
    graphics.generateTexture('water', 64, 64);
    graphics.clear();

    graphics.fillStyle(0xe9cf9a);
    graphics.fillRect(0, 0, 44, 44);
    graphics.generateTexture('path', 44, 44);
    graphics.clear();

    graphics.fillStyle(0x315b52);
    graphics.fillRect(12, 18, 28, 42);
    graphics.fillStyle(0xe1b98a);
    graphics.fillRect(10, 52, 32, 8);
    graphics.fillStyle(0x263f3d);
    graphics.fillCircle(24, 36, 8);
    graphics.generateTexture('player', 48, 64);
  }

  private createWorld(): void {
    this.add.tileSprite(640, 400, 1280, 800, 'grass').setDepth(-20);
    this.add.tileSprite(990, 400, 290, 800, 'path').setAlpha(0.24).setDepth(-19);
    this.add.tileSprite(640, 400, 800, 72, 'path').setAlpha(0.62).setDepth(-18);
    this.add.tileSprite(460, 400, 72, 800, 'path').setAlpha(0.62).setDepth(-18);
    this.add.tileSprite(1000, 400, 280, 800, 'water').setDepth(-17);

    this.createRoadDetails();
    this.createBuilding(120, 100, 230, 150, 0xd9bb88, 'TU CASA');
    this.createBuilding(410, 90, 210, 145, 0xb78364, 'ARMERÍA');
    this.createBuilding(690, 95, 210, 145, 0xaec1b3, 'ENFERMERÍA');
    this.createBuilding(1000, 95, 170, 145, 0xd1b27d, 'TIENDA');
    this.createChurch(800, 350);
    this.createBuilding(70, 350, 220, 150, 0x9caa9f, 'JEFATURA');
    this.createBridge();
    this.createPlaza();
  }

  private createRoadDetails(): void {
    const g = this.add.graphics();
    g.lineStyle(3, 0xa8a27d, 0.55);
    for (let y = 100; y < 800; y += 54) g.lineBetween(0, y, 1280, y);
    g.fillStyle(0x4f7d62, 0.9);
    for (let i = 0; i < 38; i++) {
      const x = 40 + ((i * 151) % 1240);
      const y = 280 + ((i * 83) % 430);
      g.fillCircle(x, y, 12);
      g.fillCircle(x - 7, y + 4, 7);
    }
  }

  private createBuilding(
    x: number,
    y: number,
    w: number,
    h: number,
    wall: number,
    label: string,
  ): void {
    const container = this.add.container(x, y);
    const shadow = this.add.rectangle(14, h + 8, w, 28, 0x1d332e, 0.28).setOrigin(0.5);
    const wallRect = this.add.rectangle(0, h * 0.16, w, h, wall).setStrokeStyle(3, 0x5f5a49);
    const roof = this.add.triangle(
      0,
      -h * 0.35,
      -w * 0.58,
      h * 0.15,
      0,
      -h * 0.55,
      w * 0.58,
      h * 0.15,
      0x765d47,
    );
    const door = this.add.rectangle(0, h * 0.45, 48, 68, 0x4d4c3c).setStrokeStyle(2, 0x2f382f);
    const sign = this.add
      .rectangle(0, -h * 0.05, Math.max(95, label.length * 8), 24, 0xeee1b3)
      .setStrokeStyle(2, 0x80684d);
    const text = this.add
      .text(0, -h * 0.05, label, { fontFamily: 'Georgia', fontSize: '13px', color: '#4b493b' })
      .setOrigin(0.5);
    container.add([shadow, wallRect, roof, door, sign, text]);
    container.setDepth(y + h);
    this.physics.add.existing(container, true);
  }

  private createChurch(x: number, y: number): void {
    const g = this.add.graphics();
    g.fillStyle(0x4b5d55);
    g.fillRect(x - 95, y + 70, 190, 145);
    g.fillStyle(0xd8cda7);
    g.fillRect(x - 82, y + 78, 164, 137);
    g.fillStyle(0x6f715f);
    g.beginPath();
    g.moveTo(x - 100, y + 78);
    g.lineTo(x, y - 15);
    g.lineTo(x + 100, y + 78);
    g.closePath();
    g.fillPath();
    g.fillStyle(0x7d8068);
    g.fillRect(x - 34, y - 35, 68, 50);
    g.fillStyle(0x636958);
    g.beginPath();
    g.moveTo(x - 42, y - 32);
    g.lineTo(x, y - 78);
    g.lineTo(x + 42, y - 32);
    g.closePath();
    g.fillPath();
    g.fillStyle(0x4b5148);
    g.fillRect(x - 25, y + 130, 50, 85);
  }

  private createBridge(): void {
    const g = this.add.graphics();
    g.fillStyle(0x4a3d31);
    g.fillRect(780, 490, 400, 30);
    g.fillStyle(0x75604a);
    g.fillRect(780, 475, 400, 22);
    g.fillStyle(0x5b4937);
    for (let x = 790; x < 1170; x += 48) g.fillRect(x, 478, 5, 17);
  }

  private createPlaza(): void {
    const g = this.add.graphics();
    g.fillStyle(0xbeb17d);
    g.fillCircle(640, 430, 112);
    g.lineStyle(6, 0x9e9066);
    g.strokeCircle(640, 430, 112);
    g.fillStyle(0x7c7959);
    g.fillCircle(640, 430, 26);
  }

  private createPlayer(): void {
    this.player = this.physics.add.sprite(
      600,
      560,
      'player',
    ) as Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
    this.player.setDepth(1000);
    this.player.setCollideWorldBounds(true);
    this.player.body.setSize(28, 42).setOffset(10, 16);
  }

  private createNpc(x: number, y: number, name: string): void {
    const npc = this.physics.add.sprite(x, y, 'player').setTint(0xd7b267);
    npc.setScale(0.82);
    npc.setDepth(y);
    npc.body.setImmovable(true);
    const label = this.add
      .text(x, y - 52, name, {
        fontFamily: 'Georgia',
        fontSize: '12px',
        color: '#f3edcf',
        backgroundColor: '#29352fbb',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5);
    label.setDepth(1100);
  }

  private createPlants(): void {
    const positions = [
      [116, 520],
      [150, 525],
      [184, 520],
      [218, 528],
      [260, 520],
      [292, 530],
    ];
    for (const [x, y] of positions) {
      const plant = this.add.container(x, y);
      const stem = this.add.rectangle(0, 0, 5, 24, 0x3f673f);
      const left = this.add.ellipse(-9, -4, 20, 9, 0x5e8a54).setAngle(-25);
      const right = this.add.ellipse(9, -4, 20, 9, 0x6b965d).setAngle(25);
      plant.add([stem, left, right]);
      plant.setDepth(y);
      this.physics.add.existing(plant);
      this.plantHits.set(plant, 0);
      this.plants.push(plant);
    }
  }

  private createInput(): void {
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = this.input.keyboard!.addKeys('W,A,S,D,E,SPACE') as Record<
      'W' | 'A' | 'S' | 'D' | 'E' | 'SPACE',
      Phaser.Input.Keyboard.Key
    >;
  }

  private swing(): void {
    const slash = this.add
      .ellipse(this.player.x, this.player.y + 16, 52, 22, 0xf7e2a6, 0.35)
      .setDepth(1200);
    this.tweens.add({
      targets: slash,
      alpha: 0,
      scaleX: 1.5,
      duration: 180,
      onComplete: () => slash.destroy(),
    });
    for (const plant of this.plants) {
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, plant.x, plant.y) < 58) {
        const hits = (this.plantHits.get(plant) ?? 0) + 1;
        this.plantHits.set(plant, hits);
        this.tweens.add({ targets: plant, angle: hits % 2 ? -12 : 12, duration: 55, yoyo: true });
        if (hits >= 3) {
          const coin = this.add
            .circle(plant.x, plant.y - 10, 9, 0xe5c66a)
            .setStrokeStyle(3, 0xffeda8)
            .setDepth(900);
          this.tweens.add({
            targets: coin,
            y: coin.y - 20,
            alpha: 0.8,
            duration: 350,
            yoyo: true,
            repeat: -1,
          });
          coin.setData('coin', true);
          plant.disableInteractive();
          plant.destroy();
          this.plants = this.plants.filter((current) => current !== plant);
          this.coins++;
          this.events.emit('coins', this.coins);
        }
      }
    }
  }

  private interact(): void {
    this.events.emit('interact', { x: this.player.x, y: this.player.y });
  }
}
