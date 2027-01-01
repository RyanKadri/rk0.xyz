import { memo } from "react";
import { Vec3, solveElbow } from "./geometry";
import { DESK_HEIGHT, RIGHT_SHOULDER } from "./layout";
import { Box, Extrusion, Group, Limb } from "./primitives";

const skin = "#e0ac7e";
const hair = "#4a2f1d";
const shirt = "#00897b";
const pants = "#34495e";
const shoes = "#e8e8e8";

const UPPER_ARM = 28;
const FOREARM = 26;

/** The back bends at the hips, and then some more halfway up */
const torso = [
  { y: -49.4, z: 9.6 },
  { y: -76, z: 5.9 },
  { y: -101.5, z: -2.9 },
  { y: -95.1, z: -21.3 },
  { y: -71.4, z: -13.1 },
  { y: -46.6, z: -9.6 },
];

/** Just below the chin */
const LEFT_FIST: Vec3 = [-6, -94.5, -24];
/** Propped up on the edge of the desk */
const LEFT_ELBOW: Vec3 = [-19, -DESK_HEIGHT - 5, -37.5];

interface ArmProps {
  shoulder: Vec3;
  elbow: Vec3;
  hand: Vec3;
}

function Arm({ shoulder, elbow, hand }: ArmProps) {
  return (
    <>
      <Limb from={shoulder} to={elbow} thickness={10} color={shirt} />
      <Limb from={elbow} to={hand} thickness={7.5} color={skin} />
    </>
  );
}

/** The hand is relative to the person. The arm bends to follow it */
export function RightArm({ hand }: { hand: Vec3 }) {
  const elbow = solveElbow(RIGHT_SHOULDER, hand, UPPER_ARM, FOREARM, [0.6, 1, 0.3]);
  return (
    <>
      <Arm shoulder={RIGHT_SHOULDER} elbow={elbow} hand={hand} />
      <Box at={hand} size={[9, 5, 11]} color={skin} />
    </>
  );
}

/**
 * A blocky person, sitting down and facing -z. They have been at this for a while, so they are hunched over with their
 * chin on their left hand. The right arm is not included. The origin is on the floor below their hips.
 */
export const PersonBody = memo(function PersonBody() {
  const [shoulderX, shoulderY, shoulderZ] = RIGHT_SHOULDER;
  return (
    <>
      <Extrusion width={34} profile={torso} color={shirt} />
      <Limb from={[0, -95, -11]} to={[-1.5, -102, -16]} thickness={10} color={skin} />
      <Group at={[-2, -109, -19]} rotate="rotateZ(-8deg) rotateX(4deg)">
        {/* The face and the back of the neck fit around the hair, without overlapping it */}
        <Box at={[0, 0.75, -2]} size={[21, 20.5, 17]} color={skin} />
        <Box at={[0, 7.25, 8.5]} size={[21, 7.5, 4]} color={skin} />
        {/* Hair: a cap on top, plus a slab down the back of the head */}
        <Box at={[0, -12, 0.5]} size={[23, 5, 24]} color={hair} />
        <Box at={[0, -3, 9.5]} size={[23, 13, 6]} color={hair} />
      </Group>

      <Arm shoulder={[-shoulderX, shoulderY, shoulderZ]} elbow={LEFT_ELBOW} hand={LEFT_FIST} />
      <Box at={LEFT_FIST} size={[9, 8, 9]} rotate="rotateZ(-8deg)" color={skin} />

      {[-9.5, 9.5].map(x => (
        <div key={x} style={{ position: "absolute", transformStyle: "preserve-3d" }}>
          <Box at={[x, -54, -21]} size={[15, 14, 56]} color={pants} />
          <Box at={[x, -27, -42]} size={[13, 40, 13]} color={pants} />
          <Box at={[x, -3.5, -46]} size={[12, 7, 27]} color={shoes} />
        </div>
      ))}
    </>
  );
});
