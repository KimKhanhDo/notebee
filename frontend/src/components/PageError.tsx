// When a page breaks while it renders: a paper card in the app instead of the router's developer
// page, in the middle of the page. Inside the layout the sidebar stays; at the top level the card
// sits in the middle of the whole screen.
import { Link } from "react-router";
import pencil from "../assets/pencil.png";
import "./page-error.css";

export function PageError({ alone = false }: { alone?: boolean }) {
  return (
    <div className={alone ? "page-error-place page-error-place--alone" : "page-error-place"}>
      <section className="page-error" role="alert" aria-labelledby="page-error-title">
        {/* A cracked pencil: two copies of the pencil, each cut along the same jagged line. */}
        <div className="page-error__pencil" aria-hidden="true">
          <img className="page-error__tip" src={pencil} alt="" width={64} height={64} />
          <img className="page-error__end" src={pencil} alt="" width={64} height={64} />
        </div>
        <h1 id="page-error-title">Something went wrong on this page</h1>
        <p>Try again, or go back to the dashboard.</p>
        <div className="page-error__buttons">
          <button type="button" className="button" onClick={() => window.location.reload()}>
            Try again
          </button>
          <Link className="button button--quiet" to="/">
            Go to dashboard
          </Link>
        </div>
      </section>
    </div>
  );
}
