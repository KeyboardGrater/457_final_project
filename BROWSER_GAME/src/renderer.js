"use strict";

import {cube_vertices,cube_outline,cube_normals,cube_texCoords} from "../models/cube_model.js";
import {square_vertices, square_outline, square_texCoords} from "../models/square_model.js";
import {cylinder_vertices,cylinder_normals,cylinder_texCoords,cylinder_side_count} from "../models/cylinder_model.js";
import {sphere_vertices,sphere_texCoords,sphere_top_count,sphere_bottom_start} from "../models/sphere_model.js";
import {right_triangle_vertices, right_triangle_texCoords} from "../models/right_triangle_model.js";
import {cone_vertices,cone_normals,cone_texCoords} from "../models/cone_model.js";


export class Renderer {
    constructor(gl) {
        this.gl = gl;
        //initialize shaders
        this.program = initShaders(gl, "vertex-shader", "fragment-shader");
        gl.useProgram(this.program);

        //create different object buffers
        this.cube_buffer = this.createModelBuffer(cube_vertices.concat(cube_outline).concat(cube_normals));
        this.cube_texCoord_buffer = this.createModelBuffer(cube_texCoords);
        this.square_buffer = this.createModelBuffer(square_vertices.concat(square_outline));
        this.square_texCoord_buffer = this.createModelBuffer(square_texCoords);
        this.cylinder_buffer = this.createModelBuffer(cylinder_vertices.concat(cylinder_normals));
        this.cylinder_texCoord_buffer = this.createModelBuffer(cylinder_texCoords);
        this.sphere_buffer = this.createModelBuffer(sphere_vertices);
        this.sphere_texCoord_buffer = this.createModelBuffer(sphere_texCoords);
        this.rightTriangleBuffer = this.createModelBuffer(right_triangle_vertices);
        this.rightTriangleTexCoordBuffer = this.createModelBuffer(right_triangle_texCoords);
        this.cone_buffer = this.createModelBuffer(cone_vertices.concat(cone_normals));
        this.cone_texCoord_buffer = this.createModelBuffer(cone_texCoords);

        //initialize shader variables
        this.viewProjectionLoc = gl.getUniformLocation(this.program, "uViewProjection");
        this.positionLoc = gl.getAttribLocation(this.program, "aPosition");
        this.modelLoc = gl.getUniformLocation(this.program, "uModel");
        this.colorLoc = gl.getUniformLocation(this.program, "uColor");
        this.isDirectionalLoc = gl.getUniformLocation(this.program, "uIsDirectional");

        //BEGIN SHADER VARIABLES FOR LIGHTING
        this.normalLoc = gl.getAttribLocation(this.program, "aNormal");
        this.normalMatrixLoc = gl.getUniformLocation(this.program, "uNormalMatrix");
        this.lightPositionsLoc = gl.getUniformLocation(this.program, "uLightPositions[0]");
        this.lightColorsLoc = gl.getUniformLocation(this.program, "uLightColors[0]");
        this.lightRangesLoc = gl.getUniformLocation(this.program, "uLightRanges[0]");
        this.ambientLoc = gl.getUniformLocation(this.program, "uAmbient");
        this.useLightingLoc = gl.getUniformLocation(this.program, "uUseLighting");
        this.viewDirectionLoc = gl.getUniformLocation(this.program, "uViewDirection");
        this.shininessLoc = gl.getUniformLocation(this.program, "uShininess");
        this.specularStrengthLoc = gl.getUniformLocation(this.program, "uSpecularStrength");

        this.lightPositions = new Float32Array(15);
        this.lightColors = new Float32Array(15);
        this.lightRanges = new Float32Array(5);
        //END LIGHTING

        //TEXTURE MAPPING UNIFORMS
        this.texCoordLoc = gl.getAttribLocation(this.program, "aTexCoord");
        this.textureLoc = gl.getUniformLocation(this.program, "uTexture");
        this.useTextureLoc = gl.getUniformLocation(this.program, "uUseTexture");
        this.uvScaleLoc = gl.getUniformLocation(this.program, "uUVScale");
        this.uvOffsetLoc = gl.getUniformLocation(this.program, "uUVOffset");
        gl.uniform1i(this.textureLoc, 0); // sampler reads from texture unit 0 always.

        // Images loaded once and shared by any objects that need them.
        this.textures = {
            wood: this.loadTexture("textures/wood.jpg"),
            wall: this.loadTexture("textures/wall.jpg"),
            bricks: this.loadTexture("textures/bricks.jpg"),
            trim: this.loadTexture("textures/trim.jpg"),
            fuseBox: this.loadTexture("textures/fuse_box.jpg"),
            door: this.loadTexture("textures/door.jpg"),
            hinge: this.loadTexture("textures/hinge.jpg"),
            brass: this.loadTexture("textures/brass.jpg"),

            player_upper_body: this.loadTexture("textures/player_upper_body.jpg"),
            player_beanie: this.loadTexture("textures/player_beanie.jpg"),
            player_beanie_fuzz: this.loadTexture("textures/player_beanie_fuzz.jpg"),
            player_beanie_blue: this.loadTexture("textures/player_beanie_blue.jpg"),
            player_beanie_brown: this.loadTexture("textures/player_beanie_brown.jpg"),
            player_belt: this.loadTexture("textures/player_belt.jpg"),
            player_boots: this.loadTexture("textures/player_boots.jpg"),
            player_skin: this.loadTexture("textures/player_skin.jpg"),
            player_pants: this.loadTexture("textures/player_pants.jpg"),
        };
        //END TEXTURE MAPPING

        //configure webGL for rendering
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.CULL_FACE);
        gl.cullFace(gl.BACK);
        gl.frontFace(gl.CCW);
        gl.clearColor(0,0,0,1);

    }
    
    //draw basic shapes (cube,squares) that are used to make larger objects like player
    drawCube(modelMatrix, color, lighting=true, shininess=40, specularStrength=0.3, outline=false, outlineColor=vec4(1,1,1,1), texture=null, uvScale=vec2(1,1), uvOffset=vec2(0,0)) {
        const gl = this.gl;

        gl.uniform1f(this.shininessLoc, shininess);
        gl.uniform1f(this.specularStrengthLoc, specularStrength);
        gl.uniform2f(this.uvScaleLoc, uvScale[0], uvScale[1]);
        gl.uniform2f(this.uvOffsetLoc, uvOffset[0], uvOffset[1]);

        gl.bindBuffer(gl.ARRAY_BUFFER, this.cube_buffer);

        // Positions begin at the start of the buffer.
        gl.vertexAttribPointer(this.positionLoc, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(this.positionLoc);

        // Normals come after the filled vertices and outline vertices. START OF LIGHTING CODE
        const normalOffset =
            (cube_vertices.length + cube_outline.length) * 3 * Float32Array.BYTES_PER_ELEMENT;

        gl.vertexAttribPointer(this.normalLoc, 3, gl.FLOAT, false, 0, normalOffset);
        gl.enableVertexAttribArray(this.normalLoc);

        // Texture and UV buffer.
        gl.uniform1i(this.useTextureLoc, texture !== null ? 1 : 0);

        if (texture !== null) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, texture);

            gl.bindBuffer(gl.ARRAY_BUFFER, this.cube_texCoord_buffer);
            gl.vertexAttribPointer(this.texCoordLoc, 2, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(this.texCoordLoc);
        } else {
            gl.disableVertexAttribArray(this.texCoordLoc);
            gl.vertexAttrib2f(this.texCoordLoc, 0, 0);
        }

        gl.uniformMatrix4fv(this.modelLoc, false, flatten(modelMatrix));
        gl.uniformMatrix3fv(this.normalMatrixLoc, false, flatten(normalMatrix(modelMatrix)));
        gl.uniform4fv(this.colorLoc, flatten(color));
        gl.uniform1i(this.useLightingLoc, lighting ? 1 : 0);
        //END OF LIGHTING CODE

        // Filled faces
        if (outline) {
            gl.enable(gl.POLYGON_OFFSET_FILL);
            gl.polygonOffset(1, 1);
        }

        gl.drawArrays(gl.TRIANGLES, 0, cube_vertices.length);
        // Turn off texture mapping before outlines or other shapes.
        gl.uniform1i(this.useTextureLoc, 0);
        gl.disableVertexAttribArray(this.texCoordLoc);
        gl.vertexAttrib2f(this.texCoordLoc, 0, 0);

        // Outline
        if (outline) {
            gl.disable(gl.POLYGON_OFFSET_FILL);

            // Outlines have no normal data and do not receive lighting.
            gl.disableVertexAttribArray(this.normalLoc);
            gl.vertexAttrib3f(this.normalLoc, 0, 1, 0);
            gl.uniform1i(this.useLightingLoc, 0);

            gl.uniform4fv(this.colorLoc, flatten(outlineColor));
            gl.drawArrays(gl.LINE_LOOP, cube_vertices.length, cube_outline.length);
        }
    }
    drawSquare(modelMatrix,color,lighting=true,shininess=40,specularStrength=0.3,outline=false,outlineColor=vec4(1,1,1,1),texture=null,uvScale=vec2(1,1),uvOffset=vec2(0,0)) {
        const gl = this.gl;

        gl.uniform2fv(this.uvScaleLoc, flatten(uvScale));
        gl.uniform2fv(this.uvOffsetLoc, flatten(uvOffset));
        gl.uniform1f(this.shininessLoc, shininess);
        gl.uniform1f(this.specularStrengthLoc, specularStrength);
        
        // Position buffer.
        gl.bindBuffer(gl.ARRAY_BUFFER, this.square_buffer);
        gl.vertexAttribPointer(this.positionLoc, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(this.positionLoc);

        // Texture and UV buffer.
        gl.uniform1i(this.useTextureLoc, texture !== null ? 1 : 0);

        if (texture !== null) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, texture);

            gl.bindBuffer(gl.ARRAY_BUFFER, this.square_texCoord_buffer);
            gl.vertexAttribPointer(this.texCoordLoc, 2, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(this.texCoordLoc);
        } else {
            gl.disableVertexAttribArray(this.texCoordLoc);
            gl.vertexAttrib2f(this.texCoordLoc, 0, 0);
        }

        gl.uniformMatrix4fv(this.modelLoc, false, flatten(modelMatrix));

        // Lighting.
        gl.disableVertexAttribArray(this.normalLoc);
        gl.vertexAttrib3f(this.normalLoc, 0, 1, 0);

        gl.uniformMatrix3fv(
            this.normalMatrixLoc,
            false,
            flatten(normalMatrix(modelMatrix))
        );

        gl.uniform4fv(this.colorLoc, flatten(color));
        gl.uniform1i(this.useLightingLoc, lighting ? 1 : 0);

        // Filled face.
        if (outline) {
            gl.enable(gl.POLYGON_OFFSET_FILL);
            gl.polygonOffset(1, 1);
        }

        gl.drawArrays(gl.TRIANGLES, 0, square_vertices.length);

        // Reset texture state before outlines or other shapes.
        gl.uniform1i(this.useTextureLoc, 0);
        gl.disableVertexAttribArray(this.texCoordLoc);
        gl.vertexAttrib2f(this.texCoordLoc, 0, 0);

        // Outline.
        if (outline) {
            gl.disable(gl.POLYGON_OFFSET_FILL);
            gl.uniform1i(this.useLightingLoc, 0);

            gl.uniform4fv(this.colorLoc, flatten(outlineColor));
            gl.drawArrays(
                gl.LINE_LOOP,
                square_vertices.length,
                square_outline.length
            );
        }
    }
    drawCylinder(modelMatrix, color, lighting=true, shininess=32, specularStrength=0.5, texture=null, uvScale=vec2(1,1), uvOffset=vec2(0,0)) {
        const gl = this.gl;

        gl.bindBuffer(gl.ARRAY_BUFFER, this.cylinder_buffer);

        // Positions.
        gl.vertexAttribPointer(this.positionLoc, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(this.positionLoc);

        // Normals follow the positions.
        const normalOffset =
            cylinder_vertices.length * 3 * Float32Array.BYTES_PER_ELEMENT;

        gl.vertexAttribPointer(this.normalLoc, 3, gl.FLOAT, false, 0, normalOffset);
        gl.enableVertexAttribArray(this.normalLoc);

        // Transform, color, and lighting.
        gl.uniformMatrix4fv(this.modelLoc, false, flatten(modelMatrix));
        gl.uniformMatrix3fv(this.normalMatrixLoc, false, flatten(normalMatrix(modelMatrix)));
        gl.uniform4fv(this.colorLoc, flatten(color));

        gl.uniform1i(this.useLightingLoc, lighting ? 1 : 0);
        gl.uniform1f(this.shininessLoc, shininess);
        gl.uniform1f(this.specularStrengthLoc, specularStrength);

        // Texture settings.
        gl.uniform2f(this.uvScaleLoc, uvScale[0], uvScale[1]);
        gl.uniform2f(this.uvOffsetLoc, uvOffset[0], uvOffset[1]);
        gl.uniform1i(this.useTextureLoc, texture !== null ? 1 : 0);

        if (texture !== null) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, texture);

            gl.bindBuffer(gl.ARRAY_BUFFER, this.cylinder_texCoord_buffer);
            gl.vertexAttribPointer(this.texCoordLoc, 2, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(this.texCoordLoc);
        } else {
            gl.disableVertexAttribArray(this.texCoordLoc);
            gl.vertexAttrib2f(this.texCoordLoc, 0, 0);
        }

        // Draw the curved side.
        gl.drawArrays(gl.TRIANGLES, 0, cylinder_side_count);

        // Turn texture mapping off for the top.
        gl.uniform1i(this.useTextureLoc, 0);
        gl.disableVertexAttribArray(this.texCoordLoc);
        gl.vertexAttrib2f(this.texCoordLoc, 0, 0);

        gl.drawArrays(
            gl.TRIANGLES,
            cylinder_side_count,
            cylinder_vertices.length - cylinder_side_count
        );
    }
    drawCone(modelMatrix, color, lighting=true, shininess=32, specularStrength=0.5, texture=null, uvScale=vec2(1,1), uvOffset=vec2(0,0)) {
        const gl = this.gl;

        // Positions.
        gl.bindBuffer(gl.ARRAY_BUFFER, this.cone_buffer);
        gl.vertexAttribPointer(this.positionLoc, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(this.positionLoc);

        // Normals follow the positions.
        const normalOffset =
            cone_vertices.length * 3 * Float32Array.BYTES_PER_ELEMENT;

        gl.vertexAttribPointer(
            this.normalLoc, 3, gl.FLOAT, false, 0, normalOffset
        );
        gl.enableVertexAttribArray(this.normalLoc);

        // Transform, color, and lighting.
        gl.uniformMatrix4fv(this.modelLoc, false, flatten(modelMatrix));
        gl.uniformMatrix3fv(
            this.normalMatrixLoc, false, flatten(normalMatrix(modelMatrix))
        );

        gl.uniform4fv(this.colorLoc, flatten(color));
        gl.uniform1i(this.useLightingLoc, lighting ? 1 : 0);
        gl.uniform1f(this.shininessLoc, shininess);
        gl.uniform1f(this.specularStrengthLoc, specularStrength);

        // Texture settings.
        gl.uniform2f(this.uvScaleLoc, uvScale[0], uvScale[1]);
        gl.uniform2f(this.uvOffsetLoc, uvOffset[0], uvOffset[1]);
        gl.uniform1i(this.useTextureLoc, texture !== null ? 1 : 0);

        if (texture !== null) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, texture);

            gl.bindBuffer(gl.ARRAY_BUFFER, this.cone_texCoord_buffer);
            gl.vertexAttribPointer(this.texCoordLoc, 2, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(this.texCoordLoc);
        } else {
            gl.disableVertexAttribArray(this.texCoordLoc);
            gl.vertexAttrib2f(this.texCoordLoc, 0, 0);
        }

        gl.drawArrays(gl.TRIANGLES, 0, cone_vertices.length);

        // Reset texture state for the next shape.
        gl.uniform1i(this.useTextureLoc, 0);
        gl.disableVertexAttribArray(this.texCoordLoc);
        gl.vertexAttrib2f(this.texCoordLoc, 0, 0);
    }
    drawSphere(modelMatrix, color, lighting=true, shininess=32, specularStrength=0.5, section="full", texture=null, uvScale=vec2(1,1), uvOffset=vec2(0,0)) {
        const gl = this.gl;

        // Positions and normals.
        gl.bindBuffer(gl.ARRAY_BUFFER, this.sphere_buffer);

        gl.vertexAttribPointer(this.positionLoc, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(this.positionLoc);

        gl.vertexAttribPointer(this.normalLoc, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(this.normalLoc);

        // Transform, color, and lighting.
        gl.uniformMatrix4fv(this.modelLoc, false, flatten(modelMatrix));
        gl.uniformMatrix3fv(
            this.normalMatrixLoc, false, flatten(normalMatrix(modelMatrix))
        );

        gl.uniform4fv(this.colorLoc, flatten(color));
        gl.uniform1i(this.useLightingLoc, lighting ? 1 : 0);
        gl.uniform1f(this.shininessLoc, shininess);
        gl.uniform1f(this.specularStrengthLoc, specularStrength);

        // Texture settings.
        gl.uniform2f(this.uvScaleLoc, uvScale[0], uvScale[1]);
        gl.uniform2f(this.uvOffsetLoc, uvOffset[0], uvOffset[1]);
        gl.uniform1i(this.useTextureLoc, texture !== null ? 1 : 0);

        if (texture !== null) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, texture);

            gl.bindBuffer(gl.ARRAY_BUFFER, this.sphere_texCoord_buffer);
            gl.vertexAttribPointer(this.texCoordLoc, 2, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(this.texCoordLoc);
        } else {
            gl.disableVertexAttribArray(this.texCoordLoc);
            gl.vertexAttrib2f(this.texCoordLoc, 0, 0);
        }

        // Draw the requested section.
        if (section === "top") {
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, sphere_top_count);
        } else if (section === "bottom") {
            gl.drawArrays(
                gl.TRIANGLE_STRIP,
                sphere_bottom_start,
                sphere_vertices.length - sphere_bottom_start
            );
        } else {
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, sphere_vertices.length);
        }

        // Reset texture state.
        gl.uniform1i(this.useTextureLoc, 0);
        gl.disableVertexAttribArray(this.texCoordLoc);
        gl.vertexAttrib2f(this.texCoordLoc, 0, 0);
    }
    createFloorEdgeMesh(edges) {
        const gl = this.gl;

        let total = 0;
        for (const edge of edges) {
            total += edge.vertices.length;
        }

        const data = new Float32Array(total);
        let offset = 0;

        for (const edge of edges) {
            data.set(edge.vertices, offset);
            offset += edge.vertices.length;
        }

        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);

        return {
            buffer: buffer,
            count: data.length / 8
        };
    }
    drawFloorEdgeMesh(mesh) {
        if (mesh.count === 0) return;

        const gl = this.gl;
        const stride = 8 * Float32Array.BYTES_PER_ELEMENT;
        const modelMatrix = mat4();

        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);

        gl.vertexAttribPointer(
            this.positionLoc, 3, gl.FLOAT, false, stride, 0
        );
        gl.enableVertexAttribArray(this.positionLoc);

        gl.vertexAttribPointer(
            this.normalLoc, 3, gl.FLOAT, false, stride, 12
        );
        gl.enableVertexAttribArray(this.normalLoc);

        gl.vertexAttribPointer(
            this.texCoordLoc, 2, gl.FLOAT, false, stride, 24
        );
        gl.enableVertexAttribArray(this.texCoordLoc);

        // Vertices already contain their world positions.
        gl.uniformMatrix4fv(
            this.modelLoc, false, flatten(modelMatrix)
        );

        gl.uniformMatrix3fv(
            this.normalMatrixLoc,
            false,
            flatten(normalMatrix(modelMatrix))
        );

        gl.uniform4fv(this.colorLoc, flatten(vec4(1, 1, 1, 1)));
        gl.uniform1i(this.useLightingLoc, 1);
        gl.uniform1f(this.shininessLoc, 8);
        gl.uniform1f(this.specularStrengthLoc, 0.02);

        gl.uniform2f(this.uvScaleLoc, 1, 1);
        gl.uniform2f(this.uvOffsetLoc, 0, 0);

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.textures.wood);
        gl.uniform1i(this.useTextureLoc, 1);

        // Draw every broken edge together.
        gl.drawArrays(gl.TRIANGLES, 0, mesh.count);

        gl.uniform1i(this.useTextureLoc, 0);
        gl.disableVertexAttribArray(this.texCoordLoc);
        gl.vertexAttrib2f(this.texCoordLoc, 0, 0);
    }
    drawRightTriangle(modelMatrix, color, lighting=true, shininess=32, specularStrength=0.5, texture=null, uvScale=vec2(1,1), uvOffset=vec2(0,0)) {
        const gl = this.gl;

        gl.uniform2fv(this.uvScaleLoc, flatten(uvScale));
        gl.uniform2fv(this.uvOffsetLoc, flatten(uvOffset));
        gl.uniform1f(this.shininessLoc, shininess);
        gl.uniform1f(this.specularStrengthLoc, specularStrength);

        // Position buffer.
        gl.bindBuffer(gl.ARRAY_BUFFER, this.rightTriangleBuffer);
        gl.vertexAttribPointer(this.positionLoc, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(this.positionLoc);

        // Texture and UV buffer.
        gl.uniform1i(this.useTextureLoc, texture !== null ? 1 : 0);

        if (texture !== null) {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, texture);

            gl.bindBuffer(gl.ARRAY_BUFFER, this.rightTriangleTexCoordBuffer);
            gl.vertexAttribPointer(this.texCoordLoc, 2, gl.FLOAT, false, 0, 0);
            gl.enableVertexAttribArray(this.texCoordLoc);
        } else {
            gl.disableVertexAttribArray(this.texCoordLoc);
            gl.vertexAttrib2f(this.texCoordLoc, 0, 0);
        }

        gl.uniformMatrix4fv(
            this.modelLoc,
            false,
            flatten(modelMatrix)
        );

        // Lighting.
        gl.disableVertexAttribArray(this.normalLoc);
        gl.vertexAttrib3f(this.normalLoc, 0, 1, 0);

        gl.uniformMatrix3fv(
            this.normalMatrixLoc,
            false,
            flatten(normalMatrix(modelMatrix))
        );

        gl.uniform4fv(this.colorLoc, flatten(color));
        gl.uniform1i(this.useLightingLoc, lighting ? 1 : 0);

        // Filled triangle.
        gl.drawArrays(gl.TRIANGLES, 0, right_triangle_vertices.length);

        // Reset texture state.
        gl.uniform1i(this.useTextureLoc, 0);
        gl.disableVertexAttribArray(this.texCoordLoc);
        gl.vertexAttrib2f(this.texCoordLoc, 0, 0);
    }
    
    //helper functions
    setLightUniforms(Lights, camera, ambient, playerOnly=false) {
        const gl = this.gl;

        const viewDirection = normalize(
            subtract(camera.position, camera.target)
        );

        gl.uniform3fv(this.viewDirectionLoc, flatten(viewDirection));
        gl.uniform1f(this.ambientLoc, ambient);

        for (let i = 0; i < 5; i++) {
            const light = Lights[i];

            // First three lights illuminate the room.
            // Last two illuminate the player.
            const enabled = playerOnly ? i >=3 : true;
            const intensity = enabled ? light.intensity : 0;

            this.lightPositions.set(light.position, i * 3);

            for (let component = 0; component < 3; component++) {
                this.lightColors[i * 3 + component] =
                    light.color[component] * intensity;
            }

            this.lightRanges[i] = light.range;
        }

        gl.uniform3fv(this.lightPositionsLoc, this.lightPositions);
        gl.uniform3fv(this.lightColorsLoc, this.lightColors);
        gl.uniform1fv(this.lightRangesLoc, this.lightRanges);
    }

    resizeCanvasToDisplaySize() {
        const gl = this.gl;
        const canvas = gl.canvas;
        const pixelRatio = window.devicePixelRatio || 1;
        const newWidth = Math.round(canvas.clientWidth * pixelRatio);
        const newHeight = Math.round(canvas.clientHeight * pixelRatio);

        if (canvas.width !== newWidth || canvas.height !== newHeight) {
            canvas.width = newWidth;
            canvas.height = newHeight;
            gl.viewport(0, 0, canvas.width, canvas.height);
        }

        return canvas.width / canvas.height;
    }

    createModelBuffer(vertices) {
        const gl = this.gl;

        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, flatten(vertices), gl.STATIC_DRAW);

        return buffer;
    }

    loadTexture(url) {
        const gl = this.gl;
        const texture = gl.createTexture();

        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);

        // Use a white pixel until the actual image finishes loading.
        gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            1,
            1,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            new Uint8Array([255, 255, 255, 255])
        );

        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);

        const image = new Image();

        image.onload = () => {
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, texture);

            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

            gl.texImage2D(
                gl.TEXTURE_2D,
                0,
                gl.RGBA,
                gl.RGBA,
                gl.UNSIGNED_BYTE,
                image
            );

            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);

            gl.generateMipmap(gl.TEXTURE_2D);

            gl.texParameteri(
                gl.TEXTURE_2D,
                gl.TEXTURE_MIN_FILTER,
                gl.LINEAR_MIPMAP_LINEAR
            );

            // Preserve more detail when viewing the floor at an angle.
            const ext = gl.getExtension("EXT_texture_filter_anisotropic");

            if (ext) {
                const maxAnisotropy = gl.getParameter(
                    ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT
                );

                gl.texParameterf(
                    gl.TEXTURE_2D,
                    ext.TEXTURE_MAX_ANISOTROPY_EXT,
                    Math.min(16, maxAnisotropy)
                );
            }
        };

        image.onerror = () => {
            console.error("Could not load texture:", url);
        };

        image.src = url;

        return texture;
    }

    clear() {
        const gl = this.gl;
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    }

}