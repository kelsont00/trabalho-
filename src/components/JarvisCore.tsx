interface Props {
  size?: number;
  active?: boolean;
}

export default function JarvisCore({ size = 48, active = true }: Props) {
  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      {/* Outer ring */}
      <div
        className="absolute inset-0 rounded-full border border-cyan-500/30"
        style={{ borderTopColor: active ? 'rgba(34,211,238,0.7)' : 'rgba(34,211,238,0.2)' }}
      />
      {/* Spinning ring */}
      <div
        className="absolute inset-1 rounded-full border border-transparent core-spin"
        style={{ borderTopColor: 'rgba(34,211,238,0.5)', borderRightColor: 'rgba(59,130,246,0.3)' }}
      />
      {/* Reverse spinning ring */}
      <div
        className="absolute inset-2 rounded-full border border-transparent core-spin-reverse"
        style={{ borderBottomColor: 'rgba(34,211,238,0.4)' }}
      />
      {/* Inner core */}
      <div
        className="rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 core-pulse"
        style={{ width: size * 0.35, height: size * 0.35, boxShadow: '0 0 20px rgba(34,211,238,0.5)' }}
      />
    </div>
  );
}
