"use strict";

import {Entrance} from "./entrance.js";

export class Exit extends Entrance {
    constructor(x=0, z=0, wall="back") {
        super(x, z, wall);
    }
}