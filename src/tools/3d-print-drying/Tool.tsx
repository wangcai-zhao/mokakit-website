import { useMemo, useState } from 'preact/hooks';

interface Material {
  key: string;
  label: string;
  desc: string;
  sens: number;
  need: 'required' | 'recommended';
  P: [number, number, string] | null;
  B: [number, number, string];
  lo: number;
  hi: number;
  time: string;
}

/** 参数取自 Prusa Knowledge Base 与 Bambu Lab Wiki 的公开烘干表 */
const MATERIALS: Material[] = [
  { key: 'pla', label: 'PLA', desc: '日常打印', sens: 1, need: 'recommended', P: [45, 45, '6 小时'], B: [50, 60, '8 小时'], lo: 45, hi: 55, time: '6 到 8 小时' },
  { key: 'petg', label: 'PETG', desc: '坚韧、有光泽', sens: 2, need: 'recommended', P: [55, 55, '6 小时'], B: [60, 70, '8 小时'], lo: 55, hi: 65, time: '6 到 8 小时' },
  { key: 'tpu', label: 'TPU', desc: '柔性材料', sens: 3, need: 'required', P: [60, 60, '4 到 6 小时'], B: [65, 75, '8 小时'], lo: 60, hi: 70, time: '4 到 8 小时' },
  { key: 'abs', label: 'ABS / ASA', desc: '耐热', sens: 2, need: 'recommended', P: [80, 80, '4 小时（ASA）'], B: [75, 85, '8 小时'], lo: 75, hi: 85, time: '4 到 8 小时' },
  { key: 'pa', label: '尼龙 / PA', desc: '非常容易吸水', sens: 4, need: 'required', P: null, B: [75, 85, '8 到 12 小时'], lo: 75, hi: 85, time: '8 到 12 小时' },
  { key: 'pc', label: 'PC', desc: '聚碳酸酯', sens: 3, need: 'required', P: [85, 85, '5 小时（PC Blend）'], B: [75, 85, '8 小时'], lo: 75, hi: 85, time: '5 到 8 小时' },
  { key: 'pva', label: 'PVA / BVOH', desc: '水溶性支撑', sens: 4, need: 'required', P: null, B: [75, 85, '8 到 12 小时'], lo: 75, hi: 85, time: '8 到 12 小时' },
];

const SYMPTOMS = [
  '喷嘴处噼啪、有细小气泡',
  '拉丝比平时明显增多',
  '表面粗糙发毛、层间结合变差',
  '线材弯折时脆断',
];

interface Values {
  mat: string;
  rh: string;
  out: string;
  max: string;
  symptoms: boolean[];
}

const DEFAULTS: Values = {
  mat: 'pla',
  rh: '50',
  out: '0',
  max: '70',
  symptoms: [false, false, false, false],
};

interface Result {
  level: 'ok' | 'warn' | 'bad';
  verdict: string;
  why: string;
  temp: string;
  tempNote: string;
  time: string;
  timeNote: string;
  tips: string[];
  prusa: string;
  bambu: string;
}

const fmtPair = (pair: [number, number, string] | null): string =>
  pair ? (pair[0] === pair[1] ? `${pair[0]} °C` : `${pair[0]} 到 ${pair[1]} °C`) : '未列出';

