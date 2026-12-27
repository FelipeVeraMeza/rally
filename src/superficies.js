// Propiedades de cada superficie. mu = agarre en la huella y en el borde suelto; rod = resistencia a rodar;
// forma: 0 = suelta (el agarre se aplana al deslizar), 1 = asfalto (tiene un maximo y despues cae).
export const SUPERFICIES = {
  ripio: { mu: [0.8, 0.66], rod: [0.022, 0.034], forma: 0, aspero: 1, lluvia: 0.9, surco: 1, polvo: [0.52, 0.38, 0.23], color: ['#a87b4d', '#b58756'] },
  arena: { mu: [0.7, 0.56], rod: [0.036, 0.055], forma: 0, aspero: 1.1, lluvia: 1, surco: 1.4, polvo: [0.7, 0.55, 0.34], color: ['#c79a5c', '#d3a86a'] },
  barro: { mu: [0.58, 0.47], rod: [0.045, 0.065], forma: 0, aspero: 1.2, lluvia: 0.82, surco: 1.8, polvo: [0.25, 0.18, 0.11], color: ['#5d4129', '#6b4c30'] },
  nieve: { mu: [0.44, 0.36], rod: [0.03, 0.055], forma: 0, aspero: 0.8, lluvia: 0.9, surco: 0.8, polvo: [0.86, 0.9, 0.95], color: ['#b4c0ca', '#c8d3dc'] },
  hielo: { mu: [0.24, 0.2], rod: [0.014, 0.02], forma: 0.2, aspero: 0.25, lluvia: 0.8, surco: 0, polvo: [0.86, 0.9, 0.95], color: ['#a9c3d2', '#b9d2df'] },
  asfalto: { mu: [1.02, 0.96], rod: [0.013, 0.016], forma: 1, aspero: 0.22, lluvia: 0.72, surco: 0, polvo: [0.55, 0.55, 0.55], color: ['#4b4c4f', '#545659'] },
};
export const NOMBRES_SUP = Object.keys(SUPERFICIES);
// Terreno fuera del camino, segun el paisaje.
export const FUERA = { pasto: { mu: 0.48, rod: 0.07 }, desierto: { mu: 0.5, rod: 0.09 }, nevado: { mu: 0.3, rod: 0.12 } };
