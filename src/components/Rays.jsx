/** Sunburst wedges around the origin, the background of every matchbox label. */
export const Rays = ({ count = 16, radius = 500, fill, offset = 0 }) => {
  const step = (Math.PI * 2) / count;
  const point = (a) => `${(Math.cos(a) * radius).toFixed(1)} ${(Math.sin(a) * radius).toFixed(1)}`;
  const d = Array.from({ length: count }, (_, i) => {
    const a = i * step + offset;
    return `M0 0L${point(a)}L${point(a + step / 2)}Z`;
  }).join('');
  return <path d={d} fill={fill} />;
};

export default Rays;
