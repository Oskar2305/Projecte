import * as Phaser from 'phaser';

export class NPC extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, texture, lines = [], alternativeLine = [], completedLines = [], tileSize = 32, title, desc) {
        super(scene, x, y, texture);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setImmovable(true);

        const scale = tileSize / this.width;
        this.setScale(scale);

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

        this.title = title;
        this.desc = desc;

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

    advanceDialogue() {
        const first = !this.chatting;
        this.lineIndex = first ? 0 : this.lineIndex + 1;

        let currentLines = this.lines;
        if (this.questCompleted) {
            currentLines = this.completedLines;
        } else if (this.hasTalked) {
            currentLines = this.alternativeLine;
        }

        if (this.lineIndex >= currentLines.length) {
            this.chatting = false;
            this.scene.events.emit('ui:hide-dialogue');

            if (this.questCompleted) {
                this.scene.events.emit('ui:hide-quest');
            } else if (!this.hasTalked) {
                this.scene.events.emit('ui:show-quest', {
                    title: this.title,
                    desc: this.desc
                });
            }

            this.hasTalked = true;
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
