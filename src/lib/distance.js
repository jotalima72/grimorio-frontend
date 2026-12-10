export const toSquares = meters => meters === null || meters === undefined || meters === '' ? null : Number(meters) / 1.5;
export const distanceNumber = value => new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 2}).format(value);
export function distanceLabel(meters) { return meters === null || meters === undefined ? 'Não definido' : distanceNumber(toSquares(meters)) + ' q · ' + distanceNumber(meters) + ' m'; }