function compute(v: Values): { error: string | null; result: Result | null } {
  const max = Number(v.max);
  if (v.max.trim() === '') return { error: '请输入烘干设备最高温度', result: null };
  if (!Number.isFinite(max) || max < 40 || max > 150) {
    return { error: '最高温度需在 40 到 150 摄氏度之间', result: null };
  }

  const m = MATERIALS.find((x) => x.key === v.mat)!;
  const rh = Number(v.rh);
  const out = Number(v.out);
  const sym = v.symptoms.filter(Boolean).length;
  const hum = rh < 30 ? 0 : rh < 45 ? 1 : rh < 60 ? 2 : 3;
  const score = m.sens * (1 + hum) * (1 + out);

  let level: Result['level'];
  let verdict: string;
  let why: string;
  if (sym > 0) {
    level = 'bad';
    verdict = '要烘，而且现在就烘';
    why = '勾选的这些症状是线材受潮的典型表现。先烘干再打样验证。';
  } else if (m.need === 'required' && out >= 1) {
    level = 'bad';
    verdict = '要烘';
    why = `${m.label}吸湿很快，厂商把烘干列为必须项，而你这卷已经开封一段时间了。`;
  } else if (m.need === 'required') {
    level = 'warn';
    verdict = '要烘，除非是刚拆封的新卷';
    why = `${m.label}属于高吸湿材料，厂商把烘干列为必须项。密封良好的新卷第一件通常可以直接打。`;
  } else if (score >= 12) {
    level = 'bad';
    verdict = '要烘';
    why = `环境湿度加上开封时间，累积暴露已经偏高，即使是${m.label}也建议烘一次。`;
  } else if (score >= 6) {
    level = 'warn';
    verdict = '建议烘：在意成品质量就烘';
    why = `不算紧急，但先烘一下${m.label}能减少拉丝、让表面更干净。`;
  } else {
    level = 'ok';
    verdict = '不用烘，直接打';
    why = `${m.label}在相对干燥的环境里暴露时间不长，可以直接打印，打完注意密封保存。`;
  }

  const hi = Math.min(m.hi, max);
  const temp = max < m.lo ? `设备最高 ${max} °C` : m.lo === hi ? `${m.lo} °C` : `${m.lo} 到 ${hi} °C`;
  const tempNote = max < m.lo
    ? `设备到不了 ${m.lo} °C，开到最高并把时间加倍`
    : '薄壁料盘或便宜线轴用区间下限';

  const tips: string[] = [];
  if (m.key === 'pla') tips.push('PLA 烘干不要超过约 55 到 60 摄氏度，否则线轴可能软化变形、卷料粘在一起。');
  tips.push('不要用厨房烤箱或微波炉：普通烤箱难以稳定保持低温，请先使用烘干机或能稳定控温的热风设备。');
  tips.push('不要过烘：按推荐时长操作，别长时间高温放着不管。');
  tips.push(
    rh >= 45
      ? `当前环境约 ${rh}% RH。湿度在 55% 左右时，刚烘好的线材可能在数小时内重新吸湿，建议直接从干燥盒进料打印。`
      : '当前环境比较干燥，烘好的线材开封后通常能稳定几天。'
  );
  tips.push('烘完放进密封箱或密封袋，加干燥剂并放一个湿度计，目标湿度低于 20%。');
  if (m.sens >= 3) tips.push(`${m.label}建议直接从烘干机或带进料口的干燥盒里打印。`);

  return {
    error: null,
    result: {
      level,
      verdict,
      why,
      temp,
      tempNote,
      time: m.time,
      timeNote: m.key === 'pla' ? '中途把线轴翻面（Bambu）' : '开封数周的线轴取更长时间',
      tips,
      prusa: m.P ? `${fmtPair(m.P)} / ${m.P[2]}` : '未列出',
      bambu: `${fmtPair(m.B)} / ${m.B[2]}`,
    },
  };
}

