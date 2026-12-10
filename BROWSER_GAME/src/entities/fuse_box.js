"use strict";

export class FuseBox {
    constructor(x = 0, z = 0, wall = "left") {
        this.position = vec3(x, 1.3, z);
        this.active = false;
        this.wall = wall;
        this.modelMatrix = this.buildModelMatrix();
    }

    buildModelMatrix() {
        let x = this.position[0];
        const y = this.position[1];
        let z = this.position[2];

        // Move the box against its wall.
        const offset = 0.4;

        switch (this.wall) {
            case "left":
                x -= offset;
                break;

            case "right":
                x += offset;
                break;

            case "back":
                z -= offset;
                break;

            case "front":
                z += offset;
                break;
        }

        return translate(x, y, z);
    }

    turnOn() {
        this.active = true;
    }

    render(renderer) {
        // Swap width and depth for boxes on the left and right walls.
        const sideways = this.wall === "left" || this.wall === "right";
        const width = sideways ? 0.05 : 0.5;
        const depth = sideways ? 0.5 : 0.05;

        const boxMatrix = mult(
            this.modelMatrix,
            scale(width, 0.8, depth)
        );

        // Green when turned on; original texture colors when off.
        const color = this.active
            ? vec4(0.35, 1, 0.35, 1)
            : vec4(1, 1, 1, 1);

        renderer.drawCube(
            boxMatrix,
            color,
            true,
            40,
            0.3,
            false,
            vec4(1, 1, 1, 1),
            renderer.textures.fuseBox
        );
    }
}