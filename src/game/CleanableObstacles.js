import * as Phaser from 'phaser';
import { getMissionCurrentlyBool } from '../../databaseConnection';
import { getSendUser } from '../../script';


export class CleanableObstacle extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, texture, requiredNPC = null, missionNumber, tileSize = 32) {
        super(scene, x, y, texture);
        this.requiredNPC = requiredNPC;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setImmovable(true);
        this.interactionRadius = 50;
        this.missionNumber = missionNumber;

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

    async update(player) {
        if (!this.active || this.isDestroyed) return;
        if (this.requiredNpc && !this.requiredNpc.hasTalked) return;
        const near = Phaser.Math.Distance.Between(
            player.x, player.y,
            this.x, this.y
        ) < this.interactionRadius;

        if (near && Phaser.Input.Keyboard.JustDown(this.actionKey)) {
            if (this.name == "trash" && await getMissionCurrentlyBool(getSendUser(), this.missionNumber)) {
                this.destroyObstacle();
            } else if (this.name == "hammer" && await getMissionCurrentlyBool(getSendUser(), this.missionNumber)) {
                this.destroyObstacle();
            } else if (this.name == "herba" && await getMissionCurrentlyBool(getSendUser(), this.missionNumber)) {
                this.destroyObstacle();
            }
        }
    }

    destroyObstacle() {
        if (this.isDestroyed || !this.scene) return;
        this.isDestroyed = true;

        this.scene.events.emit('obstacle:destroyed', this);

        this.destroy();
    }
}

export default CleanableObstacle;