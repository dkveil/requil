type OpenBadgeProps = { text: string };

export const OpenBadge = ({ text }: OpenBadgeProps) => (text ? <em className="bp-open-badge">{text}</em> : null);
