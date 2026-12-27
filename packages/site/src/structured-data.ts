import { CourseDefinition } from "../../presenter-core/src/services/types";

export function courseToStructuredData(course: CourseDefinition) {
  return {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.description,
    provider: {
      "@type": "Organization",
      name: "Ryan Kadri - Adjunct Professor",
    },
  };
}
