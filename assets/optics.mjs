// A vertical lens shift keeps the wall edges straight in the eye-level photographs.
// The overhead drawing and the sectional transition retain the authored perspective.
const radians = Math.PI / 180;
const saturate = number => Math.max(0, Math.min(1, number));
const ease = number => { const t = saturate(number); return t*t*(3-2*t); };
export function frameLens(state, aspect) {
  const level = ease((4.0-state.eye[1])/1.5) * ease((47-Math.abs(state.pitch))/22) * (1-state.sheet);
  const yaw = state.yaw * radians;
  const correctedPitch = state.pitch * (1-level) * radians;
  const authoredFov = state.fov * radians;
  const horizontalMinimum = 2*Math.atan(Math.tan(23*radians)/Math.max(.1,aspect));
  const fov = authoredFov + level * (Math.min(97*radians,Math.max(authoredFov,horizontalMinimum))-authoredFov);
  const captionOffset = .22 * ease((.85-aspect)/.35) * level;
  const shift = -Math.tan(state.pitch*radians - correctedPitch)/Math.tan(fov/2) - captionOffset;
  const direction = [-Math.sin(yaw)*Math.cos(correctedPitch), -Math.sin(correctedPitch), -Math.cos(yaw)*Math.cos(correctedPitch)];
  return {direction, shift, fov:fov/radians};
}
