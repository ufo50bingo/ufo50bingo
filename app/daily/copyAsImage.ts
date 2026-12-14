import html2canvas from "html2canvas";
import {
  SCREENSHOT_HIDDEN_ATTR,
  SCREENSHOT_ONLY_ATTR,
} from "../match/screenshotHidden";

export function copyAsImage(element: HTMLElement): Promise<void> {
  return navigator.clipboard.write([
    new ClipboardItem({ "image/png": renderBlob(element) }),
  ]);
}

const PADDING = 8;
async function renderBlob(element: HTMLElement): Promise<Blob> {
  const width = element.offsetWidth + PADDING * 2;
  const canvas = await html2canvas(element, {
    onclone(_cloneDoc, clonedElement) {
      clonedElement
        .querySelectorAll<HTMLElement>(`[${SCREENSHOT_HIDDEN_ATTR}]`)
        .forEach((hidden) => {
          hidden.style.display = "none";
        });
      clonedElement
        .querySelectorAll<HTMLElement>(`[${SCREENSHOT_ONLY_ATTR}]`)
        .forEach((shown) => {
          shown.style.position = "static";
          shown.style.opacity = "1";
        });
      clonedElement.style.padding = `${PADDING}px`;
      clonedElement.style.width = `${width}px`;
    },
    backgroundColor: "rgb(36, 36, 36)",
    scale: 4,
    useCORS: true,
  });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob == null) {
        reject(new Error("Failed to create image blob"));
      } else {
        resolve(blob);
      }
    }, "image/png");
  });
}
