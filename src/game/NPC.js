import * as Phaser from 'phaser';

export class NPC extends Phaser.Physics.Arcade.Sprite {
    constructor(scene, x, y, texture, lines = [], alternativeLine = [], tileSize = 32, title, desc) {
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

        this.title = title;
        this.desc = desc;

        this.actionKey = scene.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.SPACE
        );

        this.box = scene.add.rectangle(320, 560, 600, 110, 0x000000, 0.85)
            .setScrollFactor(0)
            .setDepth(1000)
            .setVisible(false)
            .setName('dialogue');

        this.dialogueText = scene.add.text(40, 520, '', {
            fontSize: '18px',
            color: '#ffffff',
            wordWrap: { width: 560 }
        })
            .setScrollFactor(0)
            .setDepth(1001)
            .setVisible(false);

        this.exclamation = scene.add.rectangle(x, y - 50, 20, 20, 0xfffffff, 0.85)
            .setScrollFactor(0)
            .setDepth(1000)
            .setVisible(false)
            .setName('exclamation');

        this.exclaText = scene.add.text(x, y - 50, '!', {
            fontSize: '18px',
            color: 'red',
        })
            .setScrollFactor(0)
            .setDepth(1001)
            .setOrigin(0.5)
            .setVisible(false);

        this.showHide = false;
        this.hasTalked = false;
    }

    isChatting() {
        return Boolean(this.box.visible && this.box.name === 'dialogue');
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
        const first = !this.box.visible;
        this.lineIndex = first ? 0 : this.lineIndex + 1;
        this.altIndex = first ? 0 : this.altIndex + 1;

        if (this.lineIndex >= this.lines.length) {
            this.box.setVisible(false);
            this.dialogueText.setVisible(false);
            if (this.scene.showQuest && !this.hasTalked) {
                this.scene.showQuest(this.title, this.desc);
            }
            this.hasTalked = true;


            return;
        }

        this.box.setVisible(true);
        this.dialogueText.setVisible(true);
        if (!this.hasTalked) {
            this.dialogueText.setText(this.lines[this.lineIndex]);
        } else {
            this.dialogueText.setText(this.alternativeLine[this.altIndex]);
        }
    }

    showExclamation() {
        this.exclamation.setVisible(true)
        this.exclaText.setVisible(true)
    }

    hideExclamation() {
        this.exclamation.setVisible(false)
        this.exclaText.setVisible(false)
    }
}

export default NPC;
