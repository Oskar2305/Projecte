
import * as Phaser from 'phaser';

export class UIScene extends Phaser.Scene {
    constructor() {
        super({ key: 'UIScene' });
    }

    create() {
        this.createUIMision();
        this.createUIDialogue();

        // Escuchamos los eventos que vengan desde la escena Lobby
        const lobbyScene = this.scene.get('Lobby');

        lobbyScene.events.on('ui:show-dialogue', ({ text, portrait }) => {
            this.box.setVisible(true);
            this.dialogueText.setText(text).setVisible(true);
            this.dialogueArrow.setVisible(true);

            // Cambiar el retrato según el NPC que habla
            if (portrait && this.textures.exists(portrait)) {
                this.dialoguePortrait.setTexture(portrait);
                this.dialoguePortrait.setVisible(true);
                this.dialoguePortrait.setDisplaySize(100, 100);
            } else {
                this.dialoguePortrait.setVisible(false);
            }
        });

        lobbyScene.events.on('ui:hide-dialogue', () => {
            this.box.setVisible(false);
            this.dialogueText.setVisible(false);
            this.dialoguePortrait.setVisible(false);
            this.dialogueArrow.setVisible(false);
        });

        lobbyScene.events.on('ui:show-quest', ({ title, desc }) => {
            this.showQuest(title, desc);
        });

        lobbyScene.events.on('ui:update-quest', ({ title, desc, completed }) => {
            if (title) this.textoTituloMision.setText(title);
            if (desc) this.textoDescMision.setText(desc);

            if (completed) {
                this.textoTituloMision.setColor('#00ff00');
            }
        });

        lobbyScene.events.on('ui:hide-quest', () => {
            this.tweens.add({
                targets: this.uiMision,
                alpha: 0,
                duration: 300,
                onComplete: () => {
                    this.uiMision.setVisible(false);
                }
            });
        });

        // Limpieza de eventos cuando se cierra la escena
        this.events.once('shutdown', () => {
            lobbyScene.events.off('ui:show-dialogue');
            lobbyScene.events.off('ui:hide-dialogue');
            lobbyScene.events.off('ui:show-quest');
            lobbyScene.events.off('ui:update-quest');
            lobbyScene.events.off('ui:hide-quest');
        });
    }

    createUIDialogue() {
        // Fondo de la caja de diálogo
        this.box = this.add.rectangle(
            320, 560, 600, 140, 0x100d12, 0.92
        )
            .setStrokeStyle(2, 0x51434d)
            .setDepth(1000)
            .setVisible(false);

        // Retrato del personaje
        this.dialoguePortrait = this.add.image(
            85, 560, '__DEFAULT'
        )
            .setDisplaySize(110, 110)
            .setDepth(1001)
            .setVisible(false);

        // Texto del diálogo
        this.dialogueText = this.add.text(160, 510, '', {
            fontSize: '18px',
            color: '#ffffff',
            wordWrap: { width: 420 }
        })
            .setDepth(1001)
            .setVisible(false);

        // Indicador para continuar
        this.dialogueArrow = this.add.text(590, 610, '▼', {
            fontSize: '16px',
            color: '#ffffff'
        })
            .setOrigin(0.5)
            .setDepth(1001)
            .setVisible(false);
    }

    createUIMision() {
        this.uiMision = this.add.container(10, 10);
        this.uiMision.setDepth(999);

        const fondo = this.add.rectangle(0, 0, 200, 90, 0x000000, 0.75)
            .setOrigin(0, 0)
            .setStrokeStyle(2, 0xffd700);

        this.textoTituloMision = this.add.text(10, 10, '', {
            fontSize: '15px',
            fontStyle: 'bold',
            color: '#ffd700'
        });

        this.textoDescMision = this.add.text(10, 35, '', {
            fontSize: '13px',
            color: '#ffffff',
            wordWrap: { width: 180 }
        });

        this.uiMision.add([
            fondo,
            this.textoTituloMision,
            this.textoDescMision
        ]);

        this.uiMision.setVisible(false);
    }

    showQuest(title, desc) {
        this.textoTituloMision.setText(title);
        this.textoDescMision.setText(desc);
        this.uiMision.setVisible(true);

        this.uiMision.setAlpha(0);

        this.tweens.add({
            targets: this.uiMision,
            alpha: 1,
            duration: 300
        });
    }
}
