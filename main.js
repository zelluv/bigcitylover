/**
 * Main game configuration and initialization
 */

const config = {
    type: Phaser.AUTO,
    width: 1200,
    height: 800,
    parent: 'game-container',
    backgroundColor: '#0a0a0a',
    scene: [CityScene],
    pixelArt: false,
    antialias: true
};

const game = new Phaser.Game(config);
