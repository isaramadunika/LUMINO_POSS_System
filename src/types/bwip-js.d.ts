declare module "bwip-js" {
  export interface RenderOptions {
    bcid: string;
    text: string;
    scale?: number;
    height?: number;
    includetext?: boolean;
    textxalign?: "offleft" | "left" | "center" | "right" | "offright" | "justify";
    backgroundcolor?: string;
    paddingwidth?: number;
    paddingheight?: number;
  }

  export function toBuffer(options: RenderOptions): Promise<Buffer>;
  export function toSVG(options: RenderOptions): string;
}
