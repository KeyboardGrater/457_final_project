"use strict";

//game is like a middleman for all of the src files. It will call update
import {Player} from "./entities/player.js";
import {PointLight} from "./entities/light.js";
import {Room} from "./room.js";

//game class contains an instance the renderer, camera, and input classes.
export class Game {
    constructor(renderer, camera, input) {
        // create objects for input and rendering
        this.renderer = renderer;
        this.camera = camera;
        this.input = input;
        this.ambient = 0;

        this.player = new Player(); //create new player

        this.room = new Room(this.player);

        //BEGIN LIGHTS
        const haloRadius = 0;
        const lightHeights = [1.3, 2.5, 0.6];
        const lightRange = 2.5;
        const lightColor = vec3(1.0, 0.95, 0.88);
        const intensities = [1, 1, 1];

        //first light is toward the camera
        const startAngle = Math.atan2(
            camera.offset[2],
            camera.offset[0]
        );

        this.Lights = [];

        //three lights spaced 120 degrees apart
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

            light.follow(this.player);
            this.Lights.push(light);
        }
        //END LIGHTS
    }

    // update our world before sending our objects through the graphics pipeline.
    update(deltaTime) {
        //update player based on position
        this.player.update(this.input, deltaTime);

        //update main cone light position to stay above and follow player.
        for (const light of this.Lights) {
            light.follow(this.player);
        }

        //find aspect of window after resize
        const aspect = this.renderer.resizeCanvasToDisplaySize();

        //update the camera
        this.camera.update(this.player, this.input, aspect);
    }

    draw() {
        this.renderer.clear();  // call renderer function to clear all depth and line and framebuffer.

        //THE NEXT 3 FUNCTIONS ARE IN DRAW() BECAUSE THEY ARE THE SAME FOR EVERYTHING THAT IS RENDERED IN THE SCENE.
        //set the viewProjectionMatrix uniforms here because it will be the same for the entire board in a draw call
        this.renderer.gl.uniformMatrix4fv(this.renderer.viewProjectionLoc, false, flatten(this.camera.viewProjectionMatrix));
        //call setConeLight to fill the uniforms needed for lighting. Camera is needed for Blinn-Phong shading.
        this.renderer.setLightUniforms(this.Lights, this.camera, this.ambient);

        //render scene
        this.renderer.gl.uniform1f(this.renderer.ambientLoc, 0.25);
        this.player.render(this.renderer);

        this.renderer.gl.uniform1f(this.renderer.ambientLoc, this.ambient);
        this.room.render(this.renderer);
    }
}