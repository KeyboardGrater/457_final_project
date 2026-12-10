"use strict";

export class Enterance {
    constructor(x=0, z=0, wall="back") {
        this.position = vec3(x, 0, z);
        this.wall = wall;

        // Door and frame enlarged by 10%.
        this.width = 0.88;
        this.height = 2.2;
        this.depth = 0.11;

        this.frameWidth = 0.088;
        this.frameDepth = 0.154;

        this.modelMatrix = this.buildModelMatrix();
    }

    buildModelMatrix() {
        let x = this.position[0];
        const y = this.position[1];
        let z = this.position[2];

        // Keep the back of the door against the wall.
        const offset = 0.5 - this.depth / 2;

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

    render(renderer) {
        const sideways =
            this.wall === "left" || this.wall === "right";

        const color = vec4(1, 1, 1, 1);

        // Draw one rectangular part.
        // "along" moves horizontally along the wall.
        const drawPart = (along, y, width, height, depth, texture) => {
            const x = sideways ? 0 : along;
            const z = sideways ? along : 0;

            let modelMatrix = mult(
                this.modelMatrix,
                translate(x, y, z)
            );

            modelMatrix = mult(
                modelMatrix,
                scale(
                    sideways ? depth : width,
                    height,
                    sideways ? width : depth
                )
            );

            renderer.drawCube(
                modelMatrix,
                color,
                true,
                16,
                0.08,
                false,
                color,
                texture
            );
        };

        // Door.
        drawPart(
            0,
            this.height / 2,
            this.width,
            this.height,
            this.depth,
            renderer.textures.door
        );

        // Left and right frame pieces.
        const frameOffset = this.width / 2 + this.frameWidth / 2;

        for (const along of [-frameOffset, frameOffset]) {
            drawPart(
                along,
                this.height / 2,
                this.frameWidth,
                this.height,
                this.frameDepth,
                renderer.textures.trim
            );
        }

        // Top frame piece.
        drawPart(
            0,
            this.height + this.frameWidth / 2,
            this.width + 2 * this.frameWidth,
            this.frameWidth,
            this.frameDepth,
            renderer.textures.trim
        );

        // Hinges.
        const hingeAlong = -this.width / 2;
        const hingeOut = this.frameDepth / 2;
        const hingeDiameter = 0.0495;
        const hingeHeight = 0.176;

        for (const y of [0.385, this.height - 0.385]) {
            const x = sideways ? hingeOut : hingeAlong;
            const z = sideways ? hingeAlong : hingeOut;

            let hingeMatrix = mult(
                this.modelMatrix,
                translate(x, y, z)
            );

            hingeMatrix = mult(
                hingeMatrix,
                scale(hingeDiameter, hingeHeight, hingeDiameter)
            );

            renderer.drawCylinder(
                hingeMatrix,
                vec4(1, 1, 1, 1),
                true,
                40,
                0.3,
                renderer.textures.hinge
            );
        }
    }
}