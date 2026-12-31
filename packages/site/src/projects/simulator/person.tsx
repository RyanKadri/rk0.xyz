import { Vec3, solveElbow } from "./geometry";
import { Box, Limb } from "./primitives";

const skin = "#e0ac7e";
const hair = "#4a2f1d";
const shirt = "#00897b";
const pants = "#34495e";
const shoes = "#e8e8e8";

const UPPER_ARM = 28;
const FOREARM = 26;

interface ArmProps {
  side: 1 | -1;
  hand: Vec3;
}

function Arm({ side, hand }: ArmProps) {
  const shoulder: Vec3 = [side * 22, -96, 0];
  const elbow = solveElbow(shoulder, hand, UPPER_ARM, FOREARM, [side * 0.6, 1, 0.3]);
  return (
    <>
      <Limb from={shoulder} to={elbow} thickness={10} color={shirt} />
      <Limb from={elbow} to={hand} thickness={7.5} color={skin} />
      <Box at={hand} size={[9, 5, 11]} color={skin} />
    </>
  );
}

interface Props {
  /** Hand positions, relative to the person. The arms bend to follow them */
  leftHand: Vec3;
  rightHand: Vec3;
}

/** A blocky person, sitting down and facing -z. The origin is on the floor below their hips */
export function Person({ leftHand, rightHand }: Props) {
  return (
    <>
      <Box at={[0, -115, -2]} size={[21, 22, 21]} color={skin} />
      {/* Hair: a cap on top, plus a slab down the back of the head */}
      <Box at={[0, -127, -1.5]} size={[23, 5, 24]} color={hair} />
      <Box at={[0, -118, 7.5]} size={[23, 13, 6]} color={hair} />
      <Box at={[0, -102, 0]} size={[10, 5, 10]} color={skin} />
      <Box at={[0, -74, 0]} size={[34, 52, 19]} color={shirt} />

      <Arm side={-1} hand={leftHand} />
      <Arm side={1} hand={rightHand} />

      {[-9.5, 9.5].map(x => (
        <div key={x} style={{ position: "absolute", transformStyle: "preserve-3d" }}>
          <Box at={[x, -54, -21]} size={[15, 14, 56]} color={pants} />
          <Box at={[x, -27, -42]} size={[13, 40, 13]} color={pants} />
          <Box at={[x, -3.5, -46]} size={[12, 7, 27]} color={shoes} />
        </div>
      ))}
    </>
  );
}
