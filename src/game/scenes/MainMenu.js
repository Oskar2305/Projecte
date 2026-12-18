import { Scene } from 'phaser';
import * as script from '../../../script.js';

export class MainMenu extends Scene {
    constructor() {
        super('MainMenu');
    }

    create() {
        this.add.image(512, 384, 'background');

        this.add.text(512, 745, '© 2026 Hope Quest™', {
            fontFamily: 'Arial Black', fontSize: 20, color: '#ffffff',
            stroke: '#000000', strokeThickness: 3,
            align: 'center'
        }).setOrigin(0.5);

        this.input.on('pointerdown', (pointer) => {
            if (!pointer.leftButtonDown()) return;

            if (script.isLogged) {
                this.scene.start('Lobby');
            } else {
                alert("Inicia sessió abans de poder jugar.");
            }
        });
    }

    update() {

    }
}