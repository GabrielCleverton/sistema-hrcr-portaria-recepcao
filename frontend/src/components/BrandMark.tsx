export default function BrandMark({ size = 44, className = "" }: { size?: number; className?: string }) {
  return (
    <span
      className={"hospital-logo " + className}
      style={{ height: size }}
      role="img"
      aria-label="Hospital Regional de Catolé do Rocha — Dr. Américo Maia de Vasconcelos"
    >
      <img src="/hospital-logo.png" alt="" />
    </span>
  );
}
