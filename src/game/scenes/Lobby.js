import * as Phaser from 'phaser';
import { LOBBY_ASSETS, ASSET_KEYS, CHARACTER_ASSETS } from '../assets.js';
import CameraManager from '../managers/CameraManager.js';
import { Character } from '../Character.js';
import { ControlsManager } from '../managers/ControlsManager.js'
import { NPC } from '../NPC.js';
import { CleanableObstacle } from '../CleanableObstacles.js';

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
            zoom: 1.5,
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

        const npcBoscCompletat = [
            'Has deixat el bosc impecable!',
            'Ets un crack, moltes gràcies!'
        ];

        this.obstaculosLimpios = 0;
        this.totalObstaculos = 3;

        this.npc = new NPC(this, 520, 300, ASSET_KEYS.NPCSprite, npcBoscNormal, npcBoscOneTalk, npcBoscCompletat, TILE_SIZE * 3, "Missió 1", `Neteja el bosc (${this.obstaculosLimpios}/${this.totalObstaculos})`);
        this.physics.add.collider(this.player, this.npc);
        this.depthObjects.push(this.npc);

        this.scene.launch('UIScene');

        this.cleanables = [
            new CleanableObstacle(this, 520, 200, ASSET_KEYS.ROCK),
            new CleanableObstacle(this, 450, 220, ASSET_KEYS.ROCK),
            new CleanableObstacle(this, 480, 150, ASSET_KEYS.ROCK)
        ];

        this.cleanables.forEach(obs => {
            this.physics.add.collider(this.player, obs);
            this.depthObjects.push(obs);
        });



        this.events.on('obstacle:destroyed', (obstacle) => {
            this.depthObjects = this.depthObjects.filter(obj => obj !== obstacle);
            this.obstaculosLimpios++;

            if (this.obstaculosLimpios >= this.totalObstaculos) {
                // 1. Avisamos al NPC de que la misión está lista
                this.npc.completeQuest();

                // 2. Actualizamos la UI a completada
                this.events.emit('ui:update-quest', {
                    title: "Missió 1",
                    desc: "Torna a parlar amb el guardabosc.",
                    completed: true
                });
            } else {
                // Actualizamos el contador en la UI (ej. 1/3, 2/3)
                this.events.emit('ui:update-quest', {
                    desc: `Neteja el bosc (${this.obstaculosLimpios}/${this.totalObstaculos})`
                });
            }
        });

    }

    update() {
        if (this.npc.isChatting()) {
            this.player.setVelocity(0, 0);
        } else {
            this.player.update();
        }

        this.npc.update(this.player);
        makeDepths(this.player, this.depthObjects);

        this.cleanables.forEach(obs => {
            if (obs && obs.active) obs.update(this.player);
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



