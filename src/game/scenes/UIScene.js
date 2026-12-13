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

        lobbyScene.events.on('ui:show-dialogue', (text) => {
            this.box.setVisible(true);
            this.dialogueText.setText(text).setVisible(true);
        });

        lobbyScene.events.on('ui:hide-dialogue', () => {
            this.box.setVisible(false);
            this.dialogueText.setVisible(false);
        });

        lobbyScene.events.on('ui:show-quest', ({ title, desc }) => {
            this.showQuest(title, desc);
        });

        // Limpieza por si la escena se reinicia
        this.events.on('shutdown', () => {
            lobbyScene.events.off('ui:show-dialogue');
            lobbyScene.events.off('ui:hide-dialogue');
            lobbyScene.events.off('ui:show-quest');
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

        this.events.on('shutdown', () => {
            lobbyScene.events.off('ui:show-dialogue');
            lobbyScene.events.off('ui:hide-dialogue');
            lobbyScene.events.off('ui:show-quest');
            lobbyScene.events.off('ui:update-quest');
            lobbyScene.events.off('ui:hide-quest');
        });
    }

    createUIDialogue() {
        this.box = this.add.rectangle(320, 560, 600, 110, 0x000000, 0.85)
            .setDepth(1000)
            .setVisible(false);

        this.dialogueText = this.add.text(40, 520, '', {
            fontSize: '18px',
            color: '#ffffff',
            wordWrap: { width: 560 }
        })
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

        this.uiMision.add([fondo, this.textoTituloMision, this.textoDescMision]);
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
