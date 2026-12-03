import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'

const axisStyle = { fontSize: 11, fill: 'rgb(var(--muted))' }

function ChartTooltip({
  active, payload, label, prefix = '$',
}: { active?: boolean; payload?: { value?: number | string }[]; label?: string; prefix?: string }) {
  if (!active || !payload?.length) return null
  const value = Number(payload[0]?.value ?? 0)
  return (
    <div className="rounded-sm border border-line bg-surface px-3 py-2 shadow-lift">
      <p className="text-caption text-muted">{label}</p>
      <p className="mt-0.5 font-display text-[15px] leading-none">
        {prefix}
        {value.toLocaleString('en-US', { maximumFractionDigits: 0 })}
      </p>
    </div>
  )
}

export function RevenueAreaChart({
  data, height = 240,
}: { data: { label: string; revenue: number }[]; height?: number }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--accent))" stopOpacity={0.28} />
              <stop offset="100%" stopColor="rgb(var(--accent))" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="rgb(var(--line))" strokeDasharray="2 4" vertical={false} />
          <XAxis dataKey="label" tick={axisStyle} tickLine={false} axisLine={false} minTickGap={18} />
          <YAxis tick={axisStyle} tickLine={false} axisLine={false} width={52} tickFormatter={(value) => `$${value >= 1000 ? `${Math.round(value / 1000)}k` : value}`} />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgb(var(--line))' }} />
          <Area
            type="monotone"
            dataKey="revenue"
            stroke="rgb(var(--accent))"
            strokeWidth={2}
            fill="url(#revenue-fill)"
            dot={false}
            activeDot={{ r: 4, strokeWidth: 0, fill: 'rgb(var(--accent))' }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function CategoryBars({ data, height = 220 }: { data: { name: string; orders: number }[]; height?: number }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
          <CartesianGrid stroke="rgb(var(--line))" strokeDasharray="2 4" horizontal={false} />
          <XAxis type="number" tick={axisStyle} tickLine={false} axisLine={false} allowDecimals={false} />
          <YAxis type="category" dataKey="name" tick={axisStyle} tickLine={false} axisLine={false} width={128} />
          <Tooltip content={<ChartTooltip prefix="" />} cursor={{ fill: 'rgb(var(--surface-2))' }} />
          <Bar dataKey="orders" radius={[0, 3, 3, 0]} barSize={18}>
            {data.map((entry, index) => (
              <Cell key={entry.name} fill="rgb(var(--accent))" fillOpacity={1 - index * 0.14} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function MiniBars({ values }: { values: number[] }) {
  const max = Math.max(...values, 1)
  return (
    <div className="flex h-8 items-end gap-0.5" aria-hidden>
      {values.map((value, index) => (
        <span
          key={index}
          className="w-1 rounded-sm bg-accent/70"
          style={{ height: `${Math.max(8, (value / max) * 100)}%` }}
        />
      ))}
    </div>
  )
}
