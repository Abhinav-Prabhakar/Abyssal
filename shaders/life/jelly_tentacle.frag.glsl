precision highp float;

varying vec3 vWorld;
varying float vT;
varying float vHue;

void main() {
  float depth = max(-vWorld.y, 0.0);
  vec3 V = normalize(cameraPosition - vWorld);
  vec3 flesh = mix(vec3(0.58, 0.64, 0.66), vec3(0.70, 0.55, 0.58), vHue);
  vec3 col = flesh * (lifeAmbient(vec3(0.0, 1.0, 0.0), depth) * 1.2);
  float edge = smoothstep(0.0, 0.16, vT) * smoothstep(1.0, 0.55, vT);
  if (edge < 0.04) discard;
  float alpha = (0.16 + 0.30 * (1.0 - vT)) * edge;
  col += flesh * pow(1.0 - abs(dot(vec3(0.0, 1.0, 0.0), V)), 2.0) * 0.2;
  gl_FragColor = vec4(finishLife(col, vWorld), alpha);
}
