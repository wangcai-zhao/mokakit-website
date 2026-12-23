import { useState, useEffect, useRef } from 'preact/hooks';
import { copyText } from '@/tools/_shared/copy';

type Enc = 'WPA' | 'WEP' | 'nopass';

/** WiFi 二维码标准格式：WIFI:T:加密;S:网络名;P:密码;H:隐藏;;
 *  字段值里的 \ ; , : " 需要转义，否则会截断解析。 */
function esc(v: string): string {
  return v.replace(/([\\;,:"])/g, '\\$1');
}

function buildWifi(ssid: string, pass: string, enc: Enc, hidden: boolean): string {
  const parts = [`T:${enc}`, `S:${esc(ssid)}`];
  if (enc !== 'nopass' && pass) parts.push(`P:${esc(pass)}`);
  if (hidden) parts.push('H:true');
  return `WIFI:${parts.join(';')};;`;
}

const ENC_LABEL: Record<Enc, string> = {
  WPA: 'WPA / WPA2 / WPA3',
  WEP: 'WEP（旧设备）',
  nopass: '无密码（开放网络）',
};

export default function WifiQrcodeGenerator() {
  const [ssid, setSsid] = useState('MyWiFi');
  const [pass, setPass] = useState('');
  const [enc, setEnc] = useState<Enc>('WPA');
  const [hidden, setHidden] = useState(false);
  const [size, setSize] = useState(256);
  const [showPass, setShowPass] = useState(false);
  const [dataUrl, setDataUrl] = useState('');
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const payload = ssid.trim() ? buildWifi(ssid.trim(), pass, enc, hidden) : '';

  useEffect(() => {
    let alive = true;
    if (!payload) {
      setDataUrl('');
      setErr('');
      return;
    }
    import('qrcode')
      .then((mod) => {
        const QR = mod.default ?? mod;
        return QR.toDataURL(payload, {
          width: size,
          margin: 2,
          errorCorrectionLevel: 'H',
        });
      })
      .then((url: string) => {
        if (alive) {
          setDataUrl(url);
          setErr('');
        }
      })
      .catch((e: unknown) => {
        if (alive) setErr(e instanceof Error ? e.message : '二维码生成失败');
      });
    return () => {
      alive = false;
    };
  }, [payload, size]);

  const copy = async (text: string, key: string) => {
    await copyText(text);
    setCopied(key);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(null), 1800);
  };

  const download = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `wifi-${ssid.trim() || 'qrcode'}.png`;
    a.click();
  };

  const needPass = enc !== 'nopass';

  return (
    <div class="space-y-4">
      <div class="grid gap-3 sm:grid-cols-2">
        <div>
          <label class="label py-1">
            <span class="label-text text-sm">网络名称（SSID）</span>
          </label>
          <input
            type="text"
            class="input input-bordered w-full"
            aria-label="网络名称 SSID"
            placeholder="MyWiFi"
            value={ssid}
            onInput={(e) => setSsid((e.target as HTMLInputElement).value)}
          />
        </div>
        <div>
          <label class="label py-1">
            <span class="label-text text-sm">加密方式</span>
          </label>
          <select
            class="select select-bordered w-full"
            aria-label="加密方式"
            value={enc}
            onChange={(e) => setEnc((e.target as HTMLSelectElement).value as Enc)}
          >
            {(Object.keys(ENC_LABEL) as Enc[]).map((k) => (
              <option value={k}>{ENC_LABEL[k]}</option>
            ))}
          </select>
        </div>
      </div>

      {needPass && (
        <div>
          <label class="label py-1">
            <span class="label-text text-sm">密码</span>
          </label>
          <div class="flex gap-2">
            <input
              type={showPass ? 'text' : 'password'}
              class="input input-bordered flex-1 font-mono"
              aria-label="WiFi 密码"
              placeholder="输入 WiFi 密码"
              value={pass}
              onInput={(e) => setPass((e.target as HTMLInputElement).value)}
            />
            <button
              type="button"
              class="btn btn-outline btn-sm h-10"
              onClick={() => setShowPass((v) => !v)}
            >
              {showPass ? '隐藏' : '显示'}
            </button>
          </div>
        </div>
      )}

      <div class="flex flex-wrap items-center gap-4">
        <label class="label cursor-pointer gap-2 py-0">
          <input
            type="checkbox"
            class="checkbox checkbox-sm"
            checked={hidden}
            onChange={(e) => setHidden((e.target as HTMLInputElement).checked)}
          />
          <span class="text-sm">隐藏网络（SSID 不广播）</span>
        </label>
        <div class="flex items-center gap-2">
          <span class="text-sm">尺寸</span>
          <input
            type="range"
            min="128"
            max="512"
            step="32"
            class="range range-xs w-28"
            aria-label="二维码尺寸"
            value={size}
            onInput={(e) => setSize(Number((e.target as HTMLInputElement).value))}
          />
          <span class="text-xs font-mono">{size}px</span>
        </div>
      </div>

      {/* 预览 */}
      <div class="rounded-xl bg-base-200 p-6 flex flex-col items-center gap-3">
        {err ? (
          <p class="text-sm text-error">{err}</p>
        ) : dataUrl ? (
          <>
            <img
              src={dataUrl}
              alt="WiFi 接入二维码"
              width={size}
              height={size}
              class="rounded-lg bg-white p-2 max-w-full"
            />
            <p class="text-xs opacity-60 text-center">
              用手机相机或系统扫码器扫描即可连接，无需手动输入密码
            </p>
            <button type="button" class="btn btn-sm btn-primary" onClick={download}>
              下载 PNG
            </button>
          </>
        ) : (
          <p class="text-sm opacity-60">请输入网络名称</p>
        )}
      </div>

      {/* 二维码内容 */}
      {payload && (
        <div class="space-y-1">
          <span class="text-xs opacity-60">二维码编码内容（标准 WiFi 格式）</span>
          <div class="flex items-center justify-between rounded-lg bg-base-200 px-3 py-2 gap-2">
            <code class="font-mono text-xs break-all">{payload}</code>
            <button
              type="button"
              class={`btn btn-xs shrink-0 ${copied === 'p' ? 'btn-success' : 'btn-ghost'}`}
              onClick={() => copy(payload, 'p')}
            >
              {copied === 'p' ? '已复制' : '复制'}
            </button>
          </div>
        </div>
      )}

      <div class="alert alert-warning py-2 text-xs">
        <span>
          二维码里是明文密码，任何拍到这张图的人都能读到。请只把它贴在愿意公开网络的场合，不要把家用主力网络的二维码发到网上。
        </span>
      </div>
    </div>
  );
}
