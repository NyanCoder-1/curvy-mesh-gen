# Curvy Mesh Generator

Mesh generator for 2D mesh with triangles, that represents quadratic bezier curves

The vertex structure is `{ pos: f32[3], uv: f32[2], type: bool, color1: f32[4], color2: f32[4] }`

Vertex of solid triangle: `{ pos: f32[3], uv: [0, 0], type: false, color1: f32[4], color2: [0, 0, 0, 0] }`

The internal representation of `vertex`

```GLSL
vec3 inPos;    // vec3 pos
vec3 inUv;     // (vec2 uv + float type) they are combined in order to not add an extra attribute location
vec4 inColor;  // vec4 color1
vec4 inColor2; // vec4 color2
```

