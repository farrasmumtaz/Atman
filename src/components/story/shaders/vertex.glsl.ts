export const vertexShader = /* glsl */ `
uniform float uTime;
uniform float uState;
uniform float uScroll;
uniform float uPixelRatio;
uniform float uReduced;
uniform vec2 uPointer;
attribute vec3 aBottle;
attribute vec3 aBottleNormal;
attribute vec4 aRandom;
varying float vState;
varying float vAlpha;
varying float vTone;

vec3 gradientHash(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return normalize(fract((p.xxy + p.yzz) * p.zyx) * 2. - 1. + .0001);
}
// Simplex corner contribution with its analytic spatial gradient.
vec4 corner(vec3 x, vec3 cell) {
  float w = max(.6 - dot(x, x), 0.);
  vec3 g = gradientHash(cell);
  float n = dot(g, x);
  return vec4(w*w*w*w*g - 8.*w*w*w*n*x, w*w*w*w*n) * 32.;
}
vec4 simplex(vec3 p) {
  vec3 i = floor(p + dot(p, vec3(1./3.)));
  vec3 x = p - i + dot(i, vec3(1./6.));
  vec3 order = step(x.yzx, x.xyz);
  vec3 first = min(order, 1. - order.zxy);
  vec3 second = max(order, 1. - order.zxy);
  return corner(x, i) + corner(x-first+1./6., i+first)
    + corner(x-second+1./3., i+second) + corner(x-.5, i+1.);
}
vec3 curl(vec3 p) {
  vec3 dx = simplex(p).xyz;
  vec3 dy = simplex(p + vec3(31.4, 17.7, 9.2)).xyz;
  vec3 dz = simplex(p + vec3(8.3, 47.2, 21.8)).xyz;
  return vec3(dz.y-dy.z, dx.z-dz.x, dy.x-dx.y) * .22;
}
float smoother(float t) { return t*t*t*(t*(t*6.-15.)+10.); }

vec3 form(float stage, vec3 flow) {
  float angle = aRandom.x * 6.283185;
  if (stage < .5) return position + flow * .65;
  if (stage < 1.5) {
    float radius = .7 + aRandom.y * 1.7;
    float turn = angle + position.y * .45 + flow.z * .25;
    return vec3(cos(turn)*radius, position.y*.7, sin(turn)*radius*.55) + flow*.32;
  }
  if (stage < 2.5) {
    float radius = .55 + aRandom.y * (1.1 + .7*cos(angle*5.));
    return vec3(cos(angle)*radius, sin(angle)*radius + .3, position.z*.4) + flow*.35;
  }
  if (stage < 3.5) {
    float lane = floor(aRandom.x*7.);
    float grain = (lane - 3.) * .48;
    float bend = position.y * 1.35 + lane * .65 + flow.z*.3;
    return vec3(grain + .55*sin(bend) + flow.x*.12 + (aRandom.z-.5)*.045,
      position.y, .55*cos(bend*.7) + flow.y*.12);
  }
  return aBottle + flow*.025;
}
void main() {
  float time = uTime * (.13 + aRandom.w*.1);
  vec3 p = position*.45 + vec3(0., time, -time*.3);
  vec3 flow = curl(p) + .42*curl(p*2.13 + 7.1) + .12*simplex(p*4.37).xyz;
  float state = clamp(uState, 0., 4.);
  float stage = floor(state);
  float delay = .08 + aRandom.z*.27 + clamp(length(position)/4.,0.,1.)*.18;
  float blend = smoother(clamp((fract(state)-delay)/(1.-delay),0.,1.));
  vState = stage + blend;
  vec3 point = mix(form(stage, flow), form(min(stage+1.,4.), flow), blend);
  float bottleWeight = smoothstep(3.,4.,vState);
  point += flow * uScroll * .05 * (1.-bottleWeight);
  vec4 viewPoint = modelViewMatrix * vec4(point, 1.);
  vec2 delta = viewPoint.xy - uPointer * vec2(3.2, 2.4);
  viewPoint.xy += normalize(delta + .0001) * exp(-dot(delta,delta)*1.5) * .24 * (1.-uReduced);
  gl_Position = projectionMatrix * viewPoint;
  float sprite = mix(14., 4., smoothstep(2.5,4.,vState));
  gl_PointSize = clamp(sprite * (.7+aRandom.w*.6) * uPixelRatio * 7. / max(1.,-viewPoint.z), 1., 28.);
  float edge = 1. - abs(dot(normalize(normalMatrix*aBottleNormal), normalize(-viewPoint.xyz)));
  float density = smoothstep(-.6,.7,simplex(p*.7).w);
  vAlpha = mix(.12*density, .12 + .88*edge*edge, bottleWeight);
  vTone = aRandom.y;
}
`;