export default function Print3dDrying() {
  const [values, setValues] = useState<Values>(DEFAULTS);
  const { error, result } = useMemo(() => compute(values), [values]);

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const toggleSymptom = (index: number, checked: boolean) => {
    setValues((prev) => {
      const next = [...prev.symptoms];
      next[index] = checked;
      return { ...prev, symptoms: next };
    });
  };

  return (
    <div class="space-y-5">
      <div class="grid gap-4 lg:grid-cols-2">
        <div class="rounded-xl bg-base-200 p-3 sm:p-4">
          <div class="mb-2 text-sm font-medium">1. 选材料</div>
          <div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {MATERIALS.map((m) => (
              <button
                type="button"
                aria-pressed={values.mat === m.key}
                class={`btn btn-sm h-auto flex-col items-start justify-start gap-0 whitespace-normal py-2 ${
                  values.mat === m.key ? 'btn-primary' : 'btn-outline'
                }`}
                onClick={() => set('mat', m.key)}
              >
                <b>{m.label}</b>
                <span class="text-xs font-normal opacity-70">{m.desc}</span>
              </button>
            ))}
          </div>

          <div class="mt-5 mb-2 text-sm font-medium">2. 环境与线轴</div>
          <div class="space-y-3">
            <label class="block">
              <span class="flex justify-between text-sm font-medium">
                <span>环境湿度</span>
                <span class="font-mono">{values.rh}%</span>
              </span>
              <input
                type="range"
                min="15"
                max="90"
                step="5"
                class="range range-primary range-sm mt-2 w-full"
                value={values.rh}
                onInput={(e) => set('rh', (e.target as HTMLInputElement).value)}
              />
            </label>
            <label class="block">
              <span class="text-sm font-medium">线轴离开干燥箱 / 密封袋多久了</span>
              <select
                class="select select-bordered select-sm mt-1.5 w-full"
                value={values.out}
                onChange={(e) => set('out', (e.target as HTMLSelectElement).value)}
              >
                <option value="0">不到一天（或刚拆封）</option>
                <option value="1">一到三天</option>
                <option value="2">大约一周</option>
                <option value="3">数周或更久</option>
              </select>
            </label>
            <label class="block">
              <span class="text-sm font-medium">烘干设备最高温度（摄氏度）</span>
              <input
                type="number"
                inputMode="numeric"
                min="40"
                max="150"
                step="5"
                aria-invalid={Boolean(error)}
                class={`input input-bordered input-sm mt-1.5 w-full font-mono ${error ? 'input-error' : ''}`}
                value={values.max}
                onInput={(e) => set('max', (e.target as HTMLInputElement).value)}
              />
              {error && <span class="mt-1 block text-xs text-error">{error}</span>}
            </label>
          </div>

          <div class="mt-5 mb-2 text-sm font-medium">3. 打印时有这些现象吗？</div>
          <div class="space-y-2">
            {SYMPTOMS.map((s, i) => (
              <label class="flex cursor-pointer items-start gap-2 text-sm" key={s}>
                <input
                  type="checkbox"
                  class="checkbox checkbox-sm checkbox-warning mt-0.5"
                  checked={values.symptoms[i]}
                  onChange={(e) => toggleSymptom(i, (e.target as HTMLInputElement).checked)}
                />
                <span>{s}</span>
              </label>
            ))}
          </div>
        </div>

        {result ? (
          <div class="h-fit rounded-xl border border-base-300 bg-base-100 p-4 lg:sticky lg:top-4" aria-live="polite">
            <div class="text-xs uppercase tracking-wide opacity-60">打印前要不要烘干？</div>
            <div
              class={`mt-1 text-2xl font-bold ${
                result.level === 'ok' ? 'text-success' : result.level === 'warn' ? 'text-warning' : 'text-error'
              }`}
            >
              {result.verdict}
            </div>
            <p class="mt-1 text-sm opacity-70">{result.why}</p>

            <div class="mt-4 grid grid-cols-2 gap-2">
              <div class="rounded-lg bg-base-200 p-3">
                <span class="block text-xs opacity-60">建议温度</span>
                <b class="block font-mono text-lg text-warning">{result.temp}</b>
                <small class="block text-xs opacity-60">{result.tempNote}</small>
              </div>
              <div class="rounded-lg bg-base-200 p-3">
                <span class="block text-xs opacity-60">建议时间</span>
                <b class="block font-mono text-lg text-warning">{result.time}</b>
                <small class="block text-xs opacity-60">{result.timeNote}</small>
              </div>
            </div>

            <div class="mt-4 text-xs uppercase tracking-wide opacity-60">环境湿度参照</div>
            <div
              class="relative mt-3 h-3 rounded-full"
              style={{
                background:
                  'linear-gradient(90deg, var(--color-success) 0 20%, var(--color-warning) 40% 60%, var(--color-error) 80% 100%)',
              }}
            >
              <i
                class="absolute -top-1.5 h-6 w-1 rounded"
                style={{ left: `${values.rh}%`, background: 'var(--color-base-content)' }}
              />
            </div>
            <div class="mt-1 flex justify-between text-xs opacity-60">
              <span>0%</span><span>20</span><span>40</span><span>60</span><span>80</span><span>100%</span>
            </div>

            <div class="mt-4 text-xs uppercase tracking-wide opacity-60">这样做</div>
            <ul class="mt-2 list-inside list-disc space-y-1 text-sm opacity-80">
              {result.tips.map((tip, i) => <li key={i}>{tip}</li>)}
            </ul>

            <div class="mt-4 text-xs uppercase tracking-wide opacity-60">来源参数</div>
            <div class="mt-2 overflow-x-auto">
              <table class="table table-xs">
                <thead>
                  <tr><th>来源</th><th>温度</th><th>时间</th></tr>
                </thead>
                <tbody>
                  <tr><td>Prusa</td><td class="font-mono">{result.prusa.split(' / ')[0]}</td><td>{result.prusa.split(' / ')[1]}</td></tr>
                  <tr><td>Bambu Lab</td><td class="font-mono">{result.bambu.split(' / ')[0]}</td><td>{result.bambu.split(' / ')[1]}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div class="rounded-xl border border-error/30 bg-error/10 p-4 text-sm text-error">
            请修正设备最高温度：需在 40 到 150 摄氏度之间。
          </div>
        )}
      </div>

      <p class="text-xs leading-relaxed opacity-55">
        参数来自 Prusa Knowledge Base 与 Bambu Lab Wiki 的公开烘干表，属于通用起点；不同品牌、不同批次会有差异，请优先查看线轴标签或厂商数据表。全部判断在浏览器本地完成，不上传数据。
      </p>
    </div>
  );
}
