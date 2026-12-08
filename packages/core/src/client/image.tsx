import type { CSSProperties, ImgHTMLAttributes } from "preact";
import { useState } from "preact/hooks";

export interface ImageLoaderProps {
  src: string;
  width: number;
  quality: number;
}

/** Builds the URL for one width of an image, for an image CDN or resizing service. */
export type ImageLoader = (props: ImageLoaderProps) => string;

export interface ThunderImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "width" | "height" | "loading" | "placeholder"> {
  /** URL, or an imported file: `import hero from "./hero.jpg"`. */
  src: string;
  /** Required. Use `""` for decorative images. */
  alt: string;
  /** Intrinsic width in pixels. Reserves space so the page does not jump. */
  width?: number;
  height?: number;
  /** Fill the parent, which needs `position: relative`, instead of using width and height. */
  fill?: boolean;
  /** Rendered width per breakpoint, e.g. `"(max-width: 768px) 100vw, 50vw"`. */
  sizes?: string;
  /** Above-the-fold or LCP image: load right away with high priority. */
  preload?: boolean;
  /** Default `"lazy"`, or `"eager"` when `preload` is set. */
  loading?: "lazy" | "eager";
  /** 1-100, passed to `loader`. Default 75. */
  quality?: number;
  /** Builds a URL per width and turns on `srcset`. */
  loader?: ImageLoader;
  /** `"blur"` shows a blurred `blurDataURL` until the image loads. A data URL is shown as is. */
  placeholder?: "empty" | "blur" | `data:image/${string}`;
  blurDataURL?: string;
  /** Skip the loader and use `src` as is. */
  unoptimized?: boolean;
}

const warned = new Set<string>();
function warnOnce(message: string): void {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(`[thunderts] ${message}`);
}

/** Widths used for `srcset` when `sizes` or `fill` is set (same as Next.js). */
export const deviceSizes = [640, 750, 828, 1080, 1200, 1920, 2048, 3840];

function blurSvg(url: string, width?: number, height?: number): string {
  const w = width ?? 40;
  const h = height ?? 40;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}'><filter id='b' color-interpolation-filters='sRGB'><feGaussianBlur stdDeviation='20'/><feColorMatrix values='1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 100 -1' result='s'/><feFlood x='0' y='0' width='100%' height='100%'/><feComposite operator='out' in='s'/><feComposite in2='SourceGraphic'/><feGaussianBlur stdDeviation='20'/></filter><image width='100%' height='100%' x='0' y='0' preserveAspectRatio='none' style='filter: url(%23b);' href='${url}'/></svg>`;
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg).replace(/%23/g, "%2523")}")`;
}

/** Work out `src` and `srcset` for the given props. */
export function imageSources(
  props: Pick<ThunderImageProps, "src" | "width" | "sizes" | "fill" | "quality" | "loader" | "unoptimized">,
): { src: string; srcSet?: string } {
  const { src, width, sizes, fill, quality = 75, loader, unoptimized } = props;
  if (!loader || unoptimized || src.startsWith("data:") || src.startsWith("blob:")) return { src };

  if (sizes || fill || !width) {
    const srcSet = deviceSizes.map((w) => `${loader({ src, width: w, quality })} ${w}w`).join(", ");
    return { src: loader({ src, width: deviceSizes[deviceSizes.length - 1], quality }), srcSet };
  }
  const srcSet = [1, 2].map((x) => `${loader({ src, width: width * x, quality })} ${x}x`).join(", ");
  return { src: loader({ src, width: width * 2, quality }), srcSet };
}

/**
 * Image with sensible defaults, like `next/image`: lazy loading, async decoding, reserved
 * space, `fill` mode, blur placeholders, high priority for LCP images, and `srcset` when a
 * `loader` is set.
 *
 * ```tsx
 * <ThunderImage src={hero} alt="Hero" width={1200} height={630} preload />
 * <div class="relative h-64"><ThunderImage src="/cover.jpg" alt="" fill class="object-cover" /></div>
 * ```
 */
export function ThunderImage(props: ThunderImageProps) {
  const {
    src,
    alt,
    width,
    height,
    fill,
    sizes,
    preload,
    loading,
    quality,
    loader,
    placeholder = "empty",
    blurDataURL,
    unoptimized,
    style,
    onLoad,
    ...rest
  } = props;
  const [loaded, setLoaded] = useState(false);

  if (!fill && (width === undefined || height === undefined)) {
    warnOnce(`<ThunderImage src="${src}"> needs width and height, or fill.`);
  }

  const sources = imageSources({ src, width, sizes, fill, quality, loader, unoptimized });
  const placeholderUrl =
    placeholder === "blur" ? blurDataURL : placeholder.startsWith("data:") ? placeholder : undefined;
  if (placeholder === "blur" && !blurDataURL) {
    warnOnce(`<ThunderImage src="${src}" placeholder="blur"> needs blurDataURL.`);
  }

  const placeholderStyle: CSSProperties =
    placeholderUrl && !loaded
      ? {
          backgroundImage: placeholder === "blur" ? blurSvg(placeholderUrl, width, height) : `url("${placeholderUrl}")`,
          backgroundSize: "cover",
          backgroundPosition: "50% 50%",
          backgroundRepeat: "no-repeat",
        }
      : {};
  const fillStyle: CSSProperties = fill
    ? { position: "absolute", inset: 0, width: "100%", height: "100%", color: "transparent" }
    : { color: "transparent" };

  return (
    <img
      {...(rest as Record<string, unknown>)}
      alt={alt}
      src={sources.src}
      srcset={sources.srcSet}
      sizes={sizes ?? (fill && sources.srcSet ? "100vw" : undefined)}
      width={fill ? undefined : width}
      height={fill ? undefined : height}
      loading={preload ? "eager" : (loading ?? "lazy")}
      fetchpriority={preload ? "high" : undefined}
      decoding="async"
      style={{ ...fillStyle, ...placeholderStyle, ...(typeof style === "object" ? style : {}) }}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
    />
  );
}
