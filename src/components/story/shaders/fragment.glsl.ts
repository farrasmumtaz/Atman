export const fragmentShader = /* glsl */ `
uniform vec3 uMist;
uniform vec3 uCitrus;
uniform vec3 uFloral;
uniform vec3 uWood;
uniform vec3 uBottle;
varying float vState;
varying float vAlpha;
varying float vTone;
vec3 palette(float s) {
  if (s < 1.) return mix(uMist,uCitrus,s);
  if (s < 2.) return mix(uCitrus,uFloral,s-1.);
  if (s < 3.) return mix(uFloral,uWood,s-2.);
  return mix(uWood,uBottle,clamp(s-3.,0.,1.));
}
void main() {
  vec2 uv = gl_PointCoord*2.-1.;
  float radius = dot(uv,uv);
  if (radius > 1.) discard;
  float alpha = exp(-radius*3.5) * (1.-smoothstep(.55,1.,radius)) * vAlpha * .22;
  gl_FragColor = vec4(palette(vState) * mix(.6,1.,vTone), alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
