import * as Phaser from 'phaser';
import { LOBBY_ASSETS, ASSET_KEYS, CHARACTER_ASSETS } from '../assets.js';
import CameraManager from '../managers/CameraManager.js';
import { Character } from '../Character.js';
import { ControlsManager } from '../managers/ControlsManager.js';
import windowManager from '../managers/windowManager.js';
import { NPC } from '../NPC.js';
import { CleanableObstacle } from '../CleanableObstacles.js';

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

        Character.preload(this);
    }

    create() {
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

        // Diálogos del NPC
        const npcBoscNormal = [
            'Hola noi!',
            'Ajudam a netejar el bosc.',
            'Moltes gràcies!'
        ];

        const npcBoscOneTalk = [
            'Ja has netejat el bosc?',
            'Torna quan ho hagis netejat.',
            'Moltes gràcies!'
        ];

        const npcBoscCompletat = [
            'Has deixat el bosc impecable!',
            'Ets un crack, moltes gràcies!'
        ];

        // Estado de la misión
        this.obstaculosLimpios = 0;
        this.totalObstaculos = 3;

        // NPC
        this.npc = new NPC(
            this,
            520,
            300,
            ASSET_KEYS.NPCSprite,
            npcBoscNormal,
            npcBoscOneTalk,
            npcBoscCompletat,
            TILE_SIZE * 3,
            'Missió 1',
            `Neteja el bosc (${this.obstaculosLimpios}/${this.totalObstaculos})`
        );

        this.physics.add.collider(this.player, this.npc);
        this.depthObjects.push(this.npc);

        // Interfaz de usuario
        this.scene.launch('UIScene');

        // Obstáculos limpiables
        this.cleanables = [
            new CleanableObstacle(this, 520, 200, ASSET_KEYS.ROCK),
            new CleanableObstacle(this, 450, 220, ASSET_KEYS.ROCK),
            new CleanableObstacle(this, 480, 150, ASSET_KEYS.ROCK)
        ];

        this.cleanables.forEach(obs => {
            this.physics.add.collider(this.player, obs);
            this.depthObjects.push(obs);
        });

        // Evento de destrucción de obstáculos
        this.events.on('obstacle:destroyed', (obstacle) => {
            this.depthObjects = this.depthObjects.filter(
                obj => obj !== obstacle
            );

            this.obstaculosLimpios++;

            if (this.obstaculosLimpios >= this.totalObstaculos) {
                this.npc.completeQuest();

                this.events.emit('ui:update-quest', {
                    title: 'Missió 1',
                    desc: 'Torna a parlar amb el guardabosc.',
                    completed: true
                });
            } else {
                this.events.emit('ui:update-quest', {
                    desc: `Neteja el bosc (${this.obstaculosLimpios}/${this.totalObstaculos})`
                });
            }
        });
    }

    update() {
        // Movimiento del jugador
        if (this.npc.isChatting()) {
            this.player.setVelocity(0, 0);
        } else {
            this.player.update();
        }

        // Actualización del NPC
        this.npc.update(this.player);

        // Ordenación de profundidad
        makeDepths(this.player, this.depthObjects);

        // Actualización de obstáculos limpiables
        this.cleanables.forEach(obs => {
            if (obs && obs.active) {
                obs.update(this.player);
            }
        });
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