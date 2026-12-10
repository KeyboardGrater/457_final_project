"use strict";

export class Monster {
    constructor(x, z, options = {}) {
        this.x = x;
        this.z = z;
        this.position = vec3(x, 0, z);
        this.color = options.color ?? vec4(0.85, 0.15, 0.2, 1);
        this.scaleVec = options.scale ?? vec3(0.8, 1.0, 0.8);
    }

    // Sync vec3 position if x/z changes (or update x/z if moving in world space)
    setGridPosition(x, z) {
        this.x = x;
        this.z = z;
        this.position = vec3(x, 0, z);
    }

    // Tile-based collision: true when player is on the same rounded grid cell
    collidesWithPlayer(player) {
        const px = Math.round(player.position[0]);
        const pz = Math.round(player.position[2]);
        return px === this.x && pz === this.z;
    }

    // Continuous XZ distance check (useful if player/monster interpolates between tiles)
    collidesWithPlayerRadius(player, hitRadius = 0.65) {
        const dx = player.position[0] - this.position[0];
        const dz = player.position[2] - this.position[2];
        return Math.hypot(dx, dz) < hitRadius;
    }

    render(renderer) {
        let modelMatrix = translate(this.position[0], 0.5, this.position[2]);
        modelMatrix = mult(
            modelMatrix,
            scale(this.scaleVec[0], this.scaleVec[1], this.scaleVec[2])
        );

        // Adjust to match your renderer's draw signature (e.g., drawSquare / textured mesh)
        renderer.drawSquare(
            modelMatrix,
            this.color,
            true,
            16,
            0.05,
            false,
            vec4(1, 1, 1, 1),
            renderer.textures?.monster ?? null,
            vec2(1, 1)
        );
    }
}
