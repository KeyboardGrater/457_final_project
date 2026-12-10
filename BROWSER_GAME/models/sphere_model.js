"use strict";

export const sphere_vertices = [];
export const sphere_texCoords = [];

export let sphere_top_count = 0;
export let sphere_bottom_start = 0;

const segments = 64;     // Divisions around the sphere
const heightSteps = 30;  // Divisions from top to bottom; must be even
const radius = 0.5;

for (let i = 0; i < heightSteps; i++) {
    const latitude0 = (i / heightSteps) * Math.PI;
    const latitude1 = ((i + 1) / heightSteps) * Math.PI;

    // Bottom half starts after the two joining vertices.
    if (i == heightSteps / 2) {
        sphere_top_count = sphere_vertices.length;
        sphere_bottom_start = sphere_vertices.length + 2;
    }

    for (let j = 0; j <= segments; j++) {
        // Repeat the starting angle exactly to close the seam.
        const angle = j == segments ? 0 : (j / segments) * 2 * Math.PI;

        const a = spherePoint(angle, latitude1);
        const b = spherePoint(angle, latitude0);

        // Wrap horizontally around the sphere and vertically from bottom to top.
        const uvA = vec2(j / segments, 1 - (i + 1) / heightSteps);
        const uvB = vec2(j / segments, 1 - i / heightSteps);

        // Join this band to the previous one with zero-area triangles.
        if (i > 0 && j == 0) {
            addSphereVertex(
                sphere_vertices[sphere_vertices.length - 1],
                sphere_texCoords[sphere_texCoords.length - 1]
            );
            addSphereVertex(a, uvA);
        }

        addSphereVertex(a, uvA);
        addSphereVertex(b, uvB);
    }
}

function addSphereVertex(point, uv) {
    sphere_vertices.push(point);
    sphere_texCoords.push(uv);
}

function spherePoint(angle, latitude) {
    // Exact pole positions.
    if (latitude == 0) {
        return vec3(0, radius, 0);
    }

    if (latitude == Math.PI) {
        return vec3(0, -radius, 0);
    }

    return vec3(
        radius * Math.sin(latitude) * Math.cos(angle),
        radius * Math.cos(latitude),
        radius * Math.sin(latitude) * Math.sin(angle)
    );
}