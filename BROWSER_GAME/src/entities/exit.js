"use strict";

import {Enterance} from "./enterance.js";

export class Exit extends Enterance {
    constructor(x=0, z=0, wall="back") {
        super(x, z, wall);
    }
}