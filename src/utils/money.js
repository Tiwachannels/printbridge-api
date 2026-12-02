/** All money is stored as whole kobo (100 kobo = 1 naira), so there are no rounding errors. */
export const formatNaira = (kobo) =>
  `NGN ${(kobo / 100).toLocaleString('en-NG')}`;
