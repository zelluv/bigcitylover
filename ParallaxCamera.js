/**
 * ParallaxCamera - A module for managing infinite scrolling with parallax layers
 * 
 * This module provides a camera system that supports:
 * - Infinite scrolling in any direction
 * - Multiple parallax layers with different scroll factors
 * - Automatic tile wrapping for seamless infinite scrolling
 */
class ParallaxCamera {
    constructor(scene, config = {}) {
        this.scene = scene;
        this.layers = [];
        
        // Camera position (independent of Phaser's camera)
        this.x = config.x || 0;
        this.y = config.y || 0;
        
        // Scroll speed
        this.scrollSpeed = config.scrollSpeed || 5;
        
        // Viewport dimensions
        this.viewportWidth = config.width || scene.cameras.main.width;
        this.viewportHeight = config.height || scene.cameras.main.height;
    }
    
    /**
     * Add a parallax layer
     * @param {Object} config - Layer configuration
     * @param {number} config.depth - Z-depth for rendering order
     * @param {number} config.scrollFactor - How fast this layer scrolls (0-1, where 1 is camera speed)
     * @param {Function} config.renderTile - Function to render a single tile
     * @param {number} config.tileWidth - Width of each tile
     * @param {number} config.tileHeight - Height of each tile
     */
    addLayer(config) {
        const layer = {
            depth: config.depth || 0,
            scrollFactor: config.scrollFactor || 1,
            renderTile: config.renderTile,
            tileWidth: config.tileWidth || 256,
            tileHeight: config.tileHeight || 256,
            tiles: new Map(), // Store rendered tiles by key "x,y"
            container: this.scene.add.container(0, 0)
        };
        
        layer.container.setDepth(config.depth || 0);
        this.layers.push(layer);
        
        // Sort layers by depth
        this.layers.sort((a, b) => a.depth - b.depth);
        
        return layer;
    }
    
    /**
     * Update camera position
     * @param {number} dx - Change in x position
     * @param {number} dy - Change in y position
     */
    scroll(dx, dy) {
        this.x += dx;
        this.y += dy;
        this.updateLayers();
    }
    
    /**
     * Set camera position directly
     * @param {number} x - X position
     * @param {number} y - Y position
     */
    setPosition(x, y) {
        this.x = x;
        this.y = y;
        this.updateLayers();
    }
    
    /**
     * Update all layers based on current camera position
     */
    updateLayers() {
        this.layers.forEach(layer => {
            this.updateLayer(layer);
        });
    }
    
    /**
     * Update a single layer
     * @param {Object} layer - The layer to update
     */
    updateLayer(layer) {
        // Calculate the parallax offset for this layer
        const offsetX = this.x * layer.scrollFactor;
        const offsetY = this.y * layer.scrollFactor;
        
        // Calculate which tiles should be visible
        const startTileX = Math.floor((offsetX - this.viewportWidth) / layer.tileWidth);
        const endTileX = Math.ceil((offsetX + this.viewportWidth * 2) / layer.tileWidth);
        const startTileY = Math.floor((offsetY - this.viewportHeight) / layer.tileHeight);
        const endTileY = Math.ceil((offsetY + this.viewportHeight * 2) / layer.tileHeight);
        
        // Track which tiles should exist
        const neededTiles = new Set();
        
        // Create or update tiles
        for (let tileX = startTileX; tileX <= endTileX; tileX++) {
            for (let tileY = startTileY; tileY <= endTileY; tileY++) {
                const key = `${tileX},${tileY}`;
                neededTiles.add(key);
                
                if (!layer.tiles.has(key)) {
                    // Create new tile
                    const tile = this.createTile(layer, tileX, tileY);
                    layer.tiles.set(key, tile);
                }
                
                // Update tile position
                const tile = layer.tiles.get(key);
                if (tile) {
                    const screenX = tileX * layer.tileWidth - offsetX;
                    const screenY = tileY * layer.tileHeight - offsetY;
                    
                    if (tile.setPosition) {
                        tile.setPosition(screenX, screenY);
                    }
                }
            }
        }
        
        // Remove tiles that are no longer visible
        const tilesToRemove = [];
        layer.tiles.forEach((tile, key) => {
            if (!neededTiles.has(key)) {
                tilesToRemove.push(key);
                if (tile.destroy) {
                    tile.destroy();
                }
            }
        });
        
        tilesToRemove.forEach(key => layer.tiles.delete(key));
    }
    
    /**
     * Create a tile for a layer
     * @param {Object} layer - The layer
     * @param {number} tileX - Tile X coordinate
     * @param {number} tileY - Tile Y coordinate
     */
    createTile(layer, tileX, tileY) {
        const tile = layer.renderTile(tileX, tileY, layer.tileWidth, layer.tileHeight);
        
        if (tile) {
            layer.container.add(tile);
        }
        
        return tile;
    }
    
    /**
     * Get current camera position
     */
    getPosition() {
        return { x: this.x, y: this.y };
    }
    
    /**
     * Destroy the parallax camera and all its layers
     */
    destroy() {
        this.layers.forEach(layer => {
            layer.tiles.forEach(tile => {
                if (tile.destroy) {
                    tile.destroy();
                }
            });
            layer.tiles.clear();
            if (layer.container.destroy) {
                layer.container.destroy();
            }
        });
        this.layers = [];
    }
}
