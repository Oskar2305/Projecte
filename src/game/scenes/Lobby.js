import * as Phaser from 'phaser';
import { LOBBY_ASSETS, ASSET_KEYS, CHARACTER_ASSETS } from '../assets.js';
import CameraManager from '../managers/CameraManager.js';
import { Character } from '../Character.js';
import { ControlsManager } from '../managers/ControlsManager.js'
import { NPC } from '../NPC.js';

export class Lobby extends Phaser.Scene {
    constructor() {
        super({ key: 'Lobby' });
        console.log("Se ha creado el lobby!");
    }

    preload() {
        LOBBY_ASSETS.forEach((asset) => {
            this.load.image(asset.assetKey, asset.path);
        });

        CHARACTER_ASSETS.forEach((asset) => {
            this.load.image(asset.assetKey, asset.path);
        });
    }

    create() {
        this.input.keyboard.on('keydown-ESC', () => {
            this.scene.pause();
            this.scene.launch('PauseMenu', {
                previousScene: this.scene.key
            });
        });

        this.createUIMision();

        this.obstacles = this.physics.add.staticGroup();
        this.depthObjects = [];
        // Configurar la cámara
        const TILE_SIZE = 32;
        const mapaColumnas = 20; // Cuántas casillas de ancho quieres que tenga tu mapa
        const mapaFilas = 20;    // Cuántas casillas de alto quieres que tenga tu mapa

        // Calculamos las dimensiones lógicas en base a los tiles
        const widthBackground = TILE_SIZE * mapaColumnas;  // 32 * 20 = 640px
        const heightBackground = TILE_SIZE * mapaFilas;   // 32 * 20 = 640px

        this.cameraManager = new CameraManager(this);

        //Adaptar lienzo al tamaño de la imagen
        this.scale.resize(widthBackground, heightBackground);

        this.cameraManager.setup({
            zoom: 1,
            backgroundColor: '#87CEEB',
            bounds: {
                x: 0,
                y: 0,
                width: widthBackground,
                height: heightBackground
            }
        });

        this.physics.world.setBounds(0, 0, widthBackground, heightBackground);

        let fondoCesped = this.add.image(0, 0, ASSET_KEYS.BACKGROUND).setOrigin(0, 0);
        fondoCesped.setDisplaySize(widthBackground, heightBackground);
        this.controlsManager = new ControlsManager(this);

        this.player = new Character(
            this,
            widthBackground / 2,
            heightBackground / 2,
            ASSET_KEYS.CHARACTER,
            this.controlsManager,
            TILE_SIZE);
        //this.player.setDisplaySize(TILE_SIZE * 0.5, TILE_SIZE * 1);
        this.cameraManager.follow(this.player);

        //this.player.body.setSize(18, 16, false);
        //this.player.body.setOffset(7, 48);

        /** @type {Phaser.Physics.Arcade.Sprite} */
        let rockObstacle = this.obstacles.create(TILE_SIZE * 8, TILE_SIZE * 5, ASSET_KEYS.ROCK);

        rockObstacle.setOrigin(0.5, 1);

        // 1. Primero escalamos el dibujo visual
        rockObstacle.setDisplaySize(72, 72);

        // 2. Sincronizamos el cuerpo estático con su nueva posición en pantalla
        rockObstacle.refreshBody();

        // 3. ¡EL ARREGLO! Ahora modificamos directamente el 'body' en píxeles reales de pantalla
        // (Ancho: 32px, Alto: 24px, y el tercer parámetro 'false' evita que Phaser lo recentre solo)
        rockObstacle.body.setSize(75, 40, false);

        // 4. Bajamos la caja de colisión a los pies de la roca
        rockObstacle.body.setOffset(-2, 30);

        //rockObstacle.setDisplaySize(TILE_SIZE, TILE_SIZE);
        //rockObstacle.refreshBody();

        this.physics.add.collider(this.player, this.obstacles);

        this.depthObjects.push(rockObstacle);

        const npcBoscNormal = [
            'Hola noi!',
            'Ajudam a netejar el bosc.',
            'Moltes gràcies!'
        ];

        const npcBoscOneTalk = [
            'Ja has netejat el bosc?',
            'Torna quan ho hagis netejat.',
            'Moltes gràcies!'
        ]

        this.npc = new NPC(this, 520, 300, ASSET_KEYS.NPCSprite, npcBoscNormal, npcBoscOneTalk, TILE_SIZE * 3, "Mision 1", "Aura farm in front of the horse.");
        this.physics.add.collider(this.player, this.npc);
        this.depthObjects.push(this.npc);

    }

    update() {
        if (this.npc.isChatting()) {
            this.player.setVelocity(0, 0);
        } else {
            this.player.update();
        }

        this.npc.update(this.player);
        makeDepths(this.player, this.depthObjects);
    }

    createUIMision() {
        this.uiMision = this.add.container(10, 10);

        this.uiMision.setScrollFactor(0);
        this.uiMision.setDepth(999999);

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

function makeDepths(player, objects) {
    objects.forEach(element => {
        const depthY = element.body ? element.body.bottom : element.y;
        element.setDepth(depthY);
    });
    player.setDepth(player.body.bottom);
}



