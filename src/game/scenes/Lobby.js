import * as Phaser from 'phaser';
import { LOBBY_ASSETS, ASSET_KEYS, CHARACTER_ASSETS, LOBBY_SPRITES_ASSETS } from '../assets.js';
import CameraManager from '../managers/CameraManager.js';
import { Character } from '../Character.js';
import { ControlsManager } from '../managers/ControlsManager.js';
import windowManager from '../managers/windowManager.js';
import { NPC } from '../NPC.js';
import { CleanableObstacle } from '../CleanableObstacles.js';
import { saveCompletedQuest, getMissionCompletedList } from '../../../databaseConnection.js';
import { getSendUser } from '../../../script.js';

export class Lobby extends Phaser.Scene {
    constructor() {
        super({ key: 'Lobby' });
        console.log('Se ha creado el lobby!');
    }

    preload() {
        LOBBY_ASSETS.forEach((asset) => {
            this.load.image(asset.assetKey, asset.path);
        });

        CHARACTER_ASSETS.forEach((asset) => {
            this.load.image(asset.assetKey, asset.path);
        });

        LOBBY_SPRITES_ASSETS.forEach((asset) => {
            this.load.spritesheet(
                asset.assetKey,
                asset.path,
                {
                    frameWidth: 32,
                    frameHeight: 32
                });
        });

        Character.preload(this);
    }

