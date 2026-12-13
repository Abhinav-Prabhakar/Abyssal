precision highp float;

varying vec3 vWorld;
varying vec3 vNormalW;
varying vec3 vLocal;

void main() {
  vec3 N = normalize(vNormalW);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vWorld);
  float depth = max(-vWorld.y, 0.0);

  vec3 dorsal = vec3(0.045, 0.060, 0.070);
  vec3 ventral = vec3(0.66, 0.68, 0.66);
  float down = smoothstep(0.15, -0.45, N.y);
  vec3 albedo = mix(dorsal, ventral, down);

  // faint dorsal markings near the shoulders
  float mark = smoothstep(0.62, 0.8, vnoise(vLocal.xz * 3.6 + 6.0));
  albedo += vec3(0.06, 0.07, 0.07) * mark * (1.0 - down) * 0.5;

  // gill slits on the underside, fanned behind the mouth
  if (down > 0.5) {
    float slits = smoothstep(0.012, 0.0, abs(vLocal.z - 0.30)) +
                  smoothstep(0.012, 0.0, abs(vLocal.z - 0.18)) +
                  smoothstep(0.012, 0.0, abs(vLocal.z - 0.06));
    float reach = smoothstep(0.55, 0.1, abs(vLocal.x));
    albedo *= 1.0 - slits * reach * 0.55;
  }

  // mouth line and cephalic fins
  float mouth = smoothstep(0.035, 0.0, abs(vLocal.z - 0.42)) * smoothstep(0.55, 0.1, abs(vLocal.x));
  albedo *= 1.0 - mouth * 0.5;

  float sunV = lifeSunVis(depth);
  vec3 ambient = lifeAmbient(N, depth);
  float wrap = max((dot(N, uSunDir) + 0.4) / 1.4, 0.0);
  vec3 col = albedo * (ambient * 1.3 + uSunColor * sunV * wrap * 0.7);
  vec3 spec;
  float lamp = lifeSubLamp(vWorld, N, spec);
  col += albedo * lamp * 1.35 + spec * 0.25;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.8);
  col += uScatter * fres * 0.24;
  gl_FragColor = vec4(finishLife(col, vWorld), 1.0);
}
