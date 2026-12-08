"use strict";

export class Floor_Edge {
    constructor(x, z, dx, dz) {
        // Each vertex contains:
        // position xyz, normal xyz, texture coordinates uv.
        this.vertices = [];

        const thickness = 0.16; // Match Floor_Planks.
        const teeth = 6;

        // Center of the floor tile's exposed edge.
        const cx = x + dx * 0.5;
        const cz = z + dz * 0.5;

        // Direction along the edge.
        const tx = dz !== 0 ? 1 : 0;
        const tz = dx !== 0 ? 1 : 0;

        const seed = x * 73 + z * 137 + dx * 19 + dz * 31;

        const random = (n) => {
            const value = Math.sin(n * 127.1) * 43758.5453;
            return value - Math.floor(value);
        };

        // along = position along the tile edge.
        // outward = distance into the hole.
        const point = (along, outward, y = 0) => [
            cx + tx * along + dx * outward,
            y,
            cz + tz * along + dz * outward
        ];

        for (let i = 0; i < teeth; i++) {
            const left = -0.5 + i / teeth;
            const right = -0.5 + (i + 1) / teeth;

            // Uneven triangle tips.
            const middle =
                left + (right - left) *
                (0.3 + random(seed + i * 17) * 0.4);

            // Neighboring teeth share their valley positions.
            // Object endpoints use a fixed depth so adjacent edges join.
            const leftDepth = i === 0
                ? 0.015
                : 0.008 + random(seed + i * 11) * 0.015;

            const rightDepth = i === teeth - 1
                ? 0.015
                : 0.008 + random(seed + (i + 1) * 11) * 0.015;

            const tipDepth =
                0.035 + random(seed + i * 23) * 0.045;

            const rootLeft = point(left, 0);
            const rootRight = point(right, 0);
            const outerLeft = point(left, leftDepth);
            const outerRight = point(right, rightDepth);
            const tip = point(middle, tipDepth);

            // Three triangles fill the wooden top.
            this.addTriangle(rootLeft, rootRight, outerRight, [0, 1, 0]);
            this.addTriangle(rootLeft, outerRight, tip, [0, 1, 0]);
            this.addTriangle(rootLeft, tip, outerLeft, [0, 1, 0]);

            // Vertical faces follow the jagged outline.
            this.addSide(outerLeft, tip, thickness, dx, dz);
            this.addSide(tip, outerRight, thickness, dx, dz);

            // Close the left end.
            if (i === 0) {
                this.addSide(
                    rootLeft, outerLeft,
                    thickness, -tx, -tz
                );
            }

            // Close the right end.
            if (i === teeth - 1) {
                this.addSide(
                    outerRight, rootRight,
                    thickness, tx, tz
                );
            }
        }
    }

    addSide(a, b, thickness, dx, dz) {
        const bottomA = [a[0], a[1] - thickness, a[2]];
        const bottomB = [b[0], b[1] - thickness, b[2]];

        this.addTriangle(a, b, bottomB, [dx, 0, dz]);
        this.addTriangle(a, bottomB, bottomA, [dx, 0, dz]);
    }

    addTriangle(a, b, c, outward) {
        const ab = b.map((value, i) => value - a[i]);
        const ac = c.map((value, i) => value - a[i]);

        let normal = [
            ab[1] * ac[2] - ab[2] * ac[1],
            ab[2] * ac[0] - ab[0] * ac[2],
            ab[0] * ac[1] - ab[1] * ac[0]
        ];

        // Make the triangle face outward for back-face culling.
        const facing =
            normal[0] * outward[0] +
            normal[1] * outward[1] +
            normal[2] * outward[2];

        if (facing < 0) {
            [b, c] = [c, b];
            normal = normal.map(value => -value);
        }

        const length = Math.hypot(...normal);
        normal = normal.map(value => value / length);

        const isTop = outward[1] === 1;

        for (const p of [a, b, c]) {
            // Top UVs match the floor's world-aligned texture.
            // Side UVs run horizontally and down the wood thickness.
            const u = isTop
                ? p[0] + 0.5
                : (outward[0] !== 0 ? p[2] : p[0]) + 0.5;

            const v = isTop ? 0.5 - p[2] : -p[1];

            this.vertices.push(
                p[0], p[1], p[2],
                normal[0], normal[1], normal[2],
                u, v
            );
        }
    }
}