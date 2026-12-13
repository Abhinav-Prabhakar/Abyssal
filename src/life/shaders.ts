// GLSL lives in /shaders/life; imported as strings so Vite/TypeScript see it
// as data. No template preprocessing happens at runtime beyond the engine
// WATER_COMMON_GLSL concatenation done in common.ts.
import kelpVert from '../../shaders/life/kelp.vert.glsl?raw';
import kelpFrag from '../../shaders/life/kelp.frag.glsl?raw';
import grassVert from '../../shaders/life/grass.vert.glsl?raw';
import grassFrag from '../../shaders/life/grass.frag.glsl?raw';
import fishVert from '../../shaders/life/fish.vert.glsl?raw';
import fishFrag from '../../shaders/life/fish.frag.glsl?raw';
import benthicVert from '../../shaders/life/benthic.vert.glsl?raw';
import benthicFrag from '../../shaders/life/benthic.frag.glsl?raw';
import jellyBellVert from '../../shaders/life/jelly_bell.vert.glsl?raw';
import jellyBellFrag from '../../shaders/life/jelly_bell.frag.glsl?raw';
import jellyTentacleVert from '../../shaders/life/jelly_tentacle.vert.glsl?raw';
import jellyTentacleFrag from '../../shaders/life/jelly_tentacle.frag.glsl?raw';
import whaleVert from '../../shaders/life/whale.vert.glsl?raw';
import whaleFrag from '../../shaders/life/whale.frag.glsl?raw';
import snowVert from '../../shaders/life/snow.vert.glsl?raw';
import snowFrag from '../../shaders/life/snow.frag.glsl?raw';
import deepPointsVert from '../../shaders/life/deep_points.vert.glsl?raw';
import deepPointsFrag from '../../shaders/life/deep_points.frag.glsl?raw';
import wakeVert from '../../shaders/life/wake.vert.glsl?raw';
import wakeFrag from '../../shaders/life/wake.frag.glsl?raw';
import turtleVert from '../../shaders/life/turtle.vert.glsl?raw';
import turtleFrag from '../../shaders/life/turtle.frag.glsl?raw';
import mantaVert from '../../shaders/life/manta.vert.glsl?raw';
import mantaFrag from '../../shaders/life/manta.frag.glsl?raw';
import sharkVert from '../../shaders/life/shark.vert.glsl?raw';
import sharkFrag from '../../shaders/life/shark.frag.glsl?raw';
import squidVert from '../../shaders/life/squid.vert.glsl?raw';
import squidFrag from '../../shaders/life/squid.frag.glsl?raw';
import anglerVert from '../../shaders/life/angler.vert.glsl?raw';
import anglerFrag from '../../shaders/life/angler.frag.glsl?raw';
import dumboVert from '../../shaders/life/dumbo.vert.glsl?raw';
import dumboFrag from '../../shaders/life/dumbo.frag.glsl?raw';
import crabVert from '../../shaders/life/crab.vert.glsl?raw';
import crabFrag from '../../shaders/life/crab.frag.glsl?raw';
import plumeVert from '../../shaders/life/plume.vert.glsl?raw';

export const LIFE_GLSL = {
  kelpVert,
  kelpFrag,
  grassVert,
  grassFrag,
  fishVert,
  fishFrag,
  benthicVert,
  benthicFrag,
  jellyBellVert,
  jellyBellFrag,
  jellyTentacleVert,
  jellyTentacleFrag,
  whaleVert,
  whaleFrag,
  snowVert,
  snowFrag,
  deepPointsVert,
  deepPointsFrag,
  wakeVert,
  wakeFrag,
  turtleVert,
  turtleFrag,
  mantaVert,
  mantaFrag,
  sharkVert,
  sharkFrag,
  squidVert,
  squidFrag,
  anglerVert,
  anglerFrag,
  dumboVert,
  dumboFrag,
  crabVert,
  crabFrag,
  plumeVert,
};
