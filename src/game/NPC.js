import * as Phaser from 'phaser';
import { refreshRanking, getSendUser } from '../../script';
import { updatePoints, createMissionStatus, getMissionCompleted } from '../../databaseConnection';


export class NPC extends Phaser.Physics.Arcade.Sprite {
    constructor(
        scene,
        x,
        y,
        texture,
        lines = [],
        alternativeLine = [],
        completedLines = [],
        tileSize = 32,
        title,
        desc,
        portraitKey = null,
        animated = true,
        givesQuest = true,
        nombreMissio
    ) {
        super(scene, x, y, texture);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setImmovable(true);

        const scale = tileSize / this.width;
        this.setScale(scale * 0.5);

        const hitWidth = this.width * 0.5;
        const hitHeight = this.height * 0.3;
        this.body.setSize(hitWidth, hitHeight);
        this.body.setOffset((this.width - hitWidth) / 2, this.height - 5 - hitHeight);

        this.lines = lines;
        this.lineIndex = 0;
        this.interactionRadius = 40;

        this.alternativeLine = alternativeLine;
        this.altIndex = 0;

        this.completedLines = completedLines;
        this.questCompleted = false;

        this.ongoingMissionLines = [
            'Ja tens una missió activa.',
            'Acaba primer abans de demanar-me un altre.'
        ];

        this.title = title;
        this.desc = desc;
        this.nombreMissio = nombreMissio;
        getMissionCompleted(getSendUser(), this.nombreMissio).then((completed) => {
            if (!completed) {
                this.pointsGiven = false;
            } else {
                this.pointsGiven = true;
            }
        });

        this.portraitKey = portraitKey;
        this.animated = animated;
        this.givesQuest = givesQuest;

        this.actionKey = scene.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.SPACE
        );

        this.actionKey2 = scene.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.Z
        );

        // Exclamación en coordenadas del mundo

        // Bocadillo de interacción
        this.exclamation = scene.add.graphics({
            x: x,
            y: y - 42
        });

        // Fondo blanco
        this.exclamation.fillStyle(0xffffff, 1);
        this.exclamation.lineStyle(1.5, 0x000000, 1);

        this.exclamation.fillRoundedRect(-10, -8, 20, 15, 5);
        this.exclamation.strokeRoundedRect(-10, -8, 20, 15, 5);

        // Cola del bocadillo
        this.exclamation.fillTriangle(-4, 7, 4, 7, 0, 11);
        this.exclamation.strokeTriangle(-4, 7, 4, 7, 0, 11);

        // Tres puntos
        this.exclamation.fillStyle(0x000000, 1);
        this.exclamation.fillCircle(-4.5, -1, 1.2);
        this.exclamation.fillCircle(0, -1, 1.2);
        this.exclamation.fillCircle(4.5, -1, 1.2);

        this.exclamation
            .setDepth(1000)
            .setVisible(false);


        // Animación únicamente para NPC con spritesheet
        if (this.animated) {
            if (!this.scene.anims.exists('NPCSprite')) {
                this.scene.anims.create({
                    key: 'NPCSprite',
                    frames: this.scene.anims.generateFrameNumbers(texture),
                    frameRate: 8,
                    repeat: -1
                });
            }

            this.anims.play('NPCSprite');
        }
    }

    isChatting() {
        return this.chatting;
    }

    completeQuest() {
        this.questCompleted = true;
    }

    update(player, canInteract = true) {
        const near = Phaser.Math.Distance.Between(
            player.x,
            player.y,
            this.x,
            this.y
        ) < this.interactionRadius;

        if (near) {
            this.showExclamation();

            if (canInteract) {
                const pressedSpace = Phaser.Input.Keyboard.JustDown(
                    this.actionKey
                );

                const pressedZ = Phaser.Input.Keyboard.JustDown(
                    this.actionKey2
                );

                if (pressedSpace || pressedZ) {
                    this.advanceDialogue();
                }
            }
        } else {
            this.hideExclamation();
        }
    }

    advanceDialogue() {
        const first = !this.chatting;

        this.lineIndex = first ? 0 : this.lineIndex + 1;

        let currentLines = this.lines;

        // NPC que no ofrece misiones
        if (!this.givesQuest && this.alternativeLine) {
            currentLines = this.hasTalked
                ? this.alternativeLine
                : this.lines;
        } else {
            // NPC normales con sistema de misiones
            if (this.questCompleted) {
                currentLines = this.completedLines;
            } else if (this.hasTalked) {
                currentLines = this.alternativeLine;
            } else if (this.scene.enMissio) {
                currentLines = this.ongoingMissionLines;
            } else {
                currentLines = this.lines;
            }
        }

        if (this.lineIndex >= currentLines.length) {
            this.chatting = false;

            this.scene.events.emit('ui:hide-dialogue');

            if (this.givesQuest) {
                if (this.questCompleted) {
                    if (!this.pointsGiven) {
                        updatePoints(getSendUser(), 100);
                        refreshRanking();
                        this.pointsGiven = true;
                    }
                    this.scene.events.emit('ui:hide-quest');
                    this.scene.enMissio = false;
                } else if (!this.hasTalked && !this.scene.enMissio) {
                    this.scene.events.emit('ui:show-quest', {
                        title: this.title,
                        desc: this.desc
                    });
                    this.scene.enMissio = true;
                    this.hasTalked = true;
                    createMissionStatus(getSendUser(), this.nombreMissio);
                }
            } else {
                // Juan no activa ni completa ninguna misión
                this.hasTalked = true;
            }

            return;
        }

        this.chatting = true;

        this.scene.events.emit('ui:show-dialogue', {
            text: currentLines[this.lineIndex],
            portrait: this.portraitKey
        });
    }


    showExclamation() {
        this.exclamation.setVisible(true);
    }

    hideExclamation() {
        this.exclamation.setVisible(false);
    }

}

export default NPC;