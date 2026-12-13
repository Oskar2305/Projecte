import { CHARACTER_ASSETS, ASSET_KEYS } from './assets';
import * as Phaser from 'phaser';

export class Character extends Phaser.Physics.Arcade.Sprite {
    static preload(scene) {
        const keysSprites = [
            'walk-down',
            'walk-up',
            'walk-left-down',
            'walk-left-up',
            'walk-right-down',
            'walk-right-up',
            'idle-down',
            'idle-up',
            'idle-left-down',
            'idle-left-up',
            'idle-right-down',
            'idle-right-up'
        ];

        keysSprites.forEach(key => {
            const [type, ...direction] = key.split('-');

            scene.load.spritesheet(
                `player-${key}`,
                `assets/CharacterSprites/${type === 'walk' ? 'Walk' : 'Idle'}/${type}_${direction.join('_')}.png`,
                {
                    frameWidth: 48 * 3,
                    frameHeight: 64 * 3
                }
            );
        });
    }

    constructor(scene, x, y, ControlsManager, tileSize = 32) {
        super(scene, x, y);
        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.setCollideWorldBounds(true);
        this.speed = 100;

        this.controlsManager = ControlsManager;

        // Escalado automático
        const scale = tileSize / this.width;
        this.setScale(scale * 0.5);
        // Hitbox automática
        this.setCustomHitbox(1.2, 1, 1.9, 3);

        const keysSprites = [
            'walk-down',
            'walk-up',
            'walk-left-down',
            'walk-left-up',
            'walk-right-down',
            'walk-right-up',

            'idle-down',
            'idle-up',
            'idle-left-down',
            'idle-left-up',
            'idle-right-down',
            'idle-right-up'
        ];
        this.createAnimations(keysSprites);
        //this.anims.play('idle-down', true);
        this.lastDirection = 'down';

    }

    setCustomHitbox(widthRatio = 0.5, heightRatio = 0.2, offsetXRatio = 0, offsetYRatio = 0) {
        const width = this.frame.width;
        const height = this.frame.height;

        const hitWidth = width * widthRatio;
        const hitHeight = height * heightRatio;

        const offsetX = (width - hitWidth) / 2 + width * offsetXRatio;
        const offsetY = height - hitHeight + height * offsetYRatio;

        this.body.setSize(hitWidth, hitHeight, false);
        this.body.setOffset(offsetX, offsetY);
    }

    createAnimations(keysSprites) {
        keysSprites.forEach(key => {
            if (!this.scene.anims.exists(key)) {
                this.scene.anims.create({
                    key: key,
                    frames: this.scene.anims.generateFrameNumbers(`player-${key}`),
                    frameRate: 8,
                    repeat: -1
                });
            }
        });
    }


    update() {
        const move = this.controlsManager.getMovement();

        let velocity = new Phaser.Math.Vector2(0, 0);

        let goingUp = false;
        let goingDown = false;
        let goingRight = false;
        let goingLeft = false;

        if (move.left) {
            velocity.x = -1;
            goingLeft = true;
            this.lastDirection = 'left-down';
        } else if (move.right) {
            velocity.x = 1;
            goingRight = true;
            this.lastDirection = 'right-down';
        }

        if (move.up) {
            velocity.y = -1;
            goingUp = true;
            this.lastDirection = 'up';
        } else if (move.down) {
            velocity.y = 1;
            goingDown = true;
            this.lastDirection = 'down';
        }

        velocity.normalize().scale(this.speed);
        this.setVelocity(velocity.x, velocity.y);

        if (velocity.length() === 0) {
            this.anims.play(`idle-${this.lastDirection}`, true);
            return;
        }

        if (goingDown && goingRight) {
            this.anims.play('walk-right-down', true);
        } else if (goingDown && goingLeft) {
            this.anims.play('walk-left-down', true);
        } else if (goingUp && goingRight) {
            this.anims.play('walk-right-up', true);
        } else if (goingUp && goingLeft) {
            this.anims.play('walk-left-up', true);
        } else if (goingDown) {
            this.anims.play('walk-down', true);
        } else if (goingUp) {
            this.anims.play('walk-up', true);
        } else if (goingRight) {
            this.anims.play('walk-right-down', true);
        } else if (goingLeft) {
            this.anims.play('walk-left-down', true);
        }
    }
}

export default Character;