"use strict";

import { FLOOR_TILE_STATUSES } from "../types_and_constants/room_data_types.js";

export class Player {
    constructor(objectGrid) {
        this.position = vec3(0, 0, 0);
        this.rotation = vec3(0, 0, 0); // X, Y, Z rotation in degrees
        
        this.scale = 1;
        this.health = 3;
        this.hasKey = false;
        this.color = (vec4(0.1,0.5,0.6,1));

        //control animation to move one block
        this.moveDuration = 0.2; // One second per step
        this.moveRemaining = 0;
        this.moveDirection = vec3(0, 0, 0);
        this.objectGrid = objectGrid;
        this.collisionTracker = {
            colliding: false,
            count: 0,
            lastCollision: null
        };
    }

    buildModelMatrix() {
        const progress = 1 - this.moveRemaining;
        const bounce = this.moveRemaining > 0 ? Math.sin(progress * Math.PI) : 0;

        let modelMatrix = translate(this.position[0], this.position[1] + bounce * 0.2, this.position[2]);

        const shear = mat4();
        shear[0][1] = -this.moveDirection[0] * bounce * 0.2;
        shear[2][1] = -this.moveDirection[2] * bounce * 0.2;

        modelMatrix = mult(modelMatrix, shear);
        modelMatrix = mult(modelMatrix, rotateY(this.rotation[1]));
        modelMatrix = mult(modelMatrix, scale(this.scale, this.scale, this.scale));

        return modelMatrix;
    }

    update(input, deltaTime) {
        this.initiateMovement(input);

        if (this.moveRemaining > 0) {
            const distance = Math.min(
                deltaTime / this.moveDuration,
                this.moveRemaining
            );

            this.position[0] += this.moveDirection[0] * distance;
            this.position[2] += this.moveDirection[2] * distance;

            this.moveRemaining -= distance;
        }
        else{
            this.position[0] = Math.round(this.position[0]);
            this.position[2] = Math.round(this.position[2]);
        }
    }

    startMovement(direction) {
        if (this.moveRemaining > 0) return;

        const targetX = Math.round(this.position[0] + direction[0]);
        const targetZ = Math.round(this.position[2] + direction[2]);
        const tileStatus = this.objectGrid?.[targetX]?.[targetZ];

        if (!FLOOR_TILE_STATUSES.has(tileStatus)) {
            this.collisionTracker.colliding = true;
            this.collisionTracker.count++;
            this.collisionTracker.lastCollision = {
                x: targetX,
                z: targetZ,
                tileStatus: tileStatus ?? null
            };
            return;
        }

        this.collisionTracker.colliding = false;
        this.moveDirection = direction;
        this.moveRemaining = 1;
    }

    //movement helper functions
    initiateMovement(input){


        if (input.wPressed) this.startMovement(vec3(0, 0, -1));
        else if (input.sPressed) this.startMovement(vec3(0, 0, 1));
        else if (input.aPressed) this.startMovement(vec3(-1, 0, 0));
        else if (input.dPressed) this.startMovement(vec3(1, 0, 0));

        input.wPressed = false;
        input.sPressed = false;
        input.aPressed = false;
        input.dPressed = false;
    }

