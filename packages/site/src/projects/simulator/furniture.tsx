import { DESK_HEIGHT } from "./layout";
import { Box, Group, Plane, cm } from "./primitives";

const wood = "#b98a5a";
const metal = "#8d949b";
const plastic = "#2b2f33";
const upholstery = "#455a64";

/** Origin is on the floor below the center of the desk */
export function Desk() {
  return (
    <>
      <Box at={[0, 1.5 - DESK_HEIGHT, 0]} size={[140, 3, 70]} color={wood} />
      {[-66, 66].map(x =>
        [-31, 31].map(z => (
          <Box key={`${x},${z}`} at={[x, (3 - DESK_HEIGHT) / 2, z]} size={[4, DESK_HEIGHT - 3, 4]} color={metal} />
        )),
      )}
    </>
  );
}

/** Origin is on the floor below the center of the seat. Faces -z */
export function SwivelChair() {
  return (
    <>
      <Box at={[0, -42.5, 0]} size={[46, 7, 44]} color={upholstery} />
      <Box at={[0, -73, 22]} size={[40, 32, 5]} color={upholstery} />
      <Box at={[0, -48, 26]} size={[7, 24, 3]} color={plastic} />
      <Box at={[0, -37.5, 14]} size={[7, 3, 27]} color={plastic} />
      <Box at={[0, -24, 0]} size={[5, 30, 5]} color={metal} />
      {[0, 72, 144, 216, 288].map(angle => (
        <Group key={angle} rotate={`rotateY(${angle}deg)`}>
          <Box at={[0, -8, 15]} size={[5, 3, 28]} color={plastic} />
          <Box at={[0, -3.25, 27]} size={[4, 6.5, 6]} color={plastic} />
        </Group>
      ))}
    </>
  );
}

interface MonitorProps {
  screenWidth: number;
  screenHeight: number;
  /** Distance from the center of the screen to the desk */
  deskDrop: number;
}

/** Origin is the center of the screen, which sits just in front of the bezel */
export function MonitorBody({ screenWidth, screenHeight, deskDrop }: MonitorProps) {
  return (
    <>
      <Box at={[0, 0.75, -2.2]} size={[screenWidth + 3, screenHeight + 4.5, 4]} color={plastic} />
      <Box at={[0, deskDrop / 2, -6]} size={[7, deskDrop, 3]} color={plastic} />
      <Box at={[0, deskDrop - 0.75, -4]} size={[26, 1.5, 18]} color={plastic} />
    </>
  );
}

/** Origin is on the desk below the center of the keyboard */
export function Keyboard() {
  return (
    <>
      <Box at={[0, -1, 0]} size={[42, 2, 14]} color="#d5d8db" />
      <Group at={[0, -2.1, 0]} rotate="rotateX(90deg)">
        <Plane
          width={40}
          height={12}
          style={{
            background: `repeating-linear-gradient(90deg, transparent 0 ${cm(2)}, #d5d8db ${cm(2)} ${cm(2.5)}),
              repeating-linear-gradient(#f7f7f7 0 ${cm(2)}, #d5d8db ${cm(2)} ${cm(2.5)})`,
          }}
        />
      </Group>
    </>
  );
}

export function Mouse() {
  return <Box at={[0, -1.5, 0]} size={[6, 3, 10]} color="#f5f5f5" />;
}

interface MousePadProps {
  width: number;
  depth: number;
}

export function MousePad({ width, depth }: MousePadProps) {
  return <Box at={[0, -0.15, 0]} size={[width, 0.3, depth]} color="#37474f" />;
}

export function Mug() {
  return (
    <>
      <Box at={[0, -5, 0]} size={[8, 10, 8]} color="#e53935" />
      <Box at={[0, -5, 5.5]} size={[2, 6, 3]} color="#e53935" />
      <Group at={[0, -10.1, 0]} rotate="rotateX(90deg)">
        <Plane width={6} height={6} style={{ backgroundColor: "#3e2723" }} />
      </Group>
    </>
  );
}

/** Two walls and a floor. Origin is on the floor, in the corner below the poster */
export function Room() {
  const width = 560;
  const depth = 520;
  const height = 300;
  return (
    <>
      <Group at={[width / 2, 0, depth / 2]} rotate="rotateX(90deg)">
        <Plane width={width} height={depth} style={{ backgroundColor: "#a1887f" }} />
      </Group>
      <Group at={[width / 2, -height / 2, 0]}>
        <Plane width={width} height={height} style={{ backgroundColor: "#e3e8e6" }} />
      </Group>
      <Group at={[0, -height / 2, depth / 2]} rotate="rotateY(90deg)">
        <Plane width={depth} height={height} style={{ backgroundColor: "#cfd8d5" }} />
      </Group>
      <Box at={[width / 2, -4, 0.75]} size={[width, 8, 1.5]} color="#fafafa" />
      <Box at={[0.75, -4, depth / 2]} size={[1.5, 8, depth]} color="#fafafa" />
    </>
  );
}

/** Origin is on the wall, at the center of the poster */
export function Poster() {
  return (
    <>
      <Box at={[0, 0, 0.75]} size={[70, 42, 1.5]} color="#37474f" />
      <Group at={[0, 0, 1.6]}>
        <Plane width={64} height={36} style={{ background: "center / cover url(/images/business-cat.jpg)" }} />
      </Group>
    </>
  );
}
