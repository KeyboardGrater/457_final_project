"use strict";

export class PointLight {
    constructor(position, color, intensity, lightOffset=vec3(0, 3, 0), range=6) {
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