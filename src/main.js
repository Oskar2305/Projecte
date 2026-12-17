import StartGame from './game/main.js';

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        StartGame('game_container');
    });
} else {
    StartGame('game_container');
}
