export type StoryPose = {
  x: number; y: number; scale: number; rx: number; ry: number; rz: number;
  cameraX: number; cameraY: number; cameraZ: number; lookY: number;
};

// Six sections: hero, three notes, 150vh detail (label then cap), closing.
export const storyStops = [0, 1 / 5.5, 2 / 5.5, 3 / 5.5, 4 / 5.5, 4.75 / 5.5, 1];

// Notes are editorial content: their actual height, not a fixed viewport, sets the timing.
export function storyProgressAtScroll(scrollY: number, offsets: readonly number[]): number {
  if (offsets.length !== storyStops.length || !Number.isFinite(scrollY)) return 0;
  if (scrollY <= offsets[0]) return 0;
  for (let index = 1; index < offsets.length; index++) {
    if (scrollY <= offsets[index]) {
      const distance = offsets[index] - offsets[index - 1];
      const progress = distance > 0 ? (scrollY - offsets[index - 1]) / distance : 1;
      return storyStops[index - 1] + progress * (storyStops[index] - storyStops[index - 1]);
    }
  }
  return 1;
}

const poses: StoryPose[] = [
  { x: 0, y: .1, scale: 1.05, rx: .06, ry: -.3, rz: -.08, cameraX: 0, cameraY: .8, cameraZ: 8.5, lookY: .65 },
  { x: -1.8, y: .05, scale: .83, rx: .02, ry: .22, rz: .025, cameraX: 0, cameraY: .6, cameraZ: 8.8, lookY: .35 },
  { x: -1.8, y: .05, scale: .83, rx: .02, ry: -.22, rz: -.025, cameraX: 0, cameraY: .6, cameraZ: 8.8, lookY: .35 },
  { x: -1.8, y: .05, scale: .83, rx: .02, ry: .42, rz: .025, cameraX: 0, cameraY: .6, cameraZ: 8.8, lookY: .35 },
  { x: 1.65, y: 0, scale: 1.08, rx: .04, ry: -.1, rz: -.08, cameraX: .75, cameraY: .1, cameraZ: 5.1, lookY: 0 },
  { x: 1.7, y: -.6, scale: 1.1, rx: -.1, ry: -.55, rz: -.04, cameraX: 1.3, cameraY: 1.1, cameraZ: 4.8, lookY: .8 },
  { x: 0, y: -.65, scale: .62, rx: 0, ry: -.2, rz: 0, cameraX: 0, cameraY: .65, cameraZ: 10.2, lookY: .3 },
];
const poseKeys = Object.keys(poses[0]) as (keyof StoryPose)[];

export function createStoryPose(): StoryPose { return { ...poses[0] }; }

export function sampleStory(progress: number, mobile = false, out = createStoryPose()): StoryPose {
  const p = Number.isFinite(progress) ? Math.min(1, Math.max(0, progress)) : 0;
  let segment = 0;
  while (segment < storyStops.length - 2 && p > storyStops[segment + 1]) segment++;
  const t = (p - storyStops[segment]) / (storyStops[segment + 1] - storyStops[segment]);
  const eased = t * t * (3 - 2 * t);
  const a = poses[segment], b = poses[segment + 1];
  for (const key of poseKeys) out[key] = a[key] + (b[key] - a[key]) * eased;
  if (mobile) {
    out.x *= .07;
    // The mobile canvas is a bounded stage between navigation and copy.
    out.y = .05;
    out.scale *= 1.2;
    out.cameraX *= .12;
    out.cameraY = .55;
    out.cameraZ = 9 + (out.cameraZ - 7.4) * .25;
    out.lookY = 0;
  }
  return out;
}
