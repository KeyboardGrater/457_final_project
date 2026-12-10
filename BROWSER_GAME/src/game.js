"use strict";

//game is like a middleman for all of the src files. It will call update
import {Player} from "./entities/player.js";
import {Lighting} from "./entities/light.js";
import {Room} from "./room.js";

import { handleInteractions } from "./interact.js";

//game class contains an instance the renderer, camera, and input classes.
export class Game {
    constructor(renderer, camera, input) {
        // create objects for input and rendering
        this.renderer = renderer;
        this.camera = camera;
        this.input = input;

        this.player = new Player(); //create new player
        this.room = new Room(this.player);
        this.lighting = new Lighting(this.player, this.room, this.camera);
    }

    // update our world before sending our objects through the graphics pipeline.
    update(deltaTime) {
        //update player based on position
        this.player.update(this.input, deltaTime);
        const action = handleInteractions(
            this.player,
            this.room,
            this.input
        );

        if (action === "nextRoom") {
            this.room = this.room.nextRoom();
            this.lighting = new Lighting(this.player,this.room,this.camera);
        }

        this.lighting.update();

        //find aspect of window after resize
        const aspect = this.renderer.resizeCanvasToDisplaySize();

        //update the camera
        this.camera.update(this.player, this.input, aspect);
    }

    draw() {
        this.renderer.clear();

        // Set the camera matrix for the entire scene.
        this.renderer.gl.uniformMatrix4fv(
            this.renderer.viewProjectionLoc,
            false,
            flatten(this.camera.viewProjectionMatrix)
        );

        this.lighting.applyPlayer(this.renderer, this.camera);
        this.player.render(this.renderer);

        this.lighting.applyRoom(this.renderer, this.camera);
        this.room.render(this.renderer);
    }
}