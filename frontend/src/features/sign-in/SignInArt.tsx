// The picture side of S7: three pictures on ruled paper. Decoration only.
import honeybee from "../../assets/honeybee.png";
import openBook from "../../assets/open-book.png";
import pencil from "../../assets/pencil.png";

const PICTURE = "absolute drop-shadow-[0_18px_22px_rgb(31_42_68/0.18)]";

export function SignInArt() {
  return (
    <div
      className="grid h-75 place-items-center overflow-hidden bg-blue-tint ruled-sign-in md:h-auto"
      aria-hidden="true"
    >
      <div className="relative h-[250px] w-[300px] md:h-[400px] md:w-[440px]">
        <img
          className={`${PICTURE} top-[70px] left-[75px] w-[155px] md:top-[110px] md:left-[110px] md:w-[230px]`}
          src={openBook}
          alt=""
        />
        {/* The one moving thing; still with reduced motion (base.css). */}
        <img
          className={`${PICTURE} top-[16px] right-[24px] w-[68px] rotate-12 animate-sign-in-bee md:top-[40px] md:right-[40px] md:w-[100px]`}
          src={honeybee}
          alt=""
        />
        <img
          className={`${PICTURE} bottom-[34px] left-[40px] w-[72px] -rotate-18 md:bottom-[62px] md:left-[62px] md:w-[105px]`}
          src={pencil}
          alt=""
        />
      </div>
    </div>
  );
}
