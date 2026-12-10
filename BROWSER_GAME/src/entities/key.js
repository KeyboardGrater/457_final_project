"use strict";

export class Key {
    constructor(x = 0, z = 0) {
        // The floor is at y = 0; this raises the key slightly above it.
        this.position = vec3(x, 0.028, z);
        this.rotation = Math.random() * 360;
    }

    render(renderer, parentMatrix = null) {
        const color = vec4(1, 1, 1, 1);
        const texture = renderer.textures.brass;

        let baseMatrix;

        if (parentMatrix) {
            baseMatrix = parentMatrix;
        } else {
            baseMatrix = mult(
                translate(
                    this.position[0],
                    this.position[1],
                    this.position[2]
                ),
                rotateY(this.rotation)
            );
            baseMatrix = mult(baseMatrix, scale(0.8, 0.8, 0.8));
        }

        const drawPiece = (x, z, width, depth) => {
            let modelMatrix = mult(baseMatrix, translate(x, 0, z));
            modelMatrix = mult(modelMatrix, scale(width, 0.035, depth));

            renderer.drawCube(
                modelMatrix,
                color,
                true,
                80,
                1.0,
                false,
                color,
                texture
            );
        };

        // Square bow.
        drawPiece(-0.28, -0.112, 0.28, 0.055);
        drawPiece(-0.28,  0.112, 0.28, 0.055);
        drawPiece(-0.392, 0, 0.055, 0.17);
        drawPiece(-0.168, 0, 0.055, 0.17);

        // Shaft and teeth.
        drawPiece(0.105, 0, 0.58, 0.055);
        drawPiece(0.255, 0.052, 0.055, 0.105);
        drawPiece(0.385, 0.052, 0.055, 0.105);
    }

    renderOnWaist(renderer, playerMatrix) {
        let keyMatrix = mult(
            playerMatrix,
            translate(0.26, 0.86, 0.26)
        );

        // Follow the curve around the hip.
        keyMatrix = mult(keyMatrix, rotateY(-45));

        // Hang straight down without tilting into the pants.
        keyMatrix = mult(keyMatrix, rotateZ(-90));

        keyMatrix = mult(keyMatrix, scale(0.32, 0.32, 0.32));

        // Save the current ambient.
        const previousAmbient = renderer.gl.getUniform(
            renderer.program,
            renderer.ambientLoc
        );

        // Draw the waist key with 0.65 ambient.
        renderer.gl.uniform1f(renderer.ambientLoc, 0.65);
        this.render(renderer, keyMatrix);

        // Restore ambient for the rest of the room.
        renderer.gl.uniform1f(renderer.ambientLoc, previousAmbient);
    }
}
