import { Link } from "react-router";
import { useMe } from "../../api/queries";
import { PAGE_PATHS } from "../../constants/pagePaths";
import { AddLessonForm } from "./AddLessonForm";

export function AddLessonPage() {
  const me = useMe();

  if (me.data && !me.data.canAddLessons)
    return (
      <section>
        <h1 className="my-[0.67em] text-[2em] font-bold">Add lesson</h1>
        <p className="my-4">Only a lesson owner can add lessons.</p>
        <Link to={PAGE_PATHS.lessons}>Back to lessons</Link>
      </section>
    );

  return <AddLessonForm />;
}
