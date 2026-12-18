export class WindowManager {

    constructor(scene) {
        this.scene = scene;
    }

    onClickOutsideCanvas(callback) {

        const handler = (event) => {

            // Comprobamos si el clic se ha producido fuera del canvas
            if (!this.scene.game.canvas.contains(event.target) && event.target.id !== "btn_logout") {
                callback(event);
            }
        };

        document.addEventListener('pointerdown', handler);

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Tab') {
                handler(event);
            }
        });


        // Limpiamos el evento cuando la escena se detenga
        this.scene.events.once('shutdown', () => {
            document.removeEventListener('pointerdown', handler);
        });
    }
}

export default WindowManager;