    async create() {
        // Pausa con ESC
        this.input.keyboard.on('keydown-ESC', () => {
            this.openPauseMenu();
        });

        // Pausa al hacer clic fuera del canvas
        this.windowManager = new windowManager(this);

        this.windowManager.onClickOutsideCanvas(() => {
            this.openPauseMenu();
        });

        this.obstacles = this.physics.add.staticGroup();
        this.depthObjects = [];

        // Configuración del mapa
        const TILE_SIZE = 32;
        const mapaColumnas = 20;
        const mapaFilas = 20;

        const widthBackground = TILE_SIZE * mapaColumnas;
        const heightBackground = TILE_SIZE * mapaFilas;

        // Configuración de cámara
        this.cameraManager = new CameraManager(this);

        this.scale.resize(widthBackground, heightBackground);

        this.cameraManager.setup({
            zoom: 2,
            backgroundColor: '#87CEEB',
            bounds: {
                x: 0,
                y: 0,
                width: widthBackground,
                height: heightBackground
            }
        });

        // Límites del mundo
        this.physics.world.setBounds(
            0,
            0,
            widthBackground,
            heightBackground
        );

        // Fondo
        const fondoCesped = this.add.image(
            0,
            0,
            ASSET_KEYS.BACKGROUND
        ).setOrigin(0, 0);

        fondoCesped.setDisplaySize(
            widthBackground,
            heightBackground
        );

        // Controles
        this.controlsManager = new ControlsManager(this);

        // Jugador
        this.player = new Character(
            this,
            widthBackground / 2,
            heightBackground / 2,
            this.controlsManager,
            TILE_SIZE
        );

        this.cameraManager.follow(this.player);

        // Roca estática
        const rockObstacle = this.obstacles.create(
            TILE_SIZE * 8,
            TILE_SIZE * 5,
            ASSET_KEYS.ROCK
        );

        rockObstacle.setOrigin(0.5, 1);
        rockObstacle.setDisplaySize(72, 72);
        rockObstacle.refreshBody();

        rockObstacle.body.setSize(75, 40, false);
        rockObstacle.body.setOffset(-2, 30);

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

        const npcBlacksmithNormal = [
            'Hola noi!',
            'He perdut el meu martell, em pots ajudar?',
            'Moltes gràcies!'
        ];

        const npcBlacksmithOneTalk = [
            'Encara no ho has trobat?',
            'Torna quan ho hagis trobat.',
            'Vinga, estic esperant.'
        ];

        const npcBlacksmithCompletat = [
            'Si! Aquest és el meu martell!',
            'Moltes gràcies, noi.',
            'Té, aquesta és la teva recompensa.'
        ];

        this.obstaculosLimpios = 0;
        this.totalObstaculos = 3;
        this.primeraMissioCompletada = false;
        this.segonaMissioCompletada = false;
        this.enMissio = false;
        this.hammerFound = false;

        this.npc = new NPC(this, 520, 300, ASSET_KEYS.NPCSprite, npcBoscNormal, npcBoscOneTalk, npcBoscCompletat, TILE_SIZE * 3, "Missió 1", `Neteja el bosc (${this.obstaculosLimpios}/${this.totalObstaculos})`, 1);
        this.npcBS = new NPC(this, 520, 400, ASSET_KEYS.NPCSprite, npcBlacksmithNormal, npcBlacksmithOneTalk, npcBlacksmithCompletat, TILE_SIZE * 3, "Missió 2", 'Troba el martell.', 2);
        this.physics.add.collider(this.player, [this.npc, this.npcBS]);
        this.depthObjects.push(this.npc, this.npcBS);

        this.scene.launch('UIScene');

        this.cleanables = [
            new CleanableObstacle(this, 400, 137, ASSET_KEYS.TRASH1, this.npc, 1).setName('trash'),
            new CleanableObstacle(this, 615, 297, ASSET_KEYS.TRASH2, this.npc, 1).setName('trash'),
            new CleanableObstacle(this, 571, 119, ASSET_KEYS.TRASH3, this.npc, 1).setName('trash')
        ];

        this.cleanables.forEach(obs => {
            this.physics.add.collider(this.player, obs);
            this.depthObjects.push(obs);
        });

        this.hammer = new CleanableObstacle(this, 520, 500, ASSET_KEYS.ROCK, this.npcBS, 2).setName('hammer');
        this.physics.add.collider(this.player, this.hammer);
        this.depthObjects.push(this.hammer);

        this.events.on('obstacle:destroyed', (obstacle) => {

            if (!this.primeraMissioCompletada) {
                this.depthObjects = this.depthObjects.filter(obj => obj !== obstacle);
                if (obstacle.name !== "hammer") {
                    this.obstaculosLimpios++;
                }

                if (this.obstaculosLimpios >= this.totalObstaculos) {
                    // 1. Avisamos al NPC de que la misión está lista
                    this.npc.completeQuest();
                    saveCompletedQuest(getSendUser(), 1);

                    // 2. Actualizamos la UI a completada
                    this.events.emit('ui:update-quest', {
                        title: "Missió 1",
                        desc: "Torna a parlar amb el guardabosc.",
                        completed: true
                    });
                    this.primeraMissioCompletada = true;
                } else {
                    // Actualizamos el contador en la UI (ej. 1/3, 2/3)
                    this.events.emit('ui:update-quest', {
                        desc: `Neteja el bosc (${this.obstaculosLimpios}/${this.totalObstaculos})`
                    });
                }
            }

            if (obstacle.name === 'hammer') {
                this.hammerFound = true;
            }

            if (this.hammerFound) {
                this.npcBS.completeQuest();
                saveCompletedQuest(getSendUser(), 2);

                this.events.emit('ui:update-quest', {
                    title: "Missió 2",
                    desc: "Torna a parlar amb el ferrer legendari.",
                    completed: true
                });
                this.hammerFound = null;
            }
        });

        const llistaMissions = await getMissionCompletedList(getSendUser()) || [];

        llistaMissions.forEach(element => {
            if (element == 1) {
                this.npc.completeQuest();
                this.cleanables.forEach(element => {
                    element.destroy();
                });
            } else if (element == 2) {
                this.npcBS.completeQuest();
                this.hammer.destroy();
            }
        });
    }

    update() {
        if (this.npc.isChatting() || this.npcBS.isChatting()) {
            this.player.setVelocity(0, 0);
        } else {
            this.player.update();
        }

        this.npc.update(this.player);
        this.npcBS.update(this.player)
        makeDepths(this.player, this.depthObjects);

        this.cleanables.forEach(obs => {
            if (obs && obs.active) obs.update(this.player);
        });

        if (this.hammer && this.hammer.active) this.hammer.update(this.player);
    }

    openPauseMenu() {
        if (!this.scene.isActive('Lobby')) return;

        this.scene.pause();

        this.scene.launch('PauseMenu', {
            previousScene: this.scene.key
        });
    }

}

// Ordenación de profundidad
function makeDepths(player, objects) {
    objects.forEach(element => {
        const depthY = element.body
            ? element.body.bottom
            : element.y;

        element.setDepth(depthY);
    });

    player.setDepth(player.body.bottom);
}