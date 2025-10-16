"use strict";

let canv, gl;
let maxx, maxy;

let widthHandle, heightHandle;
let c0Handle;
let mousePos = {};
let reqCoords;

const mrandom = Math.random;
const mfloor = Math.floor;
const mround = Math.round;
const mceil = Math.ceil;
const mabs = Math.abs;
const mmin = Math.min;
const mmax = Math.max;

const mPI = Math.PI;
const mPIS2 = Math.PI / 2;
const m2PI = Math.PI * 2;
const msin = Math.sin;
const mcos = Math.cos;
const matan2 = Math.atan2;

const mhypot = Math.hypot;
const msqrt = Math.sqrt;

//-----------------------------------------------------------------------------
// miscellaneous functions
//-----------------------------------------------------------------------------

//************** Utility functions **************

//Compile shader and combine with source
function compileShader(shaderSource, shaderType) {
  let shader = gl.createShader(shaderType);
  gl.shaderSource(shader, shaderSource);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw "Shader compile failed with: " + gl.getShaderInfoLog(shader);
  }
  return shader;
}

//From https://codepen.io/jlfwong/pen/GqmroZ
//Utility to complain loudly if we fail to find the attribute/uniform
function getAttribLocation(program, name) {
  let attributeLocation = gl.getAttribLocation(program, name);
  if (attributeLocation === -1) {
    throw "Cannot find attribute " + name + ".";
  }
  return attributeLocation;
}

function getUniformLocation(program, name) {
  let attributeLocation = gl.getUniformLocation(program, name);
  if (attributeLocation === null) {
    throw "Cannot find uniform " + name + ".";
  }
  return attributeLocation;
}

//---------------------------------------------------------

function initShadersStuff() {
  //************** Create shaders **************

  //Create vertex and fragment shaders
  let vertexShader = compileShader(
    document.getElementById("vertex-shader").text,
    gl.VERTEX_SHADER
  );
  let fragmentShader = compileShader(
    document.getElementById("fragment-shader").text,
    gl.FRAGMENT_SHADER
  );

  //Create shader programs
  let program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);

  gl.useProgram(program);

  //Set up rectangle covering entire canvas
  let vertexData = new Float32Array([
    -1.0,
    1.0, // top left
    -1.0,
    -1.0, // bottom left
    1.0,
    1.0, // top right
    1.0,
    -1.0 // bottom right
  ]);

  // Create vertex buffer
  let vertexDataBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexDataBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, vertexData, gl.STATIC_DRAW);
  // Layout of our data in the vertex buffer
  let positionHandle = getAttribLocation(program, "position");
  gl.enableVertexAttribArray(positionHandle);
  gl.vertexAttribPointer(
    positionHandle,
    2, // position is a vec2 (2 values per component)
    gl.FLOAT, // each component is a float
    false, // don't normalize values
    2 * 4, // two 4 byte float components per vertex (32 bit float is 4 bytes)
    0 // how many bytes inside the buffer to start from
  );

  //Get uniform handles

  widthHandle = getUniformLocation(program, "width");
  heightHandle = getUniformLocation(program, "height");
  c0Handle = getUniformLocation(program, "c0");
}

//---------------------------------------------------------

//---------------------------------------------------------

let animate;
{
  // scope for animate
  let animState = 0;
  let mov1, mov2;
  let prevc0 = [-1000, -1000];

  animate = function (tStamp) {
    if (animState == 0 && startOver()) {
      ++animState;
    }

    switch (animState) {
      case 1:
        //Send uniforms to program
        let xymin = mmin(maxx, maxy) / 2;

        let c0 = {
          x: (mousePos.x - maxx / 2) / xymin,
          y: (maxy / 2 - mousePos.y) / xymin
        };

        c0 = [c0.x, c0.y];
        if (reqCoords) {
          reqCoords = false;
        }
        if (c0[0] != prevc0[0] || c0[1] != prevc0[1]) {
          prevc0 = c0;
          gl.uniform2fv(c0Handle, c0);

          //Draw a triangle strip connecting vertices 0-4
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        break;
    } // switch

    requestAnimationFrame(animate);
  }; // animate
} // scope for animate

//---------------------------------------------------------

function startOver() {
  maxx = window.innerWidth;
  maxy = window.innerHeight;
  canv.width = maxx;
  canv.height = maxy;
  if (mmin(maxx, maxy) < 100) return false; // not worth working

  canv.style.left = (window.innerWidth - maxx) / 2 + "px";
  canv.style.top = (window.innerHeight - maxy) / 2 + "px";

  if (mousePos.x === undefined) {
    mousePos.x = maxx * 0.4;
    mousePos.y = maxy * 0.5;
  }

  gl.viewport(0, 0, maxx, maxy);

  gl.uniform1f(widthHandle, maxx);
  gl.uniform1f(heightHandle, maxy);

  return true;
} // startOver

//--------------------------------------------------------------------
function relativeCoord(element, clientX, clientY) {
  let style = element.currentStyle || window.getComputedStyle(element, null),
    paddingLeftWidth = parseInt(style.paddingLeft, 10),
    paddingTopWidth = parseInt(style.paddingTop, 10),
    borderLeftWidth = parseInt(style.borderLeftWidth, 10),
    borderTopWidth = parseInt(style.borderTopWidth, 10),
    rect = element.getBoundingClientRect(),
    x = clientX - paddingLeftWidth - borderLeftWidth - rect.left,
    y = clientY - paddingTopWidth - borderTopWidth - rect.top;

  return [x, y];
}
//- - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function mouseMove(event) {
  let clx, cly;

  [clx, cly] = relativeCoord(canv, event.clientX, event.clientY);
  mousePos.x = clx;
  mousePos.y = cly;
} // mouseMove
//- - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function touchStart(event) {
  let clx, cly;
  if (event.touches.length != 1) return;
  [clx, cly] = relativeCoord(
    canv,
    event.touches[0].clientX,
    event.touches[0].clientY
  );
  mousePos.x = clx;
  mousePos.y = cly;
  event.preventDefault();
} // tpuchStart
//- - - - - - - - - - - - - - - - - - - - - - - - - - - - -
function keyDown(event) {
  let dx = 0;
  let dy = 0;
  reqCoords = true;
  switch (event.key) {
    case "ArrowUp":
      dy = -1;
      break;
    case "ArrowDown":
      dy = +1;
      break;
    case "ArrowRight":
      dx = 1;
      break;
    case "ArrowLeft":
      dx = -1;
      break;
  }
  if (event.shiftKey) {
    dx /= 10;
    dy /= 10;
  }

  mousePos.x += dx;
  mousePos.y += dy;
}

//---------------------------------------------------------
// beginning of execution

{
  canv = document.createElement("canvas");
  canv.style.position = "absolute";
  document.body.appendChild(canv);
  gl = canv.getContext("webgl2");
  canv.style.cursor = "move";
} // canvas creation

window.addEventListener("mousemove", mouseMove);
window.addEventListener("touchstart", touchStart);
window.addEventListener("touchmove", touchStart);

document.addEventListener("keydown", keyDown);

initShadersStuff();
requestAnimationFrame(animate);
