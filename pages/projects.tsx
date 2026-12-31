import { Card, CardContent, Link, Typography, styled } from "@mui/material";
import dynamic from "next/dynamic";
import Head from "next/head";
import NextLink from "next/link";
import { useRouter } from "next/router";
import { projects, simulatorLink } from "../packages/site/src/projects/projects-config";

const ClassWebsiteSimulator = dynamic(() => import("../packages/site/src/projects/simulator/class-website-simulator"), {
  ssr: false,
});

const Container = styled("main")(({ theme }) => ({
  padding: theme.spacing(2),
  maxWidth: 1200,
  [theme.breakpoints.down("sm")]: {
    padding: theme.spacing(),
  },
  "& .card": {
    display: "flex",
    padding: theme.spacing(2),
    gap: theme.spacing(),
    marginBottom: theme.spacing(),
    [theme.breakpoints.down("sm")]: {
      flexDirection: "column",
    },
  },
  "& .content": {
    padding: 0,
  },
  "& .cardTitle": {
    marginBottom: theme.spacing(),
  },
  "& .screenshot": {
    width: 350,
    height: 250,
    [theme.breakpoints.down("sm")]: {
      width: "100%",
      height: "initial",
    },
  },
  "& .title": {
    marginBottom: theme.spacing(2),
  },
}));

const externalLinkProps = { target: "_blank", rel: "noopener" };
// The simulator takes over from this exact page, so opening it shouldn't navigate or scroll
const simulatorLinkProps = { component: NextLink, shallow: true, scroll: false };

export default function ProjectView() {
  const router = useRouter();
  const linkProps = (link: string) => (link === simulatorLink ? simulatorLinkProps : externalLinkProps);

  // If the person in the simulator browsed to a different page, that's where we are now
  const leaveSimulator = async (path: string, scrollTop: number) => {
    if (path === router.pathname) {
      router.replace(path, undefined, { shallow: true, scroll: false });
    } else {
      await router.replace(path);
      window.scrollTo({ top: scrollTop, behavior: "instant" });
    }
  };

  return (
    <Container>
      <Head>
        <title>My Projects</title>
      </Head>
      <Typography variant="h4" className={"title"}>
        Personal Projects
      </Typography>
      {projects.map(project => (
        <Card key={project.link} className={"card"} component="article">
          <CardContent className={"content"}>
            <Typography variant="h5" className={"cardTitle"}>
              <Link href={project.link} {...linkProps(project.link)}>
                {project.name}
              </Link>
            </Typography>
            {project.description}
          </CardContent>
          <Link href={project.link} {...linkProps(project.link)}>
            <img src={project.image.src} className={"screenshot"} alt={project.imageAlt} />
          </Link>
        </Card>
      ))}
      {router.query.simulator !== undefined && <ClassWebsiteSimulator src="/projects" onExit={leaveSimulator} />}
    </Container>
  );
}
