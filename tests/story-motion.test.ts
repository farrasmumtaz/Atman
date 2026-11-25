import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStoryPose, sampleStory, storyStops, storyProgressAtScroll } from '../src/lib/story-motion.ts';

test('story choreography follows measured section positions rather than equal viewport panels', () => {
  const offsets = [0, 900, 1600, 2250, 2900, 3575, 4250];
  offsets.forEach((offset, index) => assert.equal(storyProgressAtScroll(offset, offsets), storyStops[index]));
  assert.equal(storyProgressAtScroll(1250, offsets), (storyStops[1] + storyStops[2]) / 2);
  assert.equal(storyProgressAtScroll(-20, offsets), 0);
  assert.equal(storyProgressAtScroll(9000, offsets), 1);
});

test('one continuous bottle holds its side during notes, approaches label/cap, and returns at closing', () => {
  const stages = storyStops.map((stop) => sampleStory(stop));
  assert.equal(stages[0].x, 0);
  assert.ok(stages[1].x < -1);
  assert.equal(stages[2].x, stages[1].x);
  assert.equal(stages[3].x, stages[1].x);
  assert.ok(stages[4].cameraZ < stages[0].cameraZ);
  assert.ok(stages[5].cameraY > stages[4].cameraY);
  assert.equal(stages.at(-1)?.x, 0);
  assert.ok(stages.at(-1)!.cameraZ > stages[0].cameraZ);
  for (const stop of storyStops.slice(1, -1)) {
    const left = sampleStory(stop - .00001), right = sampleStory(stop + .00001);
    for (const key of Object.keys(left) as (keyof typeof left)[]) assert.ok(Math.abs(left[key] - right[key]) < .01, `${key} jumps at ${stop}`);
  }
});

test('mobile poses stay centered and legible inside the bounded safe-area stage', () => {
  for (const stop of storyStops) {
    const pose = sampleStory(stop, true);
    assert.ok(Math.abs(pose.y) <= .15, `vertical offset ${pose.y} escapes the compact stage`);
    assert.ok(pose.scale >= .7 && pose.scale <= 1.4, `scale ${pose.scale} does not fit the compact stage`);
  }
});

test('mobile limits lateral travel/zoom; input clamps safely and output can be reused', () => {
  const pose = createStoryPose();
  for (let step = 0; step <= 100; step++) {
    assert.equal(sampleStory(step / 100, true, pose), pose);
    assert.ok(Math.abs(pose.x) < .2);
    assert.ok(pose.cameraZ >= 8 && pose.cameraZ <= 10);
    assert.ok(Object.values(pose).every(Number.isFinite));
  }
  assert.deepEqual(sampleStory(-1), sampleStory(0));
  assert.deepEqual(sampleStory(2), sampleStory(1));
  assert.deepEqual(sampleStory(NaN), sampleStory(0));
});
