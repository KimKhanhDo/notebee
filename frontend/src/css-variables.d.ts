// Lets a `style` prop set the CSS variables our stylesheets read, such as "--percent".
import "react";

declare module "react" {
  interface CSSProperties {
    [variable: `--${string}`]: string | number | undefined;
  }
}
