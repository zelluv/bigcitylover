/**
 * CityScene - Demo scene showing a city landscape with 5 parallax layers
 */
class CityScene extends Phaser.Scene {
    constructor() {
        super({ key: 'CityScene' });
    }
    
    create() {
        // Create gradient background
        this.createGradientBackground();
        
        // Initialize parallax camera
        this.parallaxCamera = new ParallaxCamera(this, {
            x: 0,
            y: 0,
            width: this.cameras.main.width,
            height: this.cameras.main.height,
            scrollSpeed: 5
        });
        
        // Define layer colors (from darkest/closest to lightest/farthest)
        const layerColors = [
            { r: 30, g: 30, b: 30 },    // Layer 0 (foreground)
            { r: 46, g: 46, b: 46 },    // Layer 1
            { r: 80, g: 80, b: 80 },    // Layer 2
            { r: 123, g: 123, b: 123 }, // Layer 3
            { r: 200, g: 200, b: 200 }  // Layer 4 (background)
        ];
        
        // Create 5 parallax layers
        for (let i = 0; i < 5; i++) {
            const depth = 4 - i; // Layer 0 gets depth 4 (front), Layer 4 gets depth 0 (back)
            const scrollFactor = 1.0 - (i * 0.2); // 1.0, 0.8, 0.6, 0.4, 0.2 (foreground moves faster)
            const color = layerColors[i];
            
            this.parallaxCamera.addLayer({
                depth: depth,
                scrollFactor: scrollFactor,
                tileWidth: 800,
                tileHeight: this.cameras.main.height * 5, // Buildings are 5 screen heights tall
                renderTile: (tileX, tileY, width, height) => {
                    // Only render the middle row (y=0) for buildings
                    if (tileY !== 0) {
                        return this.createEmptyTile(tileX, tileY, width, height);
                    }
                    return this.createCityTile(tileX, tileY, width, height, color, i);
                }
            });
        }
        
        // Set up keyboard controls
        this.cursors = this.input.keyboard.createCursorKeys();
        
        // Initial render
        this.parallaxCamera.updateLayers();
    }
    
    /**
     * Create a vertical gradient background
     */
    createGradientBackground() {
        const width = this.cameras.main.width;
        const height = this.cameras.main.height * 10; // Make it tall enough
        
        // Create a render texture for the gradient
        const gradientTexture = this.add.graphics();
        gradientTexture.setDepth(-1000); // Behind everything
        
        // Define gradient stops (color and position as percentage of height)
        const gradientStops = [
            { pos: 0.0, color: { r: 20, g: 30, b: 80 } },      // Dark blue at top
            { pos: 0.2, color: { r: 40, g: 50, b: 120 } },     // Medium blue
            { pos: 0.4, color: { r: 80, g: 70, b: 140 } },     // Blue-purple
            { pos: 0.6, color: { r: 160, g: 120, b: 180 } },   // Light purple
            { pos: 0.75, color: { r: 220, g: 160, b: 100 } },  // Ochre orange
            { pos: 0.9, color: { r: 255, g: 240, b: 200 } },   // Light orange-yellow
            { pos: 1.0, color: { r: 255, g: 250, b: 229 } }    // Light yellow (#fffae5)
        ];
        
        // Draw the gradient by drawing many horizontal lines
        for (let y = 0; y < height; y++) {
            const normalizedY = y / height;
            
            // Find which gradient segment we're in
            let color;
            for (let i = 0; i < gradientStops.length - 1; i++) {
                const stop1 = gradientStops[i];
                const stop2 = gradientStops[i + 1];
                
                if (normalizedY >= stop1.pos && normalizedY <= stop2.pos) {
                    // Interpolate between the two colors
                    const segmentProgress = (normalizedY - stop1.pos) / (stop2.pos - stop1.pos);
                    color = {
                        r: Math.round(stop1.color.r + (stop2.color.r - stop1.color.r) * segmentProgress),
                        g: Math.round(stop1.color.g + (stop2.color.g - stop1.color.g) * segmentProgress),
                        b: Math.round(stop1.color.b + (stop2.color.b - stop1.color.b) * segmentProgress)
                    };
                    break;
                }
            }
            
            if (color) {
                gradientTexture.fillStyle(Phaser.Display.Color.GetColor(color.r, color.g, color.b), 1);
                gradientTexture.fillRect(-width * 5, y - height * 0.8, width * 10, 1);
            }
        }
        
        // Store reference for potential updates
        this.gradientBackground = gradientTexture;
    }
    
    /**
     * Create empty tile for sky or ground
     */
    createEmptyTile(tileX, tileY, width, height) {
        const container = this.add.container(0, 0);
        const graphics = this.add.graphics();
        
        if (tileY < 0) {
            // Sky tiles (above buildings) - already matches background
            // No need to draw anything, background shows through
        } else {
            // Ground tiles (below buildings) - dark ground
            graphics.fillStyle(Phaser.Display.Color.GetColor(5, 5, 5), 1);
            graphics.fillRect(0, 0, width, height);
        }
        
        container.add(graphics);
        return container;
    }
    