    render(renderer) {
        const playerMatrix = this.buildModelMatrix();

        // White preserves the colors already in the texture images.
        const white = vec4(1, 1, 1, 1);
        const textures = renderer.textures;

        // Shallow rounded boot edge.
        let bootMatrix = mult(playerMatrix, scale(0.42, 0.16, 0.42));
        renderer.drawSphere(
            bootMatrix, white, true, 20, 0.10, "top",
            textures.player_boots
        );

        // Flat center supporting the legs.
        let bootTopMatrix = mult(playerMatrix, translate(0, 0.04, 0));
        bootTopMatrix = mult(bootTopMatrix, scale(0.3978, 0.08, 0.3978));
        renderer.drawCylinder(
            bootTopMatrix, white, true, 20, 0.10,
            textures.player_boots
        );

        // Tapered lower body.
        let lowerMatrix = mult(playerMatrix, translate(0, 0.5135, 0));
        lowerMatrix = mult(lowerMatrix, rotateX(180));
        lowerMatrix = mult(lowerMatrix, scale(0.663, 0.867, 0.663));
        renderer.drawCone(
            lowerMatrix, white, true, 8, 0.03,
            textures.player_pants
        );

        // Upper half of the elongated sphere.
        let bodyMatrix = mult(playerMatrix, translate(0, 0.947, 0));
        bodyMatrix = mult(bodyMatrix, scale(0.663, 1.632, 0.663));
        renderer.drawSphere(
            bodyMatrix, white, true, 8, 0.03, "top",
            textures.player_upper_body,
            vec2(1, 2),
            vec2(0.25, -1)
        );

        // Belt.
        let beltMatrix = mult(playerMatrix, translate(0, 0.947, 0));
        beltMatrix = mult(beltMatrix, scale(0.68, 0.085, 0.68));
        renderer.drawCylinder(
            beltMatrix, white, true, 16, 0.08,
            textures.player_belt
        );
        // Rounded leather cover over the belt's white top.
        let beltCoverMatrix = mult(playerMatrix, translate(0, 0.9896, 0));
        beltCoverMatrix = mult(beltCoverMatrix, scale(0.68, 0.04, 0.68));

        renderer.drawSphere(
            beltCoverMatrix, white, true, 16, 0.08, "top",
            textures.player_belt
        );

        // Brass buckle frame on the front of the belt.
        const buckleColor = vec4(0.72, 0.51, 0.19, 1);

        // Each piece: x, y, width, height.
        const buckleParts = [
            [0,      0.985, 0.14,  0.018], // Top.
            [0,      0.909, 0.14,  0.018], // Bottom.
            [-0.061, 0.947, 0.018, 0.076], // Left.
            [0.061,  0.947, 0.018, 0.076], // Right.
            [0,      0.947, 0.09,  0.012]  // Buckle pin.
        ];

        for (const part of buckleParts) {
            let buckleMatrix = mult(
                playerMatrix,
                translate(part[0], part[1], 0.345)
            );

            buckleMatrix = mult(
                buckleMatrix,
                scale(part[2], part[3], 0.025)
            );

            renderer.drawCube(
                buckleMatrix, buckleColor, true, 48, 0.45
            );
        }

        // Collar.
        let collarMatrix = mult(playerMatrix, translate(0, 1.7035, 0));
        collarMatrix = mult(collarMatrix, scale(0.255, 0.17, 0.255));
        renderer.drawCylinder(
            collarMatrix, white, true, 8, 0.03,
            textures.player_upper_body,
            vec2(0.2, 0.2),
            vec2(0.05, 0.4)
        );

        // Head.
        let headMatrix = mult(playerMatrix, translate(0, 1.8905, 0));
        headMatrix = mult(headMatrix, scale(0.425, 0.425, 0.425));
        renderer.drawSphere(
            headMatrix, white, true, 16, 0.05, "full",
            textures.player_skin
        );

        // Navy beanie.
        let hatMatrix = mult(playerMatrix, translate(0, 2.0605, 0));
        hatMatrix = mult(hatMatrix, scale(0.4675, 0.391, 0.4675));
        renderer.drawSphere(
            hatMatrix, white, true, 8, 0.02, "full",
            textures.player_beanie_blue
        );

        // Beanie brim.
        let brimMatrix = mult(playerMatrix, translate(0, 2.0265, 0));
        brimMatrix = mult(brimMatrix, scale(0.493, 0.085, 0.493));
        renderer.drawCylinder(
            brimMatrix, white, true, 8, 0.02,
            textures.player_beanie_brown
        );
        // Rounded navy cover over the brim's white top.
        let brimCoverMatrix = mult(playerMatrix, translate(0, 2.0691, 0));
        brimCoverMatrix = mult(brimCoverMatrix, scale(0.493, 0.04, 0.493));

        renderer.drawSphere(
            brimCoverMatrix, white, true, 8, 0.02, "top",
            textures.player_beanie_brown
        );

        // Fuzzy navy pom-pom.
        let pomMatrix = mult(playerMatrix, translate(0, 2.29, 0));
        pomMatrix = mult(pomMatrix, scale(0.153, 0.153, 0.153));
        renderer.drawSphere(
            pomMatrix, white, true, 8, 0.01, "full",
            textures.player_beanie_fuzz
        );
    }
}
   