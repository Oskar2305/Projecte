import * as Phaser from 'phaser';
import { refreshRanking, getSendUser } from '../../script';
import { updatePoints, createMissionStatus, getMissionCompleted } from '../../databaseConnection';

export class NPC extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, texture, lines = [], alternativeLine = [], completedLines = [], tileSize = 32, title, desc, nombreMissio) {
        super(scene, x, y, texture);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setImmovable(true);

        const scale = tileSize / this.width;
        this.setScale(scale * 0.5);

        const hitWidth = this.width * 1;
        const hitHeight = this.height * 0.25;
        this.body.setSize(hitWidth, hitHeight);
        this.body.setOffset((this.width - hitWidth) / 2, this.height - hitHeight);

        this.lines = lines;
        this.lineIndex = 0;
        this.interactionRadius = 70;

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
        if (!getMissionCompleted(getSendUser(), this.nombreMissio)) {
            this.pointsGiven = false;
        } else {
            this.pointsGiven = true;
        }

        this.actionKey = scene.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.SPACE
        );

        // Exclamación en coordenadas del mundo (SIN setScrollFactor(0))
        this.exclamation = scene.add.rectangle(x, y - 65, 20, 20, 0xffffff, 0.85)
            .setDepth(1000)
            .setVisible(false);

        this.exclaText = scene.add.text(x, y - 65, '!', {
            fontSize: '18px',
            color: 'red',
            fontStyle: 'bold'
        })
            .setDepth(1001)
            .setOrigin(0.5)
            .setVisible(false);

        this.chatting = false;
        this.hasTalked = false;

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

    isChatting() {
        return this.chatting;
    }

    completeQuest() {
        this.questCompleted = true;
    }

    update(player) {
        const near = Phaser.Math.Distance.Between(
            player.x, player.y,
            this.x, this.y
        ) < this.interactionRadius;

        if (near) {
            this.showExclamation();
            if (Phaser.Input.Keyboard.JustDown(this.actionKey)) {
                this.advanceDialogue();
            }
        } else {
            this.hideExclamation();
        }
    }

    //Solucionar error changeMission
    advanceDialogue() {
        const first = !this.chatting;
        this.lineIndex = first ? 0 : this.lineIndex + 1;

        let currentLines = this.lines;
        if (this.questCompleted) {
            currentLines = this.completedLines;
        } else if (this.hasTalked) {
            currentLines = this.alternativeLine;
        } else if (this.scene.enMissio) {
            currentLines = this.ongoingMissionLines;
        }

        if (this.lineIndex >= currentLines.length) {
            this.chatting = false;
            this.scene.events.emit('ui:hide-dialogue');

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
            return;
        }


        this.chatting = true;
        this.scene.events.emit('ui:show-dialogue', currentLines[this.lineIndex]);
    }

    showExclamation() {
        this.exclamation.setVisible(true);
        this.exclaText.setVisible(true);
    }

    hideExclamation() {
        this.exclamation.setVisible(false);
        this.exclaText.setVisible(false);
    }
}

export default NPC;