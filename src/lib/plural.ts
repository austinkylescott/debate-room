/** A count with its noun, singular for one: "1 Round", "3 Rounds". */
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
