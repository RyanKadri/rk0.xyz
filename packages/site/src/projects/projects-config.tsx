import { Link, Typography } from "@mui/material";
import { ReactNode } from "react";
import simulator from "../../../../public/projects/class-website-simulator.webp";
import mandelbrot from "../../../../public/projects/mandelbrot.webp";
import utils from "../../../../public/projects/utils.webp";

export interface ProjectConfig {
  name: string;
  link: string;
  image: StaticImageData;
  imageAlt: string;
  description: ReactNode;
}

export const simulatorLink = "/projects?simulator";

export const projects: ProjectConfig[] = [
  {
    name: "Random utils",
    link: "https://utils.rk0.xyz",
    image: utils,
    imageAlt: "utils.rk0.xyz site screenshot",
    description: (
      <>
        <Typography variant="body1">
          A collection of frontend-only calculators and utilities
        </Typography>
      </>
    ),
  },
  {
    name: "Mandelbrot Viewer",
    link: "https://mandelbrot.rk0.xyz",
    image: mandelbrot,
    imageAlt: "An image of the Mandelbrot set",
    description: (
      <>
        <Typography variant="body1">
          This app was mostly written in plain TypeScript. I used the Canvas API to plot the Mandelbrot set. In order to
          improve graphing performance, I used WebWorkers (for parallelism) and WebAssembly (compiled from Rust)
        </Typography>
        <Typography variant="body1">
          I wrote a{" "}
          <Link href="https://medium.com/capital-one-tech/optimizing-graphing-performance-on-the-web-660c88753a01">
            blog post
          </Link>{" "}
          with more details about performance-tuning TypeScript
        </Typography>
        <Typography variant="body1">
          <Link href="https://github.com/RyanKadri/mandelbrot-viewer">Github</Link>
        </Typography>
      </>
    ),
  },
  {
    name: "Class Website Simulator",
    link: simulatorLink,
    image: simulator,
    imageAlt: "A blocky person sitting at a desk, looking at this website",
    description: (
      <>
        <Typography variant="body1">
          A hyper-realistic simulation of what it is like to visit this website
        </Typography>
      </>
    ),
  },
];
