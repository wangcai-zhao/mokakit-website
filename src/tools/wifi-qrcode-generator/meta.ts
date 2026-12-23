import { defineTool } from '../types';

export default defineTool({
  id: 'wifi-qrcode-generator',
  name: 'WiFi 二维码生成器',
  seoTitle: 'WiFi 二维码生成器 - 扫码直接连 WiFi 免输密码',
  tagline: '扫码直接连 WiFi',
  description:
    '免费在线 WiFi 二维码生成器，输入网络名称与密码即可生成标准 WiFi 接入二维码，手机扫码直接连上，不用手动输密码。支持 WPA、WEP、无密码与隐藏网络，可选纠错等级，密码全程浏览器本地处理不上传。',
  keywords: ['WiFi二维码', 'WiFi二维码生成器', '扫码连WiFi', 'wifi qr code', '无线网二维码'],
  category: 'barcode',
  tags: ['二维码', 'WiFi', '扫码', '分享', '生活'],
  icon: 'qr',
  status: 'stable',
  hydrate: 'idle',
  createdAt: '2026-12-11',
  updatedAt: '2026-12-11',
  priority: 6,
  related: ['qrcode-generator', 'password-generator'],
  faq: [
    {
      q: '扫二维码连 WiFi 会泄露密码吗？',
      a: '二维码本身是明文编码，密码就写在图里，任何能拍到这张图的人都能读到密码。所以它适合贴在家里、办公室、咖啡厅这类本来就愿意公开网络的场合，不要把家用主力网络的二维码随便发到网上。本工具在浏览器本地生成二维码，密码不会上传到任何服务器。',
    },
    {
      q: '加密方式该选哪个？',
      a: '现在绝大多数路由器用 WPA 或 WPA2/WPA3，选 WPA 即可（对应二维码里的 WPA 字段，WPA2 和 WPA3 也用这个值）。只有很老的设备才用 WEP。选错了手机能扫出来但会连不上。',
    },
    {
      q: '隐藏网络怎么扫？',
      a: '如果 WiFi 名称没有广播（SSID 隐藏），生成时勾选「隐藏网络」，二维码里会带上 hidden 标记，手机扫码后会正常尝试连接这个不广播的名称。不勾选的话手机会按普通网络处理，隐藏网络会连不上。',
    },
    {
      q: '为什么有些手机扫了不自动连？',
      a: 'iOS 用系统相机扫码会弹出「加入网络」提示，点一下即可；安卓部分机型需要用系统自带的扫码器或浏览器扫，微信扫一扫不一定支持 WiFi 格式。另外二维码纠错等级设太高或图案太小时识别率会下降。',
    },
  ],
});
