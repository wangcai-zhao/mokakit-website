/**
 * qrcode 无官方类型声明，按 qrcode-generator 与 wifi-qrcode-generator 实际用到的 API 手写最小声明。
 * 消除 astro check 里的 ts(7016) 存量报错。
 */
declare module 'qrcode' {
  /** 二维码纠错等级：L 约 7%、M 约 15%、Q 约 25%、H 约 30% */
  type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

  interface QRCodeToDataURLOptions {
    /** 输出图片宽度（像素），高度自动等比 */
    width?: number;
    /** 四周留白的模块数 */
    margin?: number;
    /** 纠错等级 */
    errorCorrectionLevel?: ErrorCorrectionLevel;
    /** 前景色 */
    color?: { dark?: string; light?: string };
    [key: string]: unknown;
  }

  interface QRCode {
    toDataURL(text: string, options?: QRCodeToDataURLOptions): Promise<string>;
    toString(text: string, options?: Record<string, unknown>): Promise<string>;
  }

  const QRCode: QRCode;
  export default QRCode;
}
