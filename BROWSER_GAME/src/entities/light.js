"use strict";

export class PointLight {
    constructor(position, color, intensity, lightOffset = vec3(0, 3, 0), range = 6) {
        this.position = position;
        this.color = color;
        this.intensity = intensity;
        this.lightOffset = lightOffset;
        this.range = range;
    }

    follow(object) {
        this.position = add(object.position, this.lightOffset);
    }
}

export class Lighting {
    constructor(player, room, camera) {
        this.player = player;
        this.room = room;

        this.ambient = 0;
        this.playerAmbient = 0.65;
        this.fuseIntensity = 0.35;

        this.lights = [];

        // Three lights that follow the player and illuminate the room.
        const haloRadius = 0;
        const lightHeights = [1.3, 2.5, 0.6];
        const lightRange = 3;
        const lightColor = vec3(1.0, 0.95, 0.88);
        const intensities = [0.8, 0.8, 0.8];

        const startAngle = Math.atan2(
            camera.offset[2],
            camera.offset[0]
        );

        for (let i = 0; i < 3; i++) {
            const angle = startAngle + i * 2 * Math.PI / 3;

            const offset = vec3(
                Math.cos(angle) * haloRadius,
                lightHeights[i],
                Math.sin(angle) * haloRadius
            );

            const light = new PointLight(
                vec3(0, 0, 0),
                lightColor,
                intensities[i],
                offset,
                lightRange
            );

            this.lights.push(light);
        }

        // One light in front of each fuse box.
        for (const fuseBox of room.fuseBoxes) {
            let offset;

            switch (fuseBox.wall) {
                case "left":
                    offset = vec3(0.2, 0, 0);
                    break;

                case "right":
                    offset = vec3(-0.2, 0, 0);
                    break;

                case "back":
                    offset = vec3(0, 0, 0.2);
                    break;

                case "front":
                    offset = vec3(0, 0, -0.2);
                    break;
            }

            const light = new PointLight(
                vec3(0, 0, 0),
                vec3(1.0, 0.95, 0.8),
                0,
                offset,
                2.5
            );

            this.lights.push(light);
        }

        this.update();
    }

    update() {
        // Original three lights follow the player.
        for (let i = 0; i < 3; i++) {
            this.lights[i].follow(this.player);
        }

        // Remaining lights follow their fuse boxes.
        for (let i = 0; i < this.room.fuseBoxes.length; i++) {
            const fuseBox = this.room.fuseBoxes[i];
            const light = this.lights[i + 3];

            light.follow(fuseBox);
            light.intensity = fuseBox.active ? this.fuseIntensity : 0;
        }
    }

    applyPlayer(renderer, camera) {
        renderer.setLightUniforms(
            this.lights,
            camera,
            this.playerAmbient,
            true
        );
    }

    applyRoom(renderer, camera) {
        renderer.setLightUniforms(
            this.lights,
            camera,
            this.ambient,
            false
        );
    }
}