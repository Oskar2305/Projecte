import * as Phaser from 'phaser';
import { NPC } from './NPC.js';

export class CleanableObstacle extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, texture, requiredNPC = null, tileSize = 32) {
        super(scene, x, y, texture);
        this.requiredNPC = requiredNPC;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setImmovable(true);
        this.interactionRadius = 50;

        const scale = tileSize / this.width;
        this.setScale(scale);

        const hitWidth = this.width * 1;
        const hitHeight = this.height * 0.25;
        this.body.setSize(hitWidth, hitHeight);
        this.body.setOffset((this.width - hitWidth) / 2, this.height - hitHeight);

        this.actionKey = scene.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.F
        );

        this.isCleaned = false;
    }

    update(player) {
        if (!this.active || this.isDestroyed) return;
        if (this.requiredNpc && !this.requiredNpc.hasTalked) return;
        const near = Phaser.Math.Distance.Between(
            player.x, player.y,
            this.x, this.y
        ) < this.interactionRadius;

        if (near && Phaser.Input.Keyboard.JustDown(this.actionKey)) {
            this.destroyObstacle();
        }
    }

    destroyObstacle() {
        this.isDestroyed = true;

        this.scene.events.emit('obstacle:destroyed', this);

        this.destroy();
    }
}

export default CleanableObstacle;