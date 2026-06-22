export default function StatusBadge({ status, label }) {
  let badgeClass = 'badge-aman';
  if (status === 'berisiko' || status === 2) badgeClass = 'badge-berisiko';
  else if (status === 'waspada' || status === 1) badgeClass = 'badge-waspada';

  return (
    <span className={badgeClass}>
      {status === 'berisiko' || status === 2 ? 'Berisiko Tinggi' : status === 'waspada' || status === 1 ? 'Waspada' : 'Aman'}
    </span>
  );
}
