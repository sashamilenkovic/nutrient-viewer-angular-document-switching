/**
 * Minimal ambient declaration for the Nutrient Web SDK global exposed by the
 * CDN script tag in `index.html`. Only the surface this demo uses is typed.
 */
declare const NutrientViewer: {
  load(configuration: {
    container: HTMLElement | string;
    document: string | ArrayBuffer;
    allowLinearizedLoading?: boolean;
    signal?: AbortSignal;
    licenseKey?: string;
    [key: string]: unknown;
  }): Promise<unknown>;
  unload(target: HTMLElement | string | null): boolean;
};
