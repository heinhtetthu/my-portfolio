// The same "random" numbers on every visit, so the drawn stars and windows never jump around.
let seed = 7;
export const steadyRandom = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
