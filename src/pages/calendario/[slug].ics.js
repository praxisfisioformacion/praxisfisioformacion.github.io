import courses from '../../data/cursos.json';
import { calendarBase, calendarResponse } from '../../lib/calendar.js';

export function getStaticPaths() {
  return courses.flatMap(course => [
    { params: { slug: course.slug }, props: { course, options: { deadlines: false } } },
    { params: { slug: course.slug + '-inscripcion' }, props: { course, options: { classes: false } } },
    { params: { slug: course.slug + '-agenda' }, props: { course } },
  ]);
}

export function GET({ props: { course, options }, site }) {
  return calendarResponse([course], calendarBase(site), options);
}
