export default function Price({ value, className = '' }) {
  return <span className={className}>₹{Number(value || 0).toLocaleString('en-IN')}</span>
}
