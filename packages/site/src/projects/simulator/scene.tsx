import { ReactNode, memo } from "react";
import { Viewport } from "./camera";
import { Desk, Keyboard, MonitorBody, Mouse, MousePad, Mug, Poster, Room, SwivelChair } from "./furniture";
import { Vec3 } from "./geometry";
import { DESK_HEIGHT, DeskPosition, PERSON_Z, deskDrop, mousePadCenter, mousePadSize } from "./layout";
import { Arm, PersonBody } from "./person";
import { Group, Plane } from "./primitives";

const KEYBOARD_X = -11;
const KEYBOARD_Z = 26;

/** Everything that stays put while playing */
const Office = memo(function Office({ viewport }: { viewport: Viewport }) {
  const { screenWidth, screenHeight } = viewport;
  const desk = deskDrop(viewport);
  const floor = desk + DESK_HEIGHT;
  const pad = mousePadSize(viewport);

  return (
    <>
      <Group at={[-150, floor, -40]}>
        <Room />
      </Group>
      <Group at={[-70, floor - 142, -40]}>
        <Poster />
      </Group>

      <Group at={[0, floor, 8]}>
        <Desk />
      </Group>
      <MonitorBody screenWidth={screenWidth} screenHeight={screenHeight} deskDrop={desk} />
      <Group at={[KEYBOARD_X, desk, KEYBOARD_Z]}>
        <Keyboard />
      </Group>
      <Group at={[mousePadCenter.x, desk, mousePadCenter.z]}>
        <MousePad width={pad.width + 9} depth={pad.depth + 10} />
      </Group>
      <Group at={[-50, desk, 14]} rotate="rotateY(30deg)">
        <Mug />
      </Group>

      <Group at={[0, floor - 0.2, PERSON_Z]} rotate="rotateX(90deg)">
        <Plane
          width={90}
          height={90}
          style={{ background: "radial-gradient(closest-side, rgb(0 0 0 / 0.4), transparent)" }}
        />
      </Group>
      <Group at={[0, floor, PERSON_Z]}>
        <SwivelChair />
      </Group>
    </>
  );
});

interface Props {
  viewport: Viewport;
  mouse: DeskPosition;
  isPressed: boolean;
  /** Whatever is on the monitor. Fills the screen */
  children: ReactNode;
}

export function Scene({ viewport, mouse, isPressed, children }: Props) {
  const desk = deskDrop(viewport);
  const floor = desk + DESK_HEIGHT;
  const relativeToPerson = ([x, y, z]: Vec3): Vec3 => [x, y - floor, z - PERSON_Z];

  return (
    <>
      <Office viewport={viewport} />
      <Plane width={viewport.screenWidth} height={viewport.screenHeight} style={{ backgroundColor: "white" }}>
        {children}
      </Plane>
      <Group at={[mouse.x, desk - 0.3, mouse.z]}>
        <Mouse />
      </Group>
      <Group at={[0, floor, PERSON_Z]}>
        <PersonBody />
        <Arm side={-1} hand={relativeToPerson([KEYBOARD_X - 11, desk - 4.6, KEYBOARD_Z + 4])} />
        <Arm side={1} hand={relativeToPerson([mouse.x, desk - (isPressed ? 4.9 : 5.9), mouse.z + 3])} />
      </Group>
    </>
  );
}
