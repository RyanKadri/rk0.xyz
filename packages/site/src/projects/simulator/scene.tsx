import { ReactNode } from "react";
import { Viewport } from "./camera";
import { DESK_HEIGHT, Desk, Keyboard, MonitorBody, Mouse, Mug, Poster, Room, SwivelChair } from "./furniture";
import { Vec3 } from "./geometry";
import { Person } from "./person";
import { Group, Plane } from "./primitives";

/** Gap between the bottom of the screen and the desk */
const MONITOR_STAND = 11;
const PERSON_Z = 76;

const deskDrop = (viewport: Viewport) => viewport.screenHeight / 2 + MONITOR_STAND;

/** What the camera centers on once it has pulled back */
export const sceneCenter = (viewport: Viewport): Vec3 => [0, deskDrop(viewport) + 3, 45];

interface Props {
  viewport: Viewport;
  /** Whatever is on the monitor. Fills the screen */
  children: ReactNode;
}

export function Scene({ viewport, children }: Props) {
  const { screenWidth, screenHeight } = viewport;
  const desk = deskDrop(viewport);
  const floor = desk + DESK_HEIGHT;

  const mouse: Vec3 = [30, desk, 26];
  const keyboard: Vec3 = [-3, desk, 26];
  const relativeToPerson = ([x, y, z]: Vec3): Vec3 => [x, y - floor, z - PERSON_Z];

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
      <Plane width={screenWidth} height={screenHeight} style={{ backgroundColor: "white" }}>
        {children}
      </Plane>
      <Group at={keyboard}>
        <Keyboard />
      </Group>
      <Group at={mouse}>
        <Mouse />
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
        <Person
          leftHand={relativeToPerson([keyboard[0] - 11, desk - 4.6, keyboard[2] + 4])}
          rightHand={relativeToPerson([mouse[0], desk - 5.6, mouse[2] + 3])}
        />
      </Group>
    </>
  );
}
