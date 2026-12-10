"use strict";

export const cylinder_vertices = [];
export const cylinder_normals = [];
export const cylinder_texCoords = [];

const segments = 64;
const heightSteps = 30;
const radius = 0.5;
const height = 1;

// Curved side.
for (let i = 0; i < segments; i++) {
    const u0 = i / segments;
    const u1 = (i + 1) / segments;

    const angle0 = u0 * 2 * Math.PI;
    const angle1 = u1 * 2 * Math.PI;

    const normal0 = vec3(Math.cos(angle0), 0, Math.sin(angle0));
    const normal1 = vec3(Math.cos(angle1), 0, Math.sin(angle1));

    for (let j = 0; j < heightSteps; j++) {
        const v0 = j / heightSteps;
        const v1 = (j + 1) / heightSteps;

        const y0 = -height / 2 + v0 * height;
        const y1 = -height / 2 + v1 * height;

        const a = ringPoint(angle0, y0);
        const b = ringPoint(angle0, y1);
        const c = ringPoint(angle1, y1);
        const d = ringPoint(angle1, y0);

        addTriangle(a, b, c, normal0, normal0, normal1);
        cylinder_texCoords.push(
            vec2(u0, v0),
            vec2(u0, v1),
            vec2(u1, v1)
        );

        addTriangle(a, c, d, normal0, normal1, normal1);
        cylinder_texCoords.push(
            vec2(u0, v0),
            vec2(u1, v1),
            vec2(u1, v0)
        );
    }
}

// Remember where the curved side ends.
export const cylinder_side_count = cylinder_vertices.length;

// Top cap.
for (let i = 0; i < segments; i++) {
    const angle0 = (i / segments) * 2 * Math.PI;
    const angle1 = ((i + 1) / segments) * 2 * Math.PI;

    const topCenter = vec3(0, height / 2, 0);
    const top0 = ringPoint(angle0, height / 2);
    const top1 = ringPoint(angle1, height / 2);
    const up = vec3(0, 1, 0);

    addTriangle(topCenter, top1, top0, up, up, up);
}

function ringPoint(angle, y) {
    return vec3(
        radius * Math.cos(angle),
        y,
        radius * Math.sin(angle)
    );
}

function addTriangle(a, b, c, normalA, normalB, normalC) {
    cylinder_vertices.push(a, b, c);
    cylinder_normals.push(normalA, normalB, normalC);
}