import type { CSSProperties, ReactNode } from "react";
import { getFontFamily } from "../font/getFontClassname";
import SquareText from "../SquareText";
import type {
  CanShrinkFont,
  HasTextAlign,
  HorizontalAlign,
  VerticalAlign,
} from "./widgetTypes";

type Props = {
  widget: CanShrinkFont & HasTextAlign;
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
        alignItems: getFlexAlign(widget.verticalAlign),
        justifyContent: getFlexAlign(widget.horizontalAlign),
        textAlign: widget.horizontalAlign,
        boxSizing: "border-box",
        paddingLeft: widget.paddingLeft,
        paddingRight: widget.paddingRight,
        paddingTop: widget.paddingTop,
        paddingBottom: widget.paddingBottom,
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
        horizontalPadding={widget.paddingLeft + widget.paddingRight}
        verticalPadding={widget.paddingTop + widget.paddingBottom}
      />
    </div>
  );
}

export function getFlexAlign(
  align: HorizontalAlign | VerticalAlign,
): "flex-start" | "center" | "flex-end" {
  switch (align) {
    case "left":
    case "top":
      return "flex-start";
    case "center":
      return "center";
    case "right":
    case "bottom":
      return "flex-end";
  }
}
