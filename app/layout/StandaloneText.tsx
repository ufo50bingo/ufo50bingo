import type { CSSProperties, ReactNode } from "react";
import { getFontFamily } from "../font/getFontClassname";
import SquareText from "../SquareText";
import type { CanShrinkFont } from "./widgetTypes";

type Props = {
  widget: CanShrinkFont;
  color: string;
  text: ReactNode;
  className?: string;
  style?: CSSProperties;
};

// text in the widget's font and color, possibly shrunk to fit its dimensions
export default function StandaloneText({
  widget,
  color,
  text,
  className,
  style,
}: Props) {
  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        lineHeight: 1,
        fontFamily: getFontFamily(widget.font) ?? undefined,
        fontWeight: "bold",
        fontVariantNumeric: "tabular-nums",
        color,
        ...style,
      }}
    >
      <SquareText
        text={text}
        maxFontSize={widget.defaultSize}
        minFontSize={widget.canShrink ? widget.minSize : widget.defaultSize}
      />
    </div>
  );
}
