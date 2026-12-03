'use client'

import { useEffect, useRef } from 'react'

const VS = `#version 300 es
precision mediump float;
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`

const FS = `#version 300 es
precision mediump float;

in vec2 vUv;
out vec4 fragColor;

uniform sampler2D uTexture;
uniform vec3 uTintColor;
uniform float uTintStrength;
uniform float uLumaPreserve;

void main() {
  vec4 texel = texture(uTexture, vUv);

  if (texel.a <= 0.001) {
    fragColor = vec4(0.0);
    return;
  }

  vec3 rgb = texel.rgb / max(texel.a, 0.0001);

  float luma = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
  vec3 tinted = mix(rgb, uTintColor, clamp(uTintStrength, 0.0, 1.0));

  float tintedLuma = max(dot(tinted, vec3(0.2126, 0.7152, 0.0722)), 0.0001);
  vec3 balanced = mix(tinted, tinted * (luma / tintedLuma), clamp(uLumaPreserve, 0.0, 1.0));

  vec3 finalRgb = clamp(balanced, 0.0, 1.0) * texel.a;
  fragColor = vec4(finalRgb, texel.a);
}`

export function HeroShaderOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false })
    if (!gl) return

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const vs = compile(gl.VERTEX_SHADER, VS)
    const fs = compile(gl.FRAGMENT_SHADER, FS)
    const prog = gl.createProgram()!
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'aPosition')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    // 1x1 opaque white texture so the tint layer is visible
    const tex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]))
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)

    gl.uniform1i(gl.getUniformLocation(prog, 'uTexture'), 0)
    gl.uniform3f(gl.getUniformLocation(prog, 'uTintColor'), 0.42, 0.34, 0.96)
    gl.uniform1f(gl.getUniformLocation(prog, 'uTintStrength'), 0.18)
    gl.uniform1f(gl.getUniformLocation(prog, 'uLumaPreserve'), 0.5)

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 2)
      canvas.width = Math.floor(canvas.clientWidth * dpr)
      canvas.height = Math.floor(canvas.clientHeight * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    resize()
    window.addEventListener('resize', resize)

    let raf = 0
    const draw = () => {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      raf = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 5, opacity: 0.25, mixBlendMode: 'screen' }}
    />
  )
}