    /**
     * Create a city tile with procedurally generated buildings
     */
    createCityTile(tileX, tileY, width, height, color, layerIndex) {
        const container = this.add.container(0, 0);
        const graphics = this.add.graphics();
        
        // Use tile coordinates AND layer index as seed for unique generation per layer
        const seed = tileX * 1000 + tileY + layerIndex * 54321;
        
        // Generate buildings for this tile
        const numBuildings = 5 + (layerIndex * 2); // More buildings in foreground
        const avgBuildingWidth = width / numBuildings;
        
        // Ground level is at the bottom of the tile
        const groundLevel = height;
        
        let currentX = 0;
        for (let i = 0; i < numBuildings; i++) {
            // Pseudo-random height based on position and seed
            const heightSeed = this.pseudoRandom(seed + i * 123);
            
            // Building height is the same for all layers on average
            const minHeight = height * 0.6;
            const maxHeight = height * 0.85;
            const buildingHeight = minHeight + heightSeed * (maxHeight - minHeight);
            
            // Variable building width
            const widthSeed = this.pseudoRandom(seed + i * 234);
            const minBuildingWidth = avgBuildingWidth * 0.5;
            const maxBuildingWidth = avgBuildingWidth * 1.5;
            const buildingWidth = minBuildingWidth + widthSeed * (maxBuildingWidth - minBuildingWidth);
            
            // Variable gap between buildings
            const gapSeed = this.pseudoRandom(seed + i * 345);
            const minGap = 4;
            const maxGap = avgBuildingWidth;
            const gap = minGap + gapSeed * (maxGap - minGap);
            
            const x = currentX;
            const y = groundLevel - buildingHeight;
            
            // Draw building
            graphics.fillStyle(Phaser.Display.Color.GetColor(color.r, color.g, color.b), 1);
            graphics.fillRect(x, y, buildingWidth, buildingHeight);
            
            currentX += buildingWidth + gap;
            
            // Add windows
            const windowSize = 4;
            const windowSpacing = 10;
            const windowColor = Phaser.Display.Color.GetColor(
                Math.min(255, color.r + 40),
                Math.min(255, color.g + 40),
                Math.min(255, color.b + 20)
            );
            
            // Random window pattern
            const windowSeed = this.pseudoRandom(seed + i * 456);
            if (windowSeed > 0.3) { // Some buildings have windows
                graphics.fillStyle(windowColor, 0.8);
                
                for (let wx = x + 8; wx < x + buildingWidth - 8; wx += windowSpacing) {
                    for (let wy = y + 10; wy < y + buildingHeight - 10; wy += windowSpacing) {
                        // Randomly light some windows
                        if (this.pseudoRandom(seed + wx + wy) > 0.5) {
                            graphics.fillRect(wx, wy, windowSize, windowSize);
                        }
                    }
                }
            }
            
            // Add rooftop details
            if (this.pseudoRandom(seed + i * 789) > 0.6) {
                const roofColor = Phaser.Display.Color.GetColor(
                    Math.max(0, color.r - 10),
                    Math.max(0, color.g - 10),
                    Math.max(0, color.b - 10)
                );
                graphics.fillStyle(roofColor, 1);
                
                // Antenna or rooftop structure
                const roofX = x + buildingWidth / 2 - 2;
                const roofHeight = 20 + this.pseudoRandom(seed + i * 999) * 30;
                graphics.fillRect(roofX, y - roofHeight, 4, roofHeight);
            }
        }
        
        // Draw ground area (dark ground below buildings)
        const groundHeight = 20;
        graphics.fillStyle(Phaser.Display.Color.GetColor(5, 5, 5), 1);
        graphics.fillRect(0, groundLevel, width, groundHeight);
        
        container.add(graphics);
        return container;
    }
    
    /**
     * Simple pseudo-random number generator
     * Returns a value between 0 and 1
     */
    pseudoRandom(seed) {
        const x = Math.sin(seed) * 10000;
        return x - Math.floor(x);
    }
    
    update(time, delta) {
        // Handle keyboard input for scrolling
        const speed = 15;
        let dx = 0;
        let dy = 0;
        
        if (this.cursors.left.isDown) {
            dx = -speed;
        } else if (this.cursors.right.isDown) {
            dx = speed;
        }
        
        if (this.cursors.up.isDown) {
            dy = -speed;
        } else if (this.cursors.down.isDown) {
            dy = speed;
        }
        
        if (dx !== 0 || dy !== 0) {
            this.parallaxCamera.scroll(dx, dy);
        }
    }
}
