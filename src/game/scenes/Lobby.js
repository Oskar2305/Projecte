import * as Phaser from 'phaser';

import {
    LOBBY_ASSETS,
    LOBBY_SPRITES_ASSETS,
    ASSET_KEYS,
    NPC_PORTRAIT_ASSETS
} from '../assets.js';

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

        LOBBY_SPRITES_ASSETS.forEach((asset) => {
            this.load.spritesheet(
                asset.assetKey,
                asset.path,
                {
                    frameWidth: 32,
                    frameHeight: 32
                }
            );
        });

        NPC_PORTRAIT_ASSETS.forEach((asset) => {
            this.load.image(asset.assetKey, asset.path);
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
            631,
            480,
            ASSET_KEYS.ROCK
        );

        rockObstacle.setOrigin(0.5, 1);
        rockObstacle.setDisplaySize(48, 48);
        rockObstacle.refreshBody();

        rockObstacle.body.setSize(75, 40, false);
        //rockObstacle.body.setOffset(-2, 30);

        this.physics.add.collider(this.player, this.obstacles);

        this.depthObjects.push(rockObstacle);

        // Diálogos del guardabosque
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

        // Diálogos del herrero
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

        // Diálogos de Juan
        const npcJuan = [
            'Hola, sóc el Juan',
            'Jo abans podia córrer en llibertat...',
            "però algú va decidir que m'havia de quedar tancat.",
            'El meu somni és poder tornar a cavalcar lliurement algun dia...',
            'Es a dir, brf, bruf, iii, hi'
        ];

        const npcJuanHorse = [
            'brf, bruf',
            'iii, hi'
        ];

        // Diálogos de florista
        const npcFloristaNormal = [
            'Hola, noi.',
            'Pots treure les males plantes? Estic ocupada amb això...',
            'Que què estic fent dius? Pues...',
            'Estic molt ocupada.'
        ]

        const npcFloristaOneTalk = [
            '. . .',
            '(Està ocupada, és millor no molestar-la.)'
        ]

        const npcFloristaCompletad = [
            'Moltes gràcies noi!',
            'Les meves plantes ja poden creixer sense problemes!',
            "Ara puc seguir cuinan, ja et pots anar."
        ]

        // Dialogos final
        const npcBalNormal = [
            'Encara no estàs preparat.',
            'Segueix el teu viatje i torna a mi quan estiguis preparat.'
        ];

        const npcBalComplet = [
            'Has ajudat a millorar el bosc.',
            'Bona feina. Té, la teva recompensa.'
        ];

        // Variables de misiones
        this.obstaculosLimpios = 0;
        this.totalObstaculos = 3;
        this.herbesTretes = 0;
        this.totalHerbes = 5;
        this.missionsCompletades = 0;
        this.primeraMissioCompletada = false;
        this.segonaMissioCompletada = false;
        this.terceraMissioCompletada = false;
        this.quartaMissioCompletada = false;
        this.enMissio = false;
        this.hammerFound = false;

        // NPC Guardabosque
        this.npc = new NPC(
            this,
            507,
            137,
            ASSET_KEYS.NPCBosc,
            npcBoscNormal,
            npcBoscOneTalk,
            npcBoscCompletat,
            TILE_SIZE * 3,
            'Missió 1',
            `Neteja el bosc (${this.obstaculosLimpios}/${this.totalObstaculos})`,
            ASSET_KEYS.NPC_PORTRAIT_BOSC,
            null,
            true,
            1
        );

        // NPC Herrero
        this.npcBS = new NPC(
            this,
            535,
            520,
            ASSET_KEYS.NPCSprite,
            npcBlacksmithNormal,
            npcBlacksmithOneTalk,
            npcBlacksmithCompletat,
            TILE_SIZE * 3,
            'Missió 2',
            'Troba el martell.',
            ASSET_KEYS.NPC_PORTRAIT_BS,
            true,
            true,
            2
        );

        // NPC Juan: imagen estática y sin misión
        this.npcJUAN = new NPC(
            this,
            602,
            72,
            ASSET_KEYS.NPCJuan,
            npcJuan,
            npcJuanHorse,
            [],
            TILE_SIZE * 3,
            null,
            null,
            ASSET_KEYS.NPC_PORTRAIT_JUAN,
            false,
            false,
            null
        );

        this.npcFlorista = new NPC(
            this,
            150,
            390,
            ASSET_KEYS.NPCFlorista,
            npcFloristaNormal,
            npcFloristaOneTalk,
            npcFloristaCompletad,
            TILE_SIZE * 3,
            'Missió 3',
            `Regar les plantes (${this.herbesTretes}/${this.totalHerbes})`,
            ASSET_KEYS.NPC_PORTRAIT_FL,
            false,
            true,
            3
        );

        this.npcBal = new NPC(
            this,
            288,
            126,
            ASSET_KEYS.NPCBal,
            npcBalNormal,
            null,
            npcBalComplet,
            TILE_SIZE * 3,
            null,
            null,
            ASSET_KEYS.NPC_PORTRAIT_BAL,
            false,
            false,
            4
        );

        // Colisiones y profundidad de los NPC
        this.physics.add.collider(
            this.player,
            [this.npc, this.npcBS, this.npcJUAN, this.npcFlorista, this.npcBal]
        );

        this.depthObjects.push(
            this.npc,
            this.npcBS,
            this.npcJUAN,
            this.npcFlorista,
            this.npcBal
        );

        this.scene.launch('UIScene');

        // Objetos limpiables
        this.cleanables = [
            new CleanableObstacle(this, 400, 137, ASSET_KEYS.TRASH1, this.npc, 1).setName('trash'),
            new CleanableObstacle(this, 615, 297, ASSET_KEYS.TRASH2, this.npc, 1).setName('trash'),
            new CleanableObstacle(this, 571, 119, ASSET_KEYS.TRASH3, this.npc, 1).setName('trash')
        ];

        this.cleanables.forEach(obs => {
            this.physics.add.collider(this.player, obs);
            this.depthObjects.push(obs);
        });

        // Martillo del herrero
        this.hammer = new CleanableObstacle(
            this,
            70, 57,
            ASSET_KEYS.HAMMERQUEST,
            this.npcBS,
            2
        ).setName('hammer');

        this.physics.add.collider(this.player, this.hammer);
        this.depthObjects.push(this.hammer);

        //Herbes
        this.removeable = [
            new CleanableObstacle(this, 143, 503, ASSET_KEYS.GRASS, this.npcFlorista, 3).setName('herba'),
            new CleanableObstacle(this, 53, 503, ASSET_KEYS.GRASS, this.npcFlorista, 3).setName('herba'),
            new CleanableObstacle(this, 53, 567, ASSET_KEYS.GRASS, this.npcFlorista, 3).setName('herba'),
            new CleanableObstacle(this, 143, 567, ASSET_KEYS.GRASS, this.npcFlorista, 3).setName('herba'),
            new CleanableObstacle(this, 100, 600, ASSET_KEYS.GRASS, this.npcFlorista, 3).setName('herba')
        ]

        this.removeable.forEach(obs => {
            this.physics.add.collider(this.player, obs);
            this.depthObjects.push(obs);
        });

        // Evento de destrucción de obstáculos
        this.events.on('obstacle:destroyed', (obstacle) => {

            if (obstacle.name === 'trash' && !this.primeraMissioCompletada) {
                this.depthObjects = this.depthObjects.filter(
                    obj => obj !== obstacle
                );

                if (obstacle.name !== 'hammer' && obstacle.name !== 'herba') {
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
                    this.missionsCompletades += 1;
                } else {
                    // Actualizamos el contador en la UI (ej. 1/3, 2/3)
                    this.events.emit('ui:update-quest', {
                        desc: `Neteja el bosc (${this.obstaculosLimpios}/${this.totalObstaculos})`
                    });
                }
            }

            if (obstacle.name === 'hammer' && !this.segonaMissioCompletada) {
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
                    this.segonaMissioCompletada = true;
                    this.missionsCompletades += 1;
                }
            }

            if (obstacle.name === 'herba' && !this.terceraMissioCompletada) {
                this.depthObjects = this.depthObjects.filter(
                    obj => obj !== obstacle
                );

                if (obstacle.name !== 'hammer' && obstacle.name !== 'trash') {
                    this.herbesTretes++;
                }

                if (this.herbesTretes >= this.totalHerbes) {
                    this.npcFlorista.completeQuest();
                    saveCompletedQuest(getSendUser(), 3);

                    this.events.emit('ui:update-quest', {
                        title: "Missió 3",
                        desc: "Torna a parlar amb la florista.",
                        completed: true
                    });
                    this.terceraMissioCompletada = true;
                    this.missionsCompletades += 1;
                } else {
                    this.events.emit('ui:update-quest', {
                        desc: `Treu les plantes (${this.herbesTretes}/${this.totalHerbes})`
                    });
                }
            }
        });

        const llistaMissions = await getMissionCompletedList(getSendUser()) || [];

        llistaMissions.forEach(element => {
            if (element == 1) {
                this.npc.completeQuest();
                this.cleanables.forEach(element => {
                    element.destroy();
                });
                this.missionsCompletades += 1;
            } else if (element == 2) {
                this.npcBS.completeQuest();
                this.hammer.destroy();
                this.missionsCompletades += 1;
            } else if (element == 3) {
                this.npcFlorista.completeQuest();
                this.removeable.forEach(element => {
                    element.destroy();
                })
                this.missionsCompletades += 1;
            }
        });

        // Colisiones invisibles del mapa
        const addGhostWall = (x, y, width, height) => {
            const zone = this.add.zone(
                x + width / 2,
                y + height / 2,
                width,
                height
            );

            this.physics.add.existing(zone, true);
            this.obstacles.add(zone);
        };

        addGhostWall(424, 143, 10, 20);
        addGhostWall(390, 50, 168, 90);
        addGhostWall(560, 100, 90, 8);
        addGhostWall(0, 310, 265, 50);
        addGhostWall(193, 360, 72, 82);
        addGhostWall(193, 471, 72, 167);
        addGhostWall(267, 612, 370, 167);
        addGhostWall(48, 360, 67, 58);
        addGhostWall(32, 396, 10, 10);
        addGhostWall(0, 315, 26, 330);
        addGhostWall(0, 635, 200, 5);
        addGhostWall(632, 290, 5, 310);
        addGhostWall(615, 110, 15, 180);
        addGhostWall(538, 126, 11, 20);
        addGhostWall(363, 133, 10, 20);
        addGhostWall(370, 120, 30, 20);
        addGhostWall(340, 120, 20, 30);
        addGhostWall(300, 120, 16, 30);
        addGhostWall(284, 105, 16, 30);
        addGhostWall(284, 105, 80, 13);
        addGhostWall(253, 105, 19, 33);
        addGhostWall(223, 102, 19, 33);
        addGhostWall(191, 105, 19, 33);
        addGhostWall(178, 100, 15, 33);
        addGhostWall(170, 87, 15, 33);
        addGhostWall(164, 73, 15, 33);
        addGhostWall(156, 64, 15, 33);
        addGhostWall(144, 0, 15, 78);
        addGhostWall(70, 58, 15, 10);
        addGhostWall(0, 0, 150, 10);
        addGhostWall(0, 0, 45, 200);
        addGhostWall(0, 200, 120, 110);
        addGhostWall(100, 200, 50, 60);
        addGhostWall(110, 170, 30, 70);
        addGhostWall(90, 195, 11, 30);
        addGhostWall(50, 170, 11, 30);
        addGhostWall(45, 138, 11, 32);
        addGhostWall(123, 230, 10, 60);

        this.physics.add.collider(this.player, this.obstacles);
    }

    update() {
        if (
            this.npc.isChatting() ||
            this.npcBS.isChatting() ||
            this.npcJUAN.isChatting() ||
            this.npcFlorista.isChatting() ||
            this.npcBal.isChatting()
        ) {
            this.player.setVelocity(0, 0);
        } else {
            this.player.update();
        }

        this.npc.update(this.player);
        this.npcBS.update(this.player);
        this.npcJUAN.update(this.player);
        this.npcFlorista.update(this.player);
        this.npcBal.update(this.player);

        makeDepths(this.player, this.depthObjects);

        this.cleanables.forEach(obs => {
            if (obs && obs.active) {
                obs.update(this.player);
            }
        });

        if (this.hammer && this.hammer.active) {
            this.hammer.update(this.player);
        }

        this.removeable.forEach(obs => {
            if (obs && obs.active) {
                obs.update(this.player);
            }
        })

        if (this.missionsCompletades >= 3 && !this.quartaMissioCompletada) {
            this.quartaMissioCompletada = true;
            this.npcBal.completeQuest();
            saveCompletedQuest(getSendUser(), 4);
        }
